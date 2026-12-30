import { Inject, Injectable } from '@nestjs/common';
import { PublicProfileDirectory } from '../identity/index.js';
import { AppError, DATABASE, type Database } from '../platform/index.js';
import { chatPreviewLink } from './ports.js';
import { likePattern } from './validation.js';

@Injectable()
export class FreelanceMarketplaceService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(PublicProfileDirectory) private readonly directory: PublicProfileDirectory,
  ) {}

  async listCategories() {
    const rows = await this.database
      .selectFrom('freelance.category')
      .select(['id', 'slug', 'name', 'description'])
      .where('is_active', '=', true)
      .orderBy('sort_order', 'asc')
      .orderBy('name', 'asc')
      .execute();
    return { items: rows };
  }

  async searchFreelancers(
    actorId: string,
    filters: {
      q?: string;
      skillId?: number;
      availability?: 'AVAILABLE' | 'BUSY' | 'UNAVAILABLE';
      maxRateCents?: number;
    },
  ) {
    // Only users holding the FREELANCER role are listed as freelancers.
    const roleHolders = await this.database
      .selectFrom('identity.user_role as ur')
      .innerJoin('identity.users as u', 'u.id', 'ur.user_id')
      .select('ur.user_id')
      .where('ur.role_code', '=', 'FREELANCER')
      .where('u.status', '=', 'ACTIVE')
      .execute();
    const candidateIds = roleHolders.map((r) => r.user_id);
    if (candidateIds.length === 0) return { items: [] };

    const [summaries, profiles, reviews, completed, saved, services] = await Promise.all([
      this.directory.summariesByIds(candidateIds),
      this.database
        .selectFrom('freelance.freelancer_profile')
        .selectAll()
        .where('user_id', 'in', candidateIds)
        .execute(),
      this.database
        .selectFrom('freelance.review')
        .select(['reviewee_id', 'overall_rating'])
        .where('reviewee_id', 'in', candidateIds)
        .execute(),
      this.database
        .selectFrom('freelance.engagement')
        .select('freelancer_id')
        .where('freelancer_id', 'in', candidateIds)
        .where('stage', '=', 'COMPLETED')
        .execute(),
      this.database
        .selectFrom('freelance.saved_item')
        .select('target_id')
        .where('user_id', '=', actorId)
        .where('item_type', '=', 'FREELANCER')
        .execute(),
      this.database
        .selectFrom('freelance.service')
        .select('freelancer_id')
        .where('freelancer_id', 'in', candidateIds)
        .where('status', '=', 'ACTIVE')
        .execute(),
    ]);

    const profileMap = new Map(profiles.map((p) => [p.user_id, p]));
    const savedSet = new Set(saved.map((s) => s.target_id));
    const qLower = filters.q?.trim().toLowerCase() ?? '';

    const items = candidateIds
      .map((id) => {
        const person = summaries.get(id);
        if (!person) return null;
        const fp = profileMap.get(id);
        const myReviews = reviews.filter((r) => r.reviewee_id === id);
        const avgRating =
          myReviews.length > 0
            ? Number(
                (
                  myReviews.reduce((sum, r) => sum + r.overall_rating, 0) / myReviews.length
                ).toFixed(1),
              )
            : null;
        return {
          ...person,
          availability: fp?.availability ?? 'AVAILABLE',
          availableFrom: fp?.available_from ?? null,
          hourlyRateCents: fp?.hourly_rate_cents ?? null,
          startingPriceCents: fp?.starting_price_cents ?? null,
          currency: fp?.currency ?? 'USD',
          experienceLevel: fp?.experience_level ?? 'MID',
          preferredLanguage: fp?.preferred_language ?? 'English',
          avgRating,
          reviewCount: myReviews.length,
          completedProjects: completed.filter((c) => c.freelancer_id === id).length,
          activeServices: services.filter((s) => s.freelancer_id === id).length,
          saved: savedSet.has(id),
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .filter((item) => {
        if (qLower) {
          const hay =
            `${item.displayName} ${item.headline ?? ''} ${item.skills.map((s) => s.name).join(' ')}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        if (filters.skillId && !item.skills.some((s) => s.id === filters.skillId)) return false;
        if (filters.availability && item.availability !== filters.availability) return false;
        if (
          filters.maxRateCents &&
          item.hourlyRateCents !== null &&
          item.hourlyRateCents > filters.maxRateCents
        ) {
          return false;
        }
        return true;
      });

    return { items };
  }

  async getFreelancerDetail(actorId: string, freelancerId: string) {
    const list = await this.searchFreelancers(actorId, {});
    const summary = list.items.find((f) => f.id === freelancerId);
    if (!summary) throw AppError.notFound();

    const [services, portfolio, reviews] = await Promise.all([
      this.listServices(actorId, { freelancerId }),
      this.database
        .selectFrom('freelance.portfolio_item')
        .selectAll()
        .where('freelancer_id', '=', freelancerId)
        .orderBy('created_at', 'desc')
        .execute(),
      this.getReviewsFor(freelancerId),
    ]);

    return {
      ...summary,
      services: services.items,
      portfolio: portfolio.map((p) => ({
        id: p.id,
        categoryId: p.category_id,
        title: p.title,
        description: p.description,
        tools: p.tools,
        coverTheme: p.cover_theme,
        coverUrl: p.cover_url,
        liveUrl: p.live_url,
        durationLabel: p.duration_label,
        roleLabel: p.role_label,
        clientRef: p.client_ref,
        createdAt: p.created_at.toISOString(),
      })),
      reviews: reviews.items,
      chat: chatPreviewLink('PROFILE', freelancerId),
    };
  }

  async listServices(
    actorId: string,
    filters: {
      q?: string;
      categoryId?: number;
      freelancerId?: string;
      maxPriceCents?: number;
      maxDeliveryDays?: number;
      includeOwn?: boolean;
    },
  ) {
    let q = this.database
      .selectFrom('freelance.service as s')
      .innerJoin('freelance.category as c', 'c.id', 's.category_id')
      .select([
        's.id',
        's.freelancer_id',
        's.category_id',
        'c.name as category_name',
        's.title',
        's.subcategory',
        's.description',
        's.thumbnail_url',
        's.cover_theme',
        's.status',
        's.is_demo',
        's.created_at',
      ]);

    if (filters.includeOwn) {
      q = q.where('s.freelancer_id', '=', actorId);
    } else {
      q = q.where('s.status', '=', 'ACTIVE');
      if (filters.freelancerId) q = q.where('s.freelancer_id', '=', filters.freelancerId);
    }
    if (filters.categoryId) q = q.where('s.category_id', '=', filters.categoryId);
    if (filters.q?.trim()) {
      const pattern = likePattern(filters.q);
      q = q.where((eb) =>
        eb.or([eb('s.title', 'ilike', pattern), eb('s.description', 'ilike', pattern)]),
      );
    }

    const rows = await q.orderBy('s.updated_at', 'desc').execute();
    if (rows.length === 0) return { items: [] };
    const ids = rows.map((r) => r.id);
    const freelancerIds = [...new Set(rows.map((r) => r.freelancer_id))];

    const [packages, freelancers, saved, reviews] = await Promise.all([
      this.database
        .selectFrom('freelance.service_package')
        .selectAll()
        .where('service_id', 'in', ids)
        .execute(),
      this.directory.summariesByIds(freelancerIds),
      this.database
        .selectFrom('freelance.saved_item')
        .select('target_id')
        .where('user_id', '=', actorId)
        .where('item_type', '=', 'SERVICE')
        .where('target_id', 'in', ids)
        .execute(),
      this.database
        .selectFrom('freelance.review')
        .select(['reviewee_id', 'overall_rating'])
        .where('reviewee_id', 'in', freelancerIds)
        .execute(),
    ]);
    const savedSet = new Set(saved.map((s) => s.target_id));

    const items = rows
      .map((row) => {
        const pkgs = packages
          .filter((p) => p.service_id === row.id)
          .map((p) => ({
            id: p.id,
            tier: p.tier,
            name: p.name,
            priceCents: p.price_cents,
            currency: p.currency,
            description: p.description,
            deliverables: p.deliverables,
            deliveryDays: p.delivery_days,
            revisions: p.revisions,
            extras: p.extras,
          }));
        const minPrice = pkgs.length > 0 ? Math.min(...pkgs.map((p) => p.priceCents)) : null;
        const minDays = pkgs.length > 0 ? Math.min(...pkgs.map((p) => p.deliveryDays)) : null;
        const myRevs = reviews.filter((r) => r.reviewee_id === row.freelancer_id);
        const avgRating =
          myRevs.length > 0
            ? Number((myRevs.reduce((s, r) => s + r.overall_rating, 0) / myRevs.length).toFixed(1))
            : null;
        return {
          id: row.id,
          categoryId: row.category_id,
          categoryName: row.category_name,
          title: row.title,
          subcategory: row.subcategory,
          description: row.description,
          thumbnailUrl: row.thumbnail_url,
          coverTheme: row.cover_theme,
          status: row.status,
          isDemo: row.is_demo,
          createdAt: row.created_at.toISOString(),
          freelancer: freelancers.get(row.freelancer_id) ?? null,
          packages: pkgs,
          startingPriceCents: minPrice,
          fastestDeliveryDays: minDays,
          currency: pkgs[0]?.currency ?? 'USD',
          avgRating,
          reviewCount: myRevs.length,
          saved: savedSet.has(row.id),
          isOwner: row.freelancer_id === actorId,
        };
      })
      .filter((item) => {
        if (
          filters.maxPriceCents &&
          item.startingPriceCents !== null &&
          item.startingPriceCents > filters.maxPriceCents
        ) {
          return false;
        }
        if (
          filters.maxDeliveryDays &&
          item.fastestDeliveryDays !== null &&
          item.fastestDeliveryDays > filters.maxDeliveryDays
        ) {
          return false;
        }
        return true;
      });

    return { items };
  }

  async getServiceDetail(actorId: string, serviceId: string) {
    const row = await this.database
      .selectFrom('freelance.service')
      .select(['id', 'freelancer_id', 'status'])
      .where('id', '=', serviceId)
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    if (row.status !== 'ACTIVE' && row.freelancer_id !== actorId) throw AppError.notFound();

    const list = await this.listServices(actorId, { includeOwn: row.status !== 'ACTIVE' });
    const item = list.items.find((s) => s.id === serviceId);
    if (!item) throw AppError.notFound();

    const reviews = await this.getReviewsFor(row.freelancer_id);
    return {
      ...item,
      reviews: reviews.items,
      chat: chatPreviewLink('SERVICE', serviceId),
    };
  }

  async listProjects(
    actorId: string,
    filters: {
      q?: string;
      categoryId?: number;
      skillId?: number;
      budgetType?: 'FIXED' | 'RANGE' | 'NEGOTIABLE';
      experienceLevel?: 'ENTRY' | 'MID' | 'SENIOR';
      workMode?: 'REMOTE' | 'ONSITE' | 'HYBRID';
      ownOnly?: boolean;
    },
  ) {
    let q = this.database
      .selectFrom('freelance.project as p')
      .innerJoin('freelance.category as c', 'c.id', 'p.category_id')
      .select([
        'p.id',
        'p.client_id',
        'p.category_id',
        'c.name as category_name',
        'p.title',
        'p.description',
        'p.budget_type',
        'p.budget_min_cents',
        'p.budget_max_cents',
        'p.currency',
        'p.deadline',
        'p.experience_level',
        'p.work_mode',
        'p.location_note',
        'p.status',
        'p.is_demo',
        'p.created_at',
      ]);

    if (filters.ownOnly) {
      q = q.where('p.client_id', '=', actorId);
    } else {
      q = q.where('p.status', '=', 'OPEN').where('p.visibility', '=', 'PUBLIC');
    }
    if (filters.categoryId) q = q.where('p.category_id', '=', filters.categoryId);
    if (filters.budgetType) q = q.where('p.budget_type', '=', filters.budgetType);
    if (filters.experienceLevel) q = q.where('p.experience_level', '=', filters.experienceLevel);
    if (filters.workMode) q = q.where('p.work_mode', '=', filters.workMode);
    if (filters.q?.trim()) {
      const pattern = likePattern(filters.q);
      q = q.where((eb) =>
        eb.or([eb('p.title', 'ilike', pattern), eb('p.description', 'ilike', pattern)]),
      );
    }
    if (filters.skillId) {
      const sid = filters.skillId;
      q = q.where((eb) =>
        eb.exists(
          eb
            .selectFrom('freelance.project_skill as ps')
            .select('ps.project_id')
            .whereRef('ps.project_id', '=', 'p.id')
            .where('ps.skill_id', '=', sid),
        ),
      );
    }

    const rows = await q.orderBy('p.created_at', 'desc').execute();
    if (rows.length === 0) return { items: [] };
    const ids = rows.map((r) => r.id);
    const [clients, skills, proposals, saved] = await Promise.all([
      this.directory.summariesByIds(rows.map((r) => r.client_id)),
      this.database
        .selectFrom('freelance.project_skill as ps')
        .innerJoin('identity.skill as s', 's.id', 'ps.skill_id')
        .select(['ps.project_id', 's.id', 's.name'])
        .where('ps.project_id', 'in', ids)
        .execute(),
      this.database
        .selectFrom('freelance.proposal')
        .select(['project_id', 'freelancer_id', 'status'])
        .where('project_id', 'in', ids)
        .execute(),
      this.database
        .selectFrom('freelance.saved_item')
        .select('target_id')
        .where('user_id', '=', actorId)
        .where('item_type', '=', 'PROJECT')
        .where('target_id', 'in', ids)
        .execute(),
    ]);
    const savedSet = new Set(saved.map((s) => s.target_id));

    return {
      items: rows.map((r) => {
        const myProp = proposals.find(
          (p) => p.project_id === r.id && p.freelancer_id === actorId && p.status !== 'WITHDRAWN',
        );
        return {
          id: r.id,
          categoryId: r.category_id,
          categoryName: r.category_name,
          title: r.title,
          description: r.description,
          budgetType: r.budget_type,
          budgetMinCents: r.budget_min_cents,
          budgetMaxCents: r.budget_max_cents,
          currency: r.currency,
          deadline: r.deadline,
          experienceLevel: r.experience_level,
          workMode: r.work_mode,
          locationNote: r.location_note,
          status: r.status,
          isDemo: r.is_demo,
          createdAt: r.created_at.toISOString(),
          client: clients.get(r.client_id) ?? null,
          skills: skills.filter((s) => s.project_id === r.id).map(({ id, name }) => ({ id, name })),
          proposalCount: proposals.filter((p) => p.project_id === r.id && p.status !== 'WITHDRAWN')
            .length,
          myProposalStatus: myProp?.status ?? null,
          saved: savedSet.has(r.id),
          isOwner: r.client_id === actorId,
        };
      }),
    };
  }

  async getProjectDetail(actorId: string, projectId: string) {
    const row = await this.database
      .selectFrom('freelance.project')
      .select(['id', 'client_id', 'status'])
      .where('id', '=', projectId)
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    if (row.status === 'DRAFT' && row.client_id !== actorId) throw AppError.notFound();

    const list = await this.listProjects(actorId, { ownOnly: row.client_id === actorId });
    const item = list.items.find((p) => p.id === projectId);
    if (!item) throw AppError.notFound();
    return {
      ...item,
      chat: chatPreviewLink('PROJECT', projectId, {
        peerId: row.client_id,
        title: item.title,
      }),
    };
  }

  async getReviewsFor(userId: string) {
    const rows = await this.database
      .selectFrom('freelance.review')
      .selectAll()
      .where('reviewee_id', '=', userId)
      .orderBy('created_at', 'desc')
      .execute();
    const reviewers = await this.directory.summariesByIds(rows.map((r) => r.reviewer_id));
    const avg =
      rows.length > 0
        ? Number((rows.reduce((s, r) => s + r.overall_rating, 0) / rows.length).toFixed(1))
        : null;
    return {
      avgRating: avg,
      count: rows.length,
      items: rows.map((r) => ({
        id: r.id,
        engagementId: r.engagement_id,
        commRating: r.comm_rating,
        qualityRating: r.quality_rating,
        deliveryRating: r.delivery_rating,
        profRating: r.prof_rating,
        overallRating: r.overall_rating,
        comment: r.comment,
        createdAt: r.created_at.toISOString(),
        reviewer: reviewers.get(r.reviewer_id) ?? null,
      })),
    };
  }

  async dashboardStats(actorId: string) {
    const [
      services,
      proposals,
      openProjects,
      myProjects,
      hiringIncoming,
      hiringOutgoing,
      quotesIncoming,
      engagements,
      saved,
      fp,
      reviews,
    ] = await Promise.all([
      this.database
        .selectFrom('freelance.service')
        .select('status')
        .where('freelancer_id', '=', actorId)
        .execute(),
      this.database
        .selectFrom('freelance.proposal')
        .select('status')
        .where('freelancer_id', '=', actorId)
        .execute(),
      this.database
        .selectFrom('freelance.project')
        .select('id')
        .where('status', '=', 'OPEN')
        .execute(),
      this.database
        .selectFrom('freelance.project')
        .select(['id', 'status'])
        .where('client_id', '=', actorId)
        .execute(),
      this.database
        .selectFrom('freelance.hiring_request')
        .select('status')
        .where('freelancer_id', '=', actorId)
        .execute(),
      this.database
        .selectFrom('freelance.hiring_request')
        .select('status')
        .where('client_id', '=', actorId)
        .execute(),
      this.database
        .selectFrom('freelance.quotation')
        .select('status')
        .where((eb) => eb.or([eb('client_id', '=', actorId), eb('freelancer_id', '=', actorId)]))
        .execute(),
      this.database
        .selectFrom('freelance.engagement')
        .select(['client_id', 'freelancer_id', 'stage'])
        .where((eb) => eb.or([eb('client_id', '=', actorId), eb('freelancer_id', '=', actorId)]))
        .execute(),
      this.database
        .selectFrom('freelance.saved_item')
        .select('id')
        .where('user_id', '=', actorId)
        .execute(),
      this.database
        .selectFrom('freelance.freelancer_profile')
        .select('availability')
        .where('user_id', '=', actorId)
        .executeTakeFirst(),
      this.database
        .selectFrom('freelance.review')
        .select('overall_rating')
        .where('reviewee_id', '=', actorId)
        .execute(),
    ]);

    const myProjectIds = myProjects.map((p) => p.id);
    const receivedProposals =
      myProjectIds.length > 0
        ? await this.database
            .selectFrom('freelance.proposal')
            .select('id')
            .where('project_id', 'in', myProjectIds)
            .where('status', 'in', ['SUBMITTED', 'SHORTLISTED'])
            .execute()
        : [];

    return {
      availability: fp?.availability ?? 'AVAILABLE',
      activeServices: services.filter((s) => s.status === 'ACTIVE').length,
      submittedProposals: proposals.filter((p) => p.status !== 'WITHDRAWN').length,
      openOpportunities: openProjects.length,
      postedProjects: myProjects.length,
      receivedProposals: receivedProposals.length,
      pendingRequests:
        hiringIncoming.filter((h) => h.status === 'PENDING').length +
        hiringOutgoing.filter((h) => h.status === 'REVISION_REQUESTED').length +
        quotesIncoming.filter((q) => q.status === 'REQUESTED' || q.status === 'SENT').length,
      activeEngagements: engagements.filter((e) => e.stage !== 'COMPLETED').length,
      completedEngagements: engagements.filter((e) => e.stage === 'COMPLETED').length,
      savedCount: saved.length,
      reviewCount: reviews.length,
      avgRating:
        reviews.length > 0
          ? Number((reviews.reduce((s, r) => s + r.overall_rating, 0) / reviews.length).toFixed(1))
          : null,
    };
  }
}
