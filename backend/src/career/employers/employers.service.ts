import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import {
  assertEmployerMember,
  type EmployerOrgRole,
  MANAGE_TEAM_ROLES,
} from '../access/org-access.js';
import { slugify } from '../common/validation.js';

@Injectable()
export class EmployersService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async listMine(userId: string) {
    const rows = await this.database
      .selectFrom('career.employer_member as m')
      .innerJoin('career.employer as e', 'e.id', 'm.employer_id')
      .select([
        'e.id',
        'e.name',
        'e.slug',
        'e.industry',
        'e.city',
        'e.state',
        'e.verification_status',
        'e.is_demo',
        'm.org_role',
        'm.title as member_title',
      ])
      .where('m.user_id', '=', userId)
      .where('m.status', '=', 'ACTIVE')
      .orderBy('e.name')
      .execute();

    return {
      items: rows.map((r) => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        industry: r.industry,
        city: r.city,
        state: r.state,
        verificationStatus: r.verification_status,
        isDemo: r.is_demo,
        orgRole: r.org_role,
        memberTitle: r.member_title,
      })),
    };
  }

  async create(
    userId: string,
    input: {
      name: string;
      description?: string | null;
      websiteUrl?: string | null;
      logoUrl?: string | null;
      industry?: string | null;
      companySize?: '1_10' | '11_50' | '51_200' | '201_1000' | '1001_PLUS' | null;
      city?: string | null;
      state?: string | null;
      country?: string;
    },
    traceId: string,
  ) {
    const slug = `${slugify(input.name)}-${Math.random().toString(36).slice(2, 6)}`;
    const employer = await this.database.transaction().execute(async (tx) => {
      const created = await tx
        .insertInto('career.employer')
        .values({
          name: input.name,
          slug,
          description: input.description ?? null,
          website_url: input.websiteUrl ?? null,
          logo_url: input.logoUrl ?? null,
          industry: input.industry ?? null,
          company_size: input.companySize ?? null,
          city: input.city ?? null,
          state: input.state ?? null,
          country: input.country ?? 'US',
          verification_status: 'VERIFICATION_PENDING',
          created_by: userId,
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      await tx
        .insertInto('career.employer_member')
        .values({
          employer_id: created.id,
          user_id: userId,
          org_role: 'OWNER',
          status: 'ACTIVE',
          title: 'Owner',
        })
        .execute();

      await tx
        .insertInto('career.employer_verification')
        .values({ employer_id: created.id, status: 'VERIFICATION_PENDING' })
        .execute();

      await recordAudit(tx, {
        action: 'EMPLOYER_CREATED',
        actorId: userId,
        detail: created.id.slice(0, 8),
        traceId,
      });
      return created;
    });

    return mapEmployer(employer);
  }

  async getForMember(employerId: string, userId: string) {
    const membership = await assertEmployerMember(this.database, employerId, userId);
    const employer = await this.database
      .selectFrom('career.employer')
      .selectAll()
      .where('id', '=', employerId)
      .executeTakeFirst();
    if (!employer) throw AppError.notFound();
    const verification = await this.database
      .selectFrom('career.employer_verification')
      .selectAll()
      .where('employer_id', '=', employerId)
      .executeTakeFirst();
    return {
      ...mapEmployer(employer),
      orgRole: membership.orgRole,
      verification: verification
        ? {
            status: verification.status,
            domainChecked: verification.domain_checked,
            detailsReviewed: verification.details_reviewed,
            lastReviewedAt: verification.last_reviewed_at,
            notes: verification.notes,
          }
        : null,
    };
  }

  async update(
    employerId: string,
    userId: string,
    input: Partial<{
      name: string;
      description: string | null;
      websiteUrl: string | null;
      logoUrl: string | null;
      industry: string | null;
      companySize: '1_10' | '11_50' | '51_200' | '201_1000' | '1001_PLUS' | null;
      city: string | null;
      state: string | null;
      country: string;
    }>,
    traceId: string,
  ) {
    await assertEmployerMember(this.database, employerId, userId, MANAGE_TEAM_ROLES);
    const updated = await this.database.transaction().execute(async (tx) => {
      const row = await tx
        .updateTable('career.employer')
        .set((eb) => ({
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.websiteUrl !== undefined ? { website_url: input.websiteUrl } : {}),
          ...(input.logoUrl !== undefined ? { logo_url: input.logoUrl } : {}),
          ...(input.industry !== undefined ? { industry: input.industry } : {}),
          ...(input.companySize !== undefined ? { company_size: input.companySize } : {}),
          ...(input.city !== undefined ? { city: input.city } : {}),
          ...(input.state !== undefined ? { state: input.state } : {}),
          ...(input.country !== undefined ? { country: input.country } : {}),
          version: eb('version', '+', 1),
          updated_at: new Date(),
        }))
        .where('id', '=', employerId)
        .returningAll()
        .executeTakeFirst();
      if (!row) throw AppError.notFound();
      await recordAudit(tx, {
        action: 'EMPLOYER_UPDATED',
        actorId: userId,
        detail: employerId.slice(0, 8),
        traceId,
      });
      return row;
    });
    return mapEmployer(updated);
  }

  async listMembers(employerId: string, userId: string) {
    await assertEmployerMember(this.database, employerId, userId);
    const rows = await this.database
      .selectFrom('career.employer_member as m')
      .innerJoin('identity.users as u', 'u.id', 'm.user_id')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'u.id')
      .select([
        'm.id',
        'm.user_id',
        'm.org_role',
        'm.status',
        'm.title',
        'm.created_at',
        'u.email',
        'p.display_name',
      ])
      .where('m.employer_id', '=', employerId)
      .where('m.status', '<>', 'REMOVED')
      .orderBy('m.created_at')
      .execute();

    return {
      items: rows.map((r) => ({
        id: r.id,
        userId: r.user_id,
        displayName: r.display_name,
        email: r.email,
        orgRole: r.org_role,
        status: r.status,
        title: r.title,
        createdAt: r.created_at,
      })),
    };
  }

  async addMember(
    employerId: string,
    actorId: string,
    input: { email: string; orgRole: EmployerOrgRole; title?: string | null },
    traceId: string,
  ) {
    await assertEmployerMember(this.database, employerId, actorId, MANAGE_TEAM_ROLES);
    const user = await this.database
      .selectFrom('identity.users')
      .select(['id', 'status'])
      .where('email', '=', input.email.toLowerCase())
      .executeTakeFirst();
    if (!user || user.status !== 'ACTIVE') {
      throw new AppError(404, 'USER_NOT_FOUND', 'No active platform account matches that email.');
    }
    const row = await this.database.transaction().execute(async (tx) => {
      const member = await tx
        .insertInto('career.employer_member')
        .values({
          employer_id: employerId,
          user_id: user.id,
          org_role: input.orgRole,
          status: 'ACTIVE',
          title: input.title ?? null,
        })
        .onConflict((oc) =>
          oc.columns(['employer_id', 'user_id']).doUpdateSet({
            org_role: input.orgRole,
            status: 'ACTIVE',
            title: input.title ?? null,
            updated_at: new Date(),
          }),
        )
        .returningAll()
        .executeTakeFirstOrThrow();
      await recordAudit(tx, {
        action: 'EMPLOYER_MEMBER_CHANGED',
        actorId,
        detail: `${input.orgRole}`,
        traceId,
      });
      return member;
    });
    return { id: row.id, userId: row.user_id, orgRole: row.org_role, status: row.status };
  }

  async removeMember(employerId: string, actorId: string, memberId: string, traceId: string) {
    await assertEmployerMember(this.database, employerId, actorId, MANAGE_TEAM_ROLES);
    const target = await this.database
      .selectFrom('career.employer_member')
      .select(['id', 'org_role', 'user_id'])
      .where('id', '=', memberId)
      .where('employer_id', '=', employerId)
      .where('status', '=', 'ACTIVE')
      .executeTakeFirst();
    if (!target) throw AppError.notFound();
    if (target.org_role === 'OWNER') {
      throw new AppError(
        409,
        'CANNOT_REMOVE_OWNER',
        'Transfer ownership before removing the owner.',
      );
    }
    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('career.employer_member')
        .set({ status: 'REMOVED', updated_at: new Date() })
        .where('id', '=', memberId)
        .execute();
      await recordAudit(tx, {
        action: 'EMPLOYER_MEMBER_CHANGED',
        actorId,
        detail: 'REMOVED',
        traceId,
      });
    });
    return { removed: true };
  }

  async getDashboard(employerId: string, userId: string) {
    await assertEmployerMember(this.database, employerId, userId);

    const [jobCounts, appCounts, upcomingInterviews, recentActivity] = await Promise.all([
      this.database
        .selectFrom('career.job')
        .select(['status', (eb) => eb.fn.count<string>('id').as('count')])
        .where('employer_id', '=', employerId)
        .groupBy('status')
        .execute(),
      this.database
        .selectFrom('career.job_application as a')
        .innerJoin('career.job as j', 'j.id', 'a.job_id')
        .select(['a.status', (eb) => eb.fn.count<string>('a.id').as('count')])
        .where('j.employer_id', '=', employerId)
        .groupBy('a.status')
        .execute(),
      this.database
        .selectFrom('career.interview as i')
        .innerJoin('career.job_application as a', 'a.id', 'i.application_id')
        .innerJoin('career.job as j', 'j.id', 'a.job_id')
        .innerJoin('identity.user_profile as p', 'p.user_id', 'a.candidate_id')
        .select([
          'i.id',
          'i.title',
          'i.interview_mode',
          'i.starts_at',
          'i.ends_at',
          'i.timezone',
          'i.status',
          'j.title as job_title',
          'p.display_name as candidate_name',
        ])
        .where('i.employer_id', '=', employerId)
        .where('i.status', 'in', ['SCHEDULED', 'RESCHEDULED'])
        .where('i.starts_at', '>=', new Date())
        .orderBy('i.starts_at', 'asc')
        .limit(6)
        .execute(),
      this.database
        .selectFrom('career.application_status_history as h')
        .innerJoin('career.job_application as a', 'a.id', 'h.application_id')
        .innerJoin('career.job as j', 'j.id', 'a.job_id')
        .select([
          'h.id',
          'h.previous_status',
          'h.new_status',
          'h.occurred_at',
          'a.reference_code',
          'j.title as job_title',
        ])
        .where('j.employer_id', '=', employerId)
        .orderBy('h.occurred_at', 'desc')
        .limit(10)
        .execute(),
    ]);

    const jMap = Object.fromEntries(jobCounts.map((r) => [r.status, Number(r.count)]));
    const aMap = Object.fromEntries(appCounts.map((r) => [r.status, Number(r.count)]));
    const totalApps = Object.values(aMap).reduce((sum, n) => sum + n, 0);

    return {
      jobs: {
        active: jMap.PUBLISHED ?? 0,
        draft: jMap.DRAFT ?? 0,
        closed: jMap.CLOSED ?? 0,
        archived: jMap.ARCHIVED ?? 0,
        suspended: jMap.SUSPENDED ?? 0,
        total: Object.values(jMap).reduce((sum, n) => sum + n, 0),
      },
      applications: {
        total: totalApps,
        needingReview: (aMap.SUBMITTED ?? 0) + (aMap.UNDER_REVIEW ?? 0),
        shortlisted: aMap.SHORTLISTED ?? 0,
        assessment: aMap.ASSESSMENT ?? 0,
        interview: aMap.INTERVIEW ?? 0,
        selected: aMap.SELECTED ?? 0,
        rejected: aMap.REJECTED ?? 0,
        withdrawn: aMap.WITHDRAWN ?? 0,
      },
      upcomingInterviews: upcomingInterviews.map((i) => ({
        id: i.id,
        title: i.title,
        mode: i.interview_mode,
        startsAt: i.starts_at,
        endsAt: i.ends_at,
        timezone: i.timezone,
        status: i.status,
        jobTitle: i.job_title,
        candidateName: i.candidate_name,
      })),
      recentActivity: recentActivity.map((h) => ({
        id: h.id,
        previousStatus: h.previous_status,
        newStatus: h.new_status,
        occurredAt: h.occurred_at,
        referenceCode: h.reference_code,
        jobTitle: h.job_title,
      })),
    };
  }
}

function mapEmployer(e: {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  website_url: string | null;
  logo_url: string | null;
  industry: string | null;
  company_size: string | null;
  city: string | null;
  state: string | null;
  country: string;
  verification_status: string;
  is_demo: boolean;
  version: number;
  created_at: Date;
  updated_at: Date;
}) {
  return {
    id: e.id,
    name: e.name,
    slug: e.slug,
    description: e.description,
    websiteUrl: e.website_url,
    logoUrl: e.logo_url,
    industry: e.industry,
    companySize: e.company_size,
    city: e.city,
    state: e.state,
    country: e.country,
    verificationStatus: e.verification_status,
    isDemo: e.is_demo,
    version: e.version,
    createdAt: e.created_at,
    updatedAt: e.updated_at,
  };
}
