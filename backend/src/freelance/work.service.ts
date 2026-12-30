import { Inject, Injectable } from '@nestjs/common';
import { PublicProfileDirectory } from '../identity/index.js';
import { AppError, DATABASE, type Database, recordAudit } from '../platform/index.js';
import { chatPreviewLink, paymentStatusOf } from './ports.js';

@Injectable()
export class FreelanceWorkService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(PublicProfileDirectory) private readonly directory: PublicProfileDirectory,
  ) {}

  /* ── Freelancer Profile (U AVAILABLE + pricing) ── */
  async getOwnFreelancerProfile(userId: string) {
    const row = await this.database
      .selectFrom('freelance.freelancer_profile')
      .selectAll()
      .where('user_id', '=', userId)
      .executeTakeFirst();
    return {
      availability: row?.availability ?? 'AVAILABLE',
      availableFrom: row?.available_from ?? null,
      hourlyRateCents: row?.hourly_rate_cents ?? null,
      startingPriceCents: row?.starting_price_cents ?? null,
      currency: row?.currency ?? 'USD',
      experienceLevel: row?.experience_level ?? 'MID',
      preferredLanguage: row?.preferred_language ?? 'English',
    };
  }

  async saveFreelancerProfile(
    userId: string,
    input: {
      availability: 'AVAILABLE' | 'BUSY' | 'UNAVAILABLE';
      availableFrom?: string | null;
      hourlyRateCents?: number | null;
      startingPriceCents?: number | null;
      currency: string;
      experienceLevel: 'ENTRY' | 'MID' | 'SENIOR';
      preferredLanguage: string;
    },
  ) {
    await this.database
      .insertInto('freelance.freelancer_profile')
      .values({
        user_id: userId,
        availability: input.availability,
        available_from: input.availableFrom || null,
        hourly_rate_cents: input.hourlyRateCents ?? null,
        starting_price_cents: input.startingPriceCents ?? null,
        currency: input.currency,
        experience_level: input.experienceLevel,
        preferred_language: input.preferredLanguage,
      })
      .onConflict((oc) =>
        oc.column('user_id').doUpdateSet({
          availability: input.availability,
          available_from: input.availableFrom || null,
          hourly_rate_cents: input.hourlyRateCents ?? null,
          starting_price_cents: input.startingPriceCents ?? null,
          currency: input.currency,
          experience_level: input.experienceLevel,
          preferred_language: input.preferredLanguage,
          updated_at: new Date(),
        }),
      )
      .execute();
    return this.getOwnFreelancerProfile(userId);
  }

  /* ── U SERVICES + U PRICE CARD ── */
  async createService(
    freelancerId: string,
    input: {
      categoryId: number;
      title: string;
      subcategory?: string | null;
      description: string;
      coverTheme?: 'teal' | 'navy' | 'sky' | 'emerald' | 'indigo';
      packages: {
        tier: 'BASIC' | 'STANDARD' | 'PREMIUM';
        name: string;
        priceCents: number;
        currency: string;
        description: string;
        deliverables: string[];
        deliveryDays: number;
        revisions: number;
        extras?: string[];
      }[];
    },
  ) {
    const id = await this.database.transaction().execute(async (tx) => {
      const cat = await tx
        .selectFrom('freelance.category')
        .select('id')
        .where('id', '=', input.categoryId)
        .executeTakeFirst();
      if (!cat) throw AppError.invalid([{ field: 'categoryId', message: 'Invalid category.' }]);

      const svc = await tx
        .insertInto('freelance.service')
        .values({
          freelancer_id: freelancerId,
          category_id: input.categoryId,
          title: input.title,
          subcategory: input.subcategory || null,
          description: input.description,
          cover_theme: input.coverTheme ?? 'teal',
          status: 'ACTIVE',
        })
        .returning('id')
        .executeTakeFirstOrThrow();

      for (const pkg of input.packages) {
        await tx
          .insertInto('freelance.service_package')
          .values({
            service_id: svc.id,
            tier: pkg.tier,
            name: pkg.name,
            price_cents: pkg.priceCents,
            currency: pkg.currency,
            description: pkg.description,
            deliverables: pkg.deliverables,
            delivery_days: pkg.deliveryDays,
            revisions: pkg.revisions,
            extras: pkg.extras ?? [],
          })
          .execute();
      }
      return svc.id;
    });
    return { id };
  }

  async updateServiceStatus(
    freelancerId: string,
    serviceId: string,
    status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED',
  ) {
    const row = await this.database
      .selectFrom('freelance.service')
      .select(['id', 'freelancer_id'])
      .where('id', '=', serviceId)
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    if (row.freelancer_id !== freelancerId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the service owner can update it.');
    }
    await this.database
      .updateTable('freelance.service')
      .set({ status, updated_at: new Date() })
      .where('id', '=', serviceId)
      .execute();
    return { id: serviceId, status };
  }

  async deleteService(freelancerId: string, serviceId: string) {
    const row = await this.database
      .selectFrom('freelance.service')
      .select(['id', 'freelancer_id'])
      .where('id', '=', serviceId)
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    if (row.freelancer_id !== freelancerId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the service owner can delete it.');
    }
    await this.database.deleteFrom('freelance.service').where('id', '=', serviceId).execute();
  }

  /* ── U PROOF (Portfolio) ── */
  async createPortfolio(
    freelancerId: string,
    input: {
      categoryId?: number | null;
      title: string;
      description: string;
      tools: string[];
      coverTheme?: 'teal' | 'navy' | 'sky' | 'emerald' | 'indigo';
      liveUrl?: string | null;
      durationLabel?: string | null;
      roleLabel?: string | null;
      clientRef?: string | null;
    },
  ) {
    const row = await this.database
      .insertInto('freelance.portfolio_item')
      .values({
        freelancer_id: freelancerId,
        category_id: input.categoryId ?? null,
        title: input.title,
        description: input.description,
        tools: input.tools,
        cover_theme: input.coverTheme ?? 'navy',
        live_url: input.liveUrl || null,
        duration_label: input.durationLabel || null,
        role_label: input.roleLabel || null,
        client_ref: input.clientRef || null,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    return row;
  }

  async deletePortfolio(freelancerId: string, id: string) {
    const row = await this.database
      .selectFrom('freelance.portfolio_item')
      .select(['id', 'freelancer_id'])
      .where('id', '=', id)
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    if (row.freelancer_id !== freelancerId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the owner can remove this portfolio item.');
    }
    await this.database.deleteFrom('freelance.portfolio_item').where('id', '=', id).execute();
  }

  /* ── U PROJECTS ── */
  async createProject(
    clientId: string,
    input: {
      categoryId: number;
      title: string;
      description: string;
      budgetType: 'FIXED' | 'RANGE' | 'NEGOTIABLE';
      budgetMinCents?: number | null;
      budgetMaxCents?: number | null;
      currency: string;
      deadline?: string | null;
      experienceLevel: 'ENTRY' | 'MID' | 'SENIOR';
      workMode: 'REMOTE' | 'ONSITE' | 'HYBRID';
      locationNote?: string | null;
      skillIds: number[];
      status: 'DRAFT' | 'OPEN';
    },
    traceId: string,
  ) {
    const id = await this.database.transaction().execute(async (tx) => {
      const cat = await tx
        .selectFrom('freelance.category')
        .select('id')
        .where('id', '=', input.categoryId)
        .executeTakeFirst();
      if (!cat) throw AppError.invalid([{ field: 'categoryId', message: 'Invalid category.' }]);

      const proj = await tx
        .insertInto('freelance.project')
        .values({
          client_id: clientId,
          category_id: input.categoryId,
          title: input.title,
          description: input.description,
          budget_type: input.budgetType,
          budget_min_cents: input.budgetMinCents ?? null,
          budget_max_cents: input.budgetMaxCents ?? null,
          currency: input.currency,
          deadline: input.deadline || null,
          experience_level: input.experienceLevel,
          work_mode: input.workMode,
          location_note: input.locationNote || null,
          status: input.status,
        })
        .returning('id')
        .executeTakeFirstOrThrow();

      if (input.skillIds.length > 0) {
        const added = await tx
          .insertInto('freelance.project_skill')
          .columns(['project_id', 'skill_id'])
          .expression((eb) =>
            eb
              .selectFrom('identity.skill')
              .select((e) => [e.val(proj.id).$castTo<string>().as('project_id'), 'id as skill_id'])
              .where('id', 'in', input.skillIds),
          )
          .returning('skill_id')
          .execute();
        if (added.length !== input.skillIds.length) {
          throw AppError.invalid([{ field: 'skillIds', message: 'Choose valid skills.' }]);
        }
      }
      await recordAudit(tx, { action: 'FREELANCE_PROJECT_CREATED', actorId: clientId, traceId });
      return proj.id;
    });
    return { id };
  }

  async changeProjectStatus(
    clientId: string,
    projectId: string,
    status: 'OPEN' | 'REVIEWING' | 'CANCELLED' | 'CLOSED' | 'COMPLETED',
  ) {
    const proj = await this.database
      .selectFrom('freelance.project')
      .select(['id', 'client_id', 'status'])
      .where('id', '=', projectId)
      .executeTakeFirst();
    if (!proj) throw AppError.notFound();
    if (proj.client_id !== clientId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the project owner can change status.');
    }
    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('freelance.project')
        .set({ status, updated_at: new Date() })
        .where('id', '=', projectId)
        .execute();
      if (status === 'CANCELLED') {
        await tx
          .updateTable('freelance.proposal')
          .set({ status: 'REJECTED', updated_at: new Date() })
          .where('project_id', '=', projectId)
          .where('status', 'in', ['SUBMITTED', 'SHORTLISTED'])
          .execute();
      }
    });
    return { id: projectId, status };
  }

  /* ── U PROPOSALS ── */
  async submitProposal(
    freelancerId: string,
    projectId: string,
    input: {
      coverMessage: string;
      proposedPriceCents: number;
      currency: string;
      deliveryDays: number;
      clarificationQuestions?: string | null;
    },
  ) {
    const project = await this.database
      .selectFrom('freelance.project')
      .select(['id', 'client_id', 'status'])
      .where('id', '=', projectId)
      .executeTakeFirst();
    if (!project) throw AppError.notFound();
    if (project.client_id === freelancerId) {
      throw new AppError(409, 'OWN_PROJECT', 'You cannot submit a proposal to your own project.');
    }
    if (project.status !== 'OPEN') {
      throw new AppError(409, 'PROJECT_CLOSED', 'This project is not accepting proposals.');
    }
    const existing = await this.database
      .selectFrom('freelance.proposal')
      .select('id')
      .where('project_id', '=', projectId)
      .where('freelancer_id', '=', freelancerId)
      .where('status', 'in', ['SUBMITTED', 'SHORTLISTED', 'ACCEPTED'])
      .executeTakeFirst();
    if (existing) {
      throw new AppError(409, 'DUPLICATE_PROPOSAL', 'You already have an active proposal here.');
    }
    const row = await this.database
      .insertInto('freelance.proposal')
      .values({
        project_id: projectId,
        freelancer_id: freelancerId,
        cover_message: input.coverMessage,
        proposed_price_cents: input.proposedPriceCents,
        currency: input.currency,
        delivery_days: input.deliveryDays,
        clarification_questions: input.clarificationQuestions || null,
        status: 'SUBMITTED',
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    return row;
  }

  async listMyProposals(freelancerId: string) {
    const rows = await this.database
      .selectFrom('freelance.proposal as pr')
      .innerJoin('freelance.project as p', 'p.id', 'pr.project_id')
      .select([
        'pr.id',
        'pr.project_id',
        'p.title as project_title',
        'p.status as project_status',
        'pr.cover_message',
        'pr.proposed_price_cents',
        'pr.currency',
        'pr.delivery_days',
        'pr.status',
        'pr.created_at',
      ])
      .where('pr.freelancer_id', '=', freelancerId)
      .orderBy('pr.created_at', 'desc')
      .execute();
    return {
      items: rows.map((r) => ({
        id: r.id,
        projectId: r.project_id,
        projectTitle: r.project_title,
        projectStatus: r.project_status,
        coverMessage: r.cover_message,
        proposedPriceCents: r.proposed_price_cents,
        currency: r.currency,
        deliveryDays: r.delivery_days,
        status: r.status,
        createdAt: r.created_at.toISOString(),
      })),
    };
  }

  async listProjectProposals(clientId: string, projectId: string) {
    const proj = await this.database
      .selectFrom('freelance.project')
      .select(['id', 'client_id'])
      .where('id', '=', projectId)
      .executeTakeFirst();
    if (!proj) throw AppError.notFound();
    if (proj.client_id !== clientId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the project owner can view proposals.');
    }
    const rows = await this.database
      .selectFrom('freelance.proposal')
      .selectAll()
      .where('project_id', '=', projectId)
      .orderBy('created_at', 'desc')
      .execute();
    const people = await this.directory.summariesByIds(rows.map((r) => r.freelancer_id));
    return {
      items: rows.map((r) => ({
        id: r.id,
        coverMessage: r.cover_message,
        proposedPriceCents: r.proposed_price_cents,
        currency: r.currency,
        deliveryDays: r.delivery_days,
        clarificationQuestions: r.clarification_questions,
        status: r.status,
        createdAt: r.created_at.toISOString(),
        freelancer: people.get(r.freelancer_id) ?? null,
      })),
    };
  }

  async decideProposal(
    actorId: string,
    proposalId: string,
    status: 'SHORTLISTED' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN',
    traceId: string,
  ) {
    const prop = await this.database
      .selectFrom('freelance.proposal as pr')
      .innerJoin('freelance.project as p', 'p.id', 'pr.project_id')
      .select([
        'pr.id',
        'pr.project_id',
        'pr.freelancer_id',
        'pr.proposed_price_cents',
        'pr.currency',
        'pr.delivery_days',
        'pr.cover_message',
        'pr.status as current_status',
        'p.client_id',
        'p.title as project_title',
        'p.deadline',
      ])
      .where('pr.id', '=', proposalId)
      .executeTakeFirst();
    if (!prop) throw AppError.notFound();
    if (prop.client_id !== actorId && prop.freelancer_id !== actorId) throw AppError.notFound();
    if (status === 'WITHDRAWN' && prop.freelancer_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the freelancer can withdraw.');
    }
    if (status !== 'WITHDRAWN' && prop.client_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the project owner can decide proposals.');
    }

    let engagementId: string | null = null;
    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('freelance.proposal')
        .set({ status, updated_at: new Date() })
        .where('id', '=', proposalId)
        .execute();

      if (status === 'ACCEPTED') {
        await tx
          .updateTable('freelance.proposal')
          .set({ status: 'REJECTED', updated_at: new Date() })
          .where('project_id', '=', prop.project_id)
          .where('id', '<>', proposalId)
          .where('status', 'in', ['SUBMITTED', 'SHORTLISTED'])
          .execute();
        await tx
          .updateTable('freelance.project')
          .set({ status: 'IN_PROGRESS', updated_at: new Date() })
          .where('id', '=', prop.project_id)
          .execute();
        const eng = await tx
          .insertInto('freelance.engagement')
          .values({
            source_type: 'PROPOSAL',
            source_id: prop.id,
            project_id: prop.project_id,
            client_id: prop.client_id,
            freelancer_id: prop.freelancer_id,
            title: prop.project_title,
            scope: prop.cover_message,
            agreed_amount_cents: prop.proposed_price_cents,
            currency: prop.currency,
            due_date: prop.deadline,
            stage: 'IN_PROGRESS',
          })
          .onConflict((oc) => oc.columns(['source_type', 'source_id']).doNothing())
          .returning('id')
          .executeTakeFirst();
        engagementId = eng?.id ?? null;
      }
      await recordAudit(tx, { action: 'FREELANCE_PROPOSAL_DECIDED', actorId, traceId });
    });
    return { id: proposalId, status, engagementId };
  }

  /* ── U QUICK HIRE & U REHIRE ── */
  async createHiringRequest(
    clientId: string,
    input: {
      freelancerId: string;
      serviceId?: string | null;
      packageId?: string | null;
      sourceEngagementId?: string | null;
      requirements: string;
      proposedPriceCents: number;
      currency: string;
      deliveryDays: number;
      notes?: string | null;
    },
  ) {
    if (clientId === input.freelancerId) {
      throw AppError.invalid([{ field: 'freelancerId', message: 'You cannot hire yourself.' }]);
    }
    const row = await this.database
      .insertInto('freelance.hiring_request')
      .values({
        client_id: clientId,
        freelancer_id: input.freelancerId,
        service_id: input.serviceId ?? null,
        package_id: input.packageId ?? null,
        source_engagement_id: input.sourceEngagementId ?? null,
        requirements: input.requirements,
        proposed_price_cents: input.proposedPriceCents,
        currency: input.currency,
        delivery_days: input.deliveryDays,
        notes: input.notes || null,
        status: 'PENDING',
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    return row;
  }

  async listHiringRequests(actorId: string) {
    const rows = await this.database
      .selectFrom('freelance.hiring_request')
      .selectAll()
      .where((eb) => eb.or([eb('client_id', '=', actorId), eb('freelancer_id', '=', actorId)]))
      .orderBy('created_at', 'desc')
      .execute();
    const people = await this.directory.summariesByIds([
      ...rows.map((r) => r.client_id),
      ...rows.map((r) => r.freelancer_id),
    ]);
    return {
      items: rows.map((r) => ({
        id: r.id,
        serviceId: r.service_id,
        packageId: r.package_id,
        sourceEngagementId: r.source_engagement_id,
        requirements: r.requirements,
        proposedPriceCents: r.proposed_price_cents,
        currency: r.currency,
        deliveryDays: r.delivery_days,
        notes: r.notes,
        status: r.status,
        createdAt: r.created_at.toISOString(),
        isClient: r.client_id === actorId,
        client: people.get(r.client_id) ?? null,
        freelancer: people.get(r.freelancer_id) ?? null,
      })),
    };
  }

  async decideHiringRequest(
    actorId: string,
    id: string,
    status: 'ACCEPTED' | 'REJECTED' | 'REVISION_REQUESTED' | 'CANCELLED',
    traceId: string,
  ) {
    const row = await this.database
      .selectFrom('freelance.hiring_request')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    if (row.client_id !== actorId && row.freelancer_id !== actorId) throw AppError.notFound();
    if (status === 'CANCELLED' && row.client_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the client can cancel this request.');
    }
    if (status !== 'CANCELLED' && row.freelancer_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the freelancer can respond to this request.');
    }

    let engagementId: string | null = null;
    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('freelance.hiring_request')
        .set({ status, updated_at: new Date() })
        .where('id', '=', id)
        .execute();
      if (status === 'ACCEPTED') {
        const eng = await tx
          .insertInto('freelance.engagement')
          .values({
            source_type: 'HIRING_REQUEST',
            source_id: row.id,
            client_id: row.client_id,
            freelancer_id: row.freelancer_id,
            title: row.requirements.slice(0, 80),
            scope: row.requirements,
            agreed_amount_cents: row.proposed_price_cents,
            currency: row.currency,
            stage: 'IN_PROGRESS',
          })
          .onConflict((oc) => oc.columns(['source_type', 'source_id']).doNothing())
          .returning('id')
          .executeTakeFirst();
        engagementId = eng?.id ?? null;
      }
      await recordAudit(tx, { action: 'FREELANCE_HIRE_DECIDED', actorId, traceId });
    });
    return { id, status, engagementId };
  }

  /* ── U QUOTE ── */
  async requestQuotation(
    clientId: string,
    input: {
      freelancerId: string;
      serviceId?: string | null;
      requestNotes: string;
      budgetHintCents?: number | null;
      expectedDeadline?: string | null;
    },
  ) {
    if (clientId === input.freelancerId) {
      throw AppError.invalid([{ field: 'freelancerId', message: 'You cannot quote yourself.' }]);
    }
    return this.database
      .insertInto('freelance.quotation')
      .values({
        client_id: clientId,
        freelancer_id: input.freelancerId,
        service_id: input.serviceId ?? null,
        request_notes: input.requestNotes,
        budget_hint_cents: input.budgetHintCents ?? null,
        expected_deadline: input.expectedDeadline || null,
        status: 'REQUESTED',
      })
      .returning('id')
      .executeTakeFirstOrThrow();
  }

  async listQuotations(actorId: string) {
    const rows = await this.database
      .selectFrom('freelance.quotation')
      .selectAll()
      .where((eb) => eb.or([eb('client_id', '=', actorId), eb('freelancer_id', '=', actorId)]))
      .orderBy('updated_at', 'desc')
      .execute();
    const people = await this.directory.summariesByIds([
      ...rows.map((r) => r.client_id),
      ...rows.map((r) => r.freelancer_id),
    ]);
    return {
      items: rows.map((r) => ({
        id: r.id,
        revisionNo: r.revision_no,
        requestNotes: r.request_notes,
        budgetHintCents: r.budget_hint_cents,
        expectedDeadline: r.expected_deadline,
        title: r.title,
        scope: r.scope,
        totalCents: r.total_cents,
        currency: r.currency,
        deliveryDays: r.delivery_days,
        revisions: r.revisions,
        conditions: r.conditions,
        expiresAt: r.expires_at,
        status: r.status,
        isClient: r.client_id === actorId,
        client: people.get(r.client_id) ?? null,
        freelancer: people.get(r.freelancer_id) ?? null,
      })),
    };
  }

  async updateQuotation(
    actorId: string,
    id: string,
    patch: {
      action: 'SEND' | 'ACCEPT' | 'REJECT' | 'REQUEST_CHANGES';
      title?: string;
      scope?: string;
      totalCents?: number;
      currency?: string;
      deliveryDays?: number;
      revisions?: number;
      conditions?: string;
    },
    traceId: string,
  ) {
    const q = await this.database
      .selectFrom('freelance.quotation')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    if (!q) throw AppError.notFound();
    if (q.client_id !== actorId && q.freelancer_id !== actorId) throw AppError.notFound();
    if (q.status === 'ACCEPTED') {
      throw new AppError(409, 'QUOTE_LOCKED', 'Accepted quotations cannot be edited directly.');
    }

    let engagementId: string | null = null;
    if (patch.action === 'SEND') {
      if (q.freelancer_id !== actorId) {
        throw new AppError(403, 'NOT_ALLOWED', 'Only the freelancer can send quote terms.');
      }
      if (!patch.title || !patch.scope || !patch.totalCents || !patch.deliveryDays) {
        throw AppError.invalid([
          {
            field: 'totalCents',
            message: 'Provide title, scope, total amount, and delivery days.',
          },
        ]);
      }
      await this.database
        .updateTable('freelance.quotation')
        .set({
          title: patch.title,
          scope: patch.scope,
          total_cents: patch.totalCents,
          currency: patch.currency ?? q.currency,
          delivery_days: patch.deliveryDays,
          revisions: patch.revisions ?? 1,
          conditions: patch.conditions ?? null,
          revision_no: q.status === 'CHANGES_REQUESTED' ? q.revision_no + 1 : q.revision_no,
          status: 'SENT',
          updated_at: new Date(),
        })
        .where('id', '=', id)
        .execute();
    } else {
      if (q.client_id !== actorId) {
        throw new AppError(403, 'NOT_ALLOWED', 'Only the client can respond to a quotation.');
      }
      const nextStatus =
        patch.action === 'ACCEPT'
          ? 'ACCEPTED'
          : patch.action === 'REJECT'
            ? 'REJECTED'
            : 'CHANGES_REQUESTED';
      if (nextStatus === 'ACCEPTED' && !q.total_cents) {
        throw new AppError(
          409,
          'QUOTE_INCOMPLETE',
          'Cannot accept before the freelancer sends terms.',
        );
      }
      await this.database.transaction().execute(async (tx) => {
        await tx
          .updateTable('freelance.quotation')
          .set({ status: nextStatus, updated_at: new Date() })
          .where('id', '=', id)
          .execute();
        if (nextStatus === 'ACCEPTED' && q.total_cents) {
          const eng = await tx
            .insertInto('freelance.engagement')
            .values({
              source_type: 'QUOTATION',
              source_id: q.id,
              client_id: q.client_id,
              freelancer_id: q.freelancer_id,
              title: q.title ?? 'Accepted Quotation',
              scope: q.scope ?? q.request_notes,
              agreed_amount_cents: q.total_cents,
              currency: q.currency,
              due_date: q.expected_deadline,
              stage: 'IN_PROGRESS',
            })
            .onConflict((oc) => oc.columns(['source_type', 'source_id']).doNothing())
            .returning('id')
            .executeTakeFirst();
          engagementId = eng?.id ?? null;
          await recordAudit(tx, { action: 'FREELANCE_QUOTE_ACCEPTED', actorId, traceId });
        }
      });
    }
    return { id, engagementId };
  }

  /* ── U PROGRESS (Engagements & Deliverables) ── */
  async listEngagements(actorId: string) {
    const rows = await this.database
      .selectFrom('freelance.engagement')
      .selectAll()
      .where((eb) => eb.or([eb('client_id', '=', actorId), eb('freelancer_id', '=', actorId)]))
      .orderBy('updated_at', 'desc')
      .execute();
    const people = await this.directory.summariesByIds([
      ...rows.map((r) => r.client_id),
      ...rows.map((r) => r.freelancer_id),
    ]);
    return {
      items: rows.map((r) => ({
        id: r.id,
        sourceType: r.source_type,
        title: r.title,
        agreedAmountCents: r.agreed_amount_cents,
        currency: r.currency,
        dueDate: r.due_date,
        stage: r.stage,
        payment: paymentStatusOf(),
        isClient: r.client_id === actorId,
        client: people.get(r.client_id) ?? null,
        freelancer: people.get(r.freelancer_id) ?? null,
      })),
    };
  }

  async getEngagementDetail(actorId: string, id: string) {
    const row = await this.database
      .selectFrom('freelance.engagement')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    if (row.client_id !== actorId && row.freelancer_id !== actorId) throw AppError.notFound();

    const [people, deliverables, reviews] = await Promise.all([
      this.directory.summariesByIds([row.client_id, row.freelancer_id]),
      this.database
        .selectFrom('freelance.deliverable')
        .selectAll()
        .where('engagement_id', '=', id)
        .orderBy('created_at', 'desc')
        .execute(),
      this.database
        .selectFrom('freelance.review')
        .select(['reviewer_id', 'overall_rating', 'comment'])
        .where('engagement_id', '=', id)
        .execute(),
    ]);
    return {
      id: row.id,
      sourceType: row.source_type,
      projectId: row.project_id,
      title: row.title,
      scope: row.scope,
      agreedAmountCents: row.agreed_amount_cents,
      currency: row.currency,
      startDate: row.start_date,
      dueDate: row.due_date,
      stage: row.stage,
      payment: paymentStatusOf(),
      chat: chatPreviewLink('ENGAGEMENT', row.id),
      isClient: row.client_id === actorId,
      client: people.get(row.client_id) ?? null,
      freelancer: people.get(row.freelancer_id) ?? null,
      hasReviewed: reviews.some((r) => r.reviewer_id === actorId),
      deliverables: deliverables.map((d) => ({
        id: d.id,
        title: d.title,
        notes: d.notes,
        externalUrl: d.external_url,
        status: d.status,
        reviewerNote: d.reviewer_note,
        createdAt: d.created_at.toISOString(),
        reviewedAt: d.reviewed_at?.toISOString() ?? null,
      })),
    };
  }

  async changeEngagementStage(
    actorId: string,
    id: string,
    stage: 'IN_PROGRESS' | 'SUBMITTED' | 'REVISION_REQUESTED' | 'APPROVED' | 'COMPLETED',
    traceId: string,
  ) {
    const row = await this.database
      .selectFrom('freelance.engagement')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    if (row.client_id !== actorId && row.freelancer_id !== actorId) throw AppError.notFound();
    if (
      (stage === 'REVISION_REQUESTED' || stage === 'APPROVED' || stage === 'COMPLETED') &&
      row.client_id !== actorId
    ) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the client can approve or complete work.');
    }
    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('freelance.engagement')
        .set({ stage, updated_at: new Date() })
        .where('id', '=', id)
        .execute();
      if (stage === 'COMPLETED' && row.project_id) {
        await tx
          .updateTable('freelance.project')
          .set({ status: 'COMPLETED', updated_at: new Date() })
          .where('id', '=', row.project_id)
          .execute();
      }
      await recordAudit(tx, { action: 'FREELANCE_ENGAGEMENT_STAGE', actorId, traceId });
    });
    return this.getEngagementDetail(actorId, id);
  }

  async submitDeliverable(
    actorId: string,
    engagementId: string,
    input: { title: string; notes?: string; externalUrl?: string | null },
  ) {
    const row = await this.database
      .selectFrom('freelance.engagement')
      .select(['id', 'freelancer_id', 'client_id'])
      .where('id', '=', engagementId)
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    if (row.freelancer_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the assigned freelancer submits deliverables.');
    }
    await this.database.transaction().execute(async (tx) => {
      await tx
        .insertInto('freelance.deliverable')
        .values({
          engagement_id: engagementId,
          submitted_by: actorId,
          title: input.title,
          notes: input.notes ?? '',
          external_url: input.externalUrl || null,
          status: 'SUBMITTED',
        })
        .execute();
      await tx
        .updateTable('freelance.engagement')
        .set({ stage: 'SUBMITTED', updated_at: new Date() })
        .where('id', '=', engagementId)
        .execute();
    });
    return this.getEngagementDetail(actorId, engagementId);
  }

  async reviewDeliverable(
    actorId: string,
    deliverableId: string,
    status: 'APPROVED' | 'REVISION_REQUESTED',
    reviewerNote?: string,
  ) {
    const deliv = await this.database
      .selectFrom('freelance.deliverable as d')
      .innerJoin('freelance.engagement as e', 'e.id', 'd.engagement_id')
      .select(['d.id', 'd.engagement_id', 'e.client_id'])
      .where('d.id', '=', deliverableId)
      .executeTakeFirst();
    if (!deliv) throw AppError.notFound();
    if (deliv.client_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the client can review deliverables.');
    }
    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('freelance.deliverable')
        .set({ status, reviewer_note: reviewerNote || null, reviewed_at: new Date() })
        .where('id', '=', deliverableId)
        .execute();
      await tx
        .updateTable('freelance.engagement')
        .set({
          stage: status === 'APPROVED' ? 'APPROVED' : 'REVISION_REQUESTED',
          updated_at: new Date(),
        })
        .where('id', '=', deliv.engagement_id)
        .execute();
    });
    return this.getEngagementDetail(actorId, deliv.engagement_id);
  }

  /* ── Reviews & Saved & Reports ── */
  async createReview(
    actorId: string,
    engagementId: string,
    input: {
      commRating: number;
      qualityRating: number;
      deliveryRating: number;
      profRating: number;
      overallRating: number;
      comment?: string;
    },
    traceId: string,
  ) {
    const eng = await this.database
      .selectFrom('freelance.engagement')
      .select(['id', 'client_id', 'freelancer_id', 'stage'])
      .where('id', '=', engagementId)
      .executeTakeFirst();
    if (!eng) throw AppError.notFound();
    if (eng.client_id !== actorId && eng.freelancer_id !== actorId) throw AppError.notFound();
    if (eng.stage !== 'COMPLETED' && eng.stage !== 'APPROVED') {
      throw new AppError(409, 'NOT_ELIGIBLE', 'Reviews open once work is approved or completed.');
    }
    const revieweeId = eng.client_id === actorId ? eng.freelancer_id : eng.client_id;
    const dup = await this.database
      .selectFrom('freelance.review')
      .select('id')
      .where('engagement_id', '=', engagementId)
      .where('reviewer_id', '=', actorId)
      .executeTakeFirst();
    if (dup) throw new AppError(409, 'DUPLICATE_REVIEW', 'You already submitted a review.');

    await this.database.transaction().execute(async (tx) => {
      await tx
        .insertInto('freelance.review')
        .values({
          engagement_id: engagementId,
          reviewer_id: actorId,
          reviewee_id: revieweeId,
          comm_rating: input.commRating,
          quality_rating: input.qualityRating,
          delivery_rating: input.deliveryRating,
          prof_rating: input.profRating,
          overall_rating: input.overallRating,
          comment: input.comment || null,
        })
        .execute();
      await recordAudit(tx, { action: 'FREELANCE_REVIEW_CREATED', actorId, traceId });
    });
    return { ok: true };
  }

  async toggleSaved(
    userId: string,
    itemType: 'FREELANCER' | 'PROJECT' | 'SERVICE',
    targetId: string,
  ) {
    const existing = await this.database
      .selectFrom('freelance.saved_item')
      .select('id')
      .where('user_id', '=', userId)
      .where('item_type', '=', itemType)
      .where('target_id', '=', targetId)
      .executeTakeFirst();
    if (existing) {
      await this.database
        .deleteFrom('freelance.saved_item')
        .where('id', '=', existing.id)
        .execute();
      return { saved: false };
    }
    await this.database
      .insertInto('freelance.saved_item')
      .values({ user_id: userId, item_type: itemType, target_id: targetId })
      .execute();
    return { saved: true };
  }

  async listSaved(userId: string) {
    const rows = await this.database
      .selectFrom('freelance.saved_item')
      .selectAll()
      .where('user_id', '=', userId)
      .orderBy('created_at', 'desc')
      .execute();
    return {
      items: rows.map((r) => ({
        id: r.id,
        itemType: r.item_type,
        targetId: r.target_id,
        createdAt: r.created_at.toISOString(),
      })),
    };
  }

  async report(
    reporterId: string,
    input: {
      targetType: 'SERVICE' | 'PROJECT' | 'REVIEW' | 'PROFILE';
      targetId: string;
      reason: 'SPAM' | 'MISLEADING' | 'INAPPROPRIATE' | 'FRAUD' | 'OTHER';
      details?: string;
    },
    traceId: string,
  ) {
    await this.database.transaction().execute(async (tx) => {
      await tx
        .insertInto('freelance.report')
        .values({
          reporter_id: reporterId,
          target_type: input.targetType,
          target_id: input.targetId,
          reason: input.reason,
          details: input.details || null,
        })
        .execute();
      await recordAudit(tx, { action: 'FREELANCE_REPORT_CREATED', actorId: reporterId, traceId });
    });
    return { ok: true };
  }
}
