import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import {
  assertEmployerMember,
  assertEmployerOwnsJob,
  MANAGE_JOB_ROLES,
} from '../access/org-access.js';
import { csvIntList, parsePage } from '../common/validation.js';

export interface JobInput {
  categoryId?: number | null;
  title: string;
  description: string;
  responsibilities?: string | null;
  qualifications?: string | null;
  opportunityType?:
    | 'FULL_TIME'
    | 'PART_TIME'
    | 'INTERNSHIP'
    | 'APPRENTICESHIP'
    | 'CONTRACT'
    | 'FREELANCE_LINK'
    | 'MENTORSHIP'
    | 'COLLABORATION';
  employmentType?: 'FULL_TIME' | 'PART_TIME' | 'INTERNSHIP' | 'APPRENTICESHIP' | 'CONTRACT';
  workArrangement?: 'REMOTE' | 'HYBRID' | 'ONSITE';
  experienceLevel?: 'ENTRY' | 'MID' | 'SENIOR' | 'LEAD' | 'EXECUTIVE';
  minYearsExp?: number | null;
  maxYearsExp?: number | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string;
  salaryPeriod?: 'YEAR' | 'HOUR' | 'MONTH' | 'PROJECT';
  salaryDisclosed?: boolean;
  locationCity?: string | null;
  locationState?: string | null;
  locationCountry?: string;
  openings?: number;
  applicationDeadline?: string | null;
  applicationInstructions?: string | null;
  externalDestinationUrl?: string | null;
  requiredSkillIds?: number[];
  preferredSkillIds?: number[];
  requirements?: {
    label: string;
    requirementType: 'REQUIRED' | 'PREFERRED';
    skillId?: number | null;
  }[];
}

const ALLOWED_JOB_TRANSITIONS: Record<string, ReadonlySet<string>> = {
  DRAFT: new Set(['PUBLISHED', 'ARCHIVED']),
  PUBLISHED: new Set(['CLOSED', 'ARCHIVED']),
  CLOSED: new Set(['PUBLISHED', 'ARCHIVED']),
  ARCHIVED: new Set(['DRAFT']),
  SUSPENDED: new Set([]), // Only administrators can restore suspended listings.
};

@Injectable()
export class JobsService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async listCategories() {
    const items = await this.database
      .selectFrom('career.job_category')
      .select(['id', 'slug', 'name'])
      .orderBy('name')
      .execute();
    return { items };
  }

  async searchPublicJobs(query: Record<string, unknown>, candidateId: string) {
    const { page, pageSize, offset } = parsePage(query, 12, 50);
    const q = typeof query.q === 'string' ? query.q.trim().toLowerCase() : '';
    const company = typeof query.company === 'string' ? query.company.trim().toLowerCase() : '';
    const location = typeof query.location === 'string' ? query.location.trim().toLowerCase() : '';
    const categoryId = query.categoryId ? Number(query.categoryId) : null;
    const skillIds = csvIntList(query.skillIds);
    const employmentType =
      typeof query.employmentType === 'string' ? query.employmentType.trim() : '';
    const workArrangement =
      typeof query.workArrangement === 'string' ? query.workArrangement.trim() : '';
    const experienceLevel =
      typeof query.experienceLevel === 'string' ? query.experienceLevel.trim() : '';
    const opportunityType =
      typeof query.opportunityType === 'string' ? query.opportunityType.trim() : '';
    const salaryMin = query.salaryMin ? Number(query.salaryMin) : null;
    const sort = typeof query.sort === 'string' ? query.sort : 'newest';

    let base = this.database
      .selectFrom('career.job as j')
      .innerJoin('career.employer as e', 'e.id', 'j.employer_id')
      .leftJoin('career.job_category as c', 'c.id', 'j.category_id')
      .where('j.status', '=', 'PUBLISHED')
      .where('e.verification_status', '<>', 'SUSPENDED');

    if (q) {
      base = base.where((eb) =>
        eb.or([
          eb(eb.fn('lower', ['j.title']), 'like', `%${q}%`),
          eb(eb.fn('lower', ['j.description']), 'like', `%${q}%`),
          eb(eb.fn('lower', ['e.name']), 'like', `%${q}%`),
        ]),
      );
    }
    if (company) {
      base = base.where((eb) => eb(eb.fn('lower', ['e.name']), 'like', `%${company}%`));
    }
    if (location) {
      base = base.where((eb) =>
        eb.or([
          eb(eb.fn('lower', ['j.location_city']), 'like', `%${location}%`),
          eb(eb.fn('lower', ['j.location_state']), 'like', `%${location}%`),
          eb(eb.fn('lower', ['j.location_country']), 'like', `%${location}%`),
        ]),
      );
    }
    if (categoryId && Number.isInteger(categoryId)) {
      base = base.where('j.category_id', '=', categoryId);
    }
    if (employmentType) {
      base = base.where('j.employment_type', '=', employmentType as never);
    }
    if (workArrangement) {
      base = base.where('j.work_arrangement', '=', workArrangement as never);
    }
    if (experienceLevel) {
      base = base.where('j.experience_level', '=', experienceLevel as never);
    }
    if (opportunityType) {
      base = base.where('j.opportunity_type', '=', opportunityType as never);
    }
    if (salaryMin && Number.isFinite(salaryMin)) {
      base = base.where('j.salary_disclosed', '=', true).where('j.salary_max', '>=', salaryMin);
    }
    if (skillIds.length > 0) {
      base = base.where(({ exists, selectFrom }) =>
        exists(
          selectFrom('career.job_skill as js')
            .select('js.job_id')
            .whereRef('js.job_id', '=', 'j.id')
            .where('js.skill_id', 'in', skillIds),
        ),
      );
    }

    const totalRow = await base
      .select((eb) => eb.fn.count<string>('j.id').as('count'))
      .executeTakeFirst();
    const total = Number(totalRow?.count ?? 0);

    let ordered = base.select([
      'j.id',
      'j.title',
      'j.employer_id',
      'e.name as employer_name',
      'e.logo_url as employer_logo_url',
      'e.verification_status as employer_verification_status',
      'c.name as category_name',
      'j.opportunity_type',
      'j.employment_type',
      'j.work_arrangement',
      'j.experience_level',
      'j.min_years_exp',
      'j.max_years_exp',
      'j.salary_min',
      'j.salary_max',
      'j.salary_currency',
      'j.salary_period',
      'j.salary_disclosed',
      'j.location_city',
      'j.location_state',
      'j.location_country',
      'j.application_deadline',
      'j.external_destination_url',
      'j.verification_status',
      'j.is_demo',
      'j.published_at',
    ]);

    if (sort === 'salary_desc') {
      ordered = ordered.orderBy('j.salary_max', 'desc').orderBy('j.published_at', 'desc');
    } else if (sort === 'deadline') {
      ordered = ordered.orderBy('j.application_deadline', 'asc').orderBy('j.published_at', 'desc');
    } else {
      ordered = ordered.orderBy('j.published_at', 'desc');
    }

    const rows = await ordered.limit(pageSize).offset(offset).execute();
    const jobIds = rows.map((r) => r.id);

    const [skillsByJob, savedSet, appliedSet] = await Promise.all([
      this.loadJobSkillsMap(jobIds),
      this.loadSavedSet(candidateId, jobIds),
      this.loadAppliedSet(candidateId, jobIds),
    ]);

    return {
      page,
      pageSize,
      total,
      items: rows.map((r) => ({
        id: r.id,
        title: r.title,
        employer: {
          id: r.employer_id,
          name: r.employer_name,
          logoUrl: r.employer_logo_url,
          verificationStatus: r.employer_verification_status,
        },
        categoryName: r.category_name,
        opportunityType: r.opportunity_type,
        employmentType: r.employment_type,
        workArrangement: r.work_arrangement,
        experienceLevel: r.experience_level,
        minYearsExp: r.min_years_exp,
        maxYearsExp: r.max_years_exp,
        salary: r.salary_disclosed
          ? {
              min: r.salary_min,
              max: r.salary_max,
              currency: r.salary_currency,
              period: r.salary_period,
            }
          : null,
        location: {
          city: r.location_city,
          state: r.location_state,
          country: r.location_country,
        },
        applicationDeadline: r.application_deadline,
        externalDestinationUrl: r.external_destination_url,
        verificationStatus: r.verification_status,
        isDemo: r.is_demo,
        publishedAt: r.published_at,
        skills: skillsByJob.get(r.id) ?? [],
        saved: savedSet.has(r.id),
        applied: appliedSet.has(r.id),
      })),
    };
  }

  async getPublicJobDetail(jobId: string, candidateId: string) {
    const row = await this.database
      .selectFrom('career.job as j')
      .innerJoin('career.employer as e', 'e.id', 'j.employer_id')
      .leftJoin('career.job_category as c', 'c.id', 'j.category_id')
      .leftJoin('career.job_verification as jv', 'jv.job_id', 'j.id')
      .select([
        'j.id',
        'j.created_by',
        'j.title',
        'j.description',
        'j.responsibilities',
        'j.qualifications',
        'j.opportunity_type',
        'j.employment_type',
        'j.work_arrangement',
        'j.experience_level',
        'j.min_years_exp',
        'j.max_years_exp',
        'j.salary_min',
        'j.salary_max',
        'j.salary_currency',
        'j.salary_period',
        'j.salary_disclosed',
        'j.location_city',
        'j.location_state',
        'j.location_country',
        'j.openings',
        'j.application_deadline',
        'j.application_instructions',
        'j.external_destination_url',
        'j.status',
        'j.verification_status',
        'j.is_demo',
        'j.last_confirmed_at',
        'j.published_at',
        'e.id as employer_id',
        'e.name as employer_name',
        'e.description as employer_description',
        'e.website_url as employer_website_url',
        'e.logo_url as employer_logo_url',
        'e.industry as employer_industry',
        'e.company_size as employer_size',
        'e.city as employer_city',
        'e.state as employer_state',
        'e.verification_status as employer_verification_status',
        'c.id as category_id',
        'c.name as category_name',
        'jv.employer_identity_status',
        'jv.recruiter_identity_status',
        'jv.last_reviewed_at as job_last_reviewed_at',
      ])
      .where('j.id', '=', jobId)
      .where('j.status', '=', 'PUBLISHED')
      .executeTakeFirst();

    if (!row) throw AppError.notFound();

    const [skills, requirements, savedRow, appRow] = await Promise.all([
      this.database
        .selectFrom('career.job_skill as js')
        .innerJoin('identity.skill as s', 's.id', 'js.skill_id')
        .select(['s.id', 's.name', 'js.requirement_type'])
        .where('js.job_id', '=', jobId)
        .orderBy('js.requirement_type', 'desc')
        .orderBy('s.name', 'asc')
        .execute(),
      this.database
        .selectFrom('career.job_requirement')
        .select(['id', 'label', 'requirement_type', 'skill_id'])
        .where('job_id', '=', jobId)
        .orderBy('sort_order', 'asc')
        .execute(),
      this.database
        .selectFrom('career.saved_opportunity')
        .select('id')
        .where('user_id', '=', candidateId)
        .where('job_id', '=', jobId)
        .executeTakeFirst(),
      this.database
        .selectFrom('career.job_application')
        .select(['id', 'reference_code', 'status'])
        .where('candidate_id', '=', candidateId)
        .where('job_id', '=', jobId)
        .executeTakeFirst(),
    ]);

    return {
      id: row.id,
      recruiterId: row.created_by,
      title: row.title,
      description: row.description,
      responsibilities: row.responsibilities,
      qualifications: row.qualifications,
      opportunityType: row.opportunity_type,
      employmentType: row.employment_type,
      workArrangement: row.work_arrangement,
      experienceLevel: row.experience_level,
      minYearsExp: row.min_years_exp,
      maxYearsExp: row.max_years_exp,
      salary: row.salary_disclosed
        ? {
            min: row.salary_min,
            max: row.salary_max,
            currency: row.salary_currency,
            period: row.salary_period,
          }
        : null,
      location: {
        city: row.location_city,
        state: row.location_state,
        country: row.location_country,
      },
      openings: row.openings,
      applicationDeadline: row.application_deadline,
      applicationInstructions: row.application_instructions,
      externalDestinationUrl: row.external_destination_url,
      publishedAt: row.published_at,
      isDemo: row.is_demo,
      category: row.category_id ? { id: row.category_id, name: row.category_name } : null,
      employer: {
        id: row.employer_id,
        name: row.employer_name,
        description: row.employer_description,
        websiteUrl: row.employer_website_url,
        logoUrl: row.employer_logo_url,
        industry: row.employer_industry,
        companySize: row.employer_size,
        city: row.employer_city,
        state: row.employer_state,
        verificationStatus: row.employer_verification_status,
      },
      trust: {
        jobVerificationStatus: row.verification_status,
        employerIdentityStatus: row.employer_identity_status ?? row.employer_verification_status,
        recruiterIdentityStatus: row.recruiter_identity_status ?? 'VERIFICATION_PENDING',
        lastEmployerConfirmation: row.last_confirmed_at,
        lastReviewedAt: row.job_last_reviewed_at,
        salaryDisclosed: row.salary_disclosed,
      },
      skills: skills.map((s) => ({
        id: s.id,
        name: s.name,
        requirementType: s.requirement_type,
      })),
      requirements: requirements.map((r) => ({
        id: r.id,
        label: r.label,
        requirementType: r.requirement_type,
        skillId: r.skill_id,
      })),
      saved: Boolean(savedRow),
      application: appRow
        ? { id: appRow.id, referenceCode: appRow.reference_code, status: appRow.status }
        : null,
    };
  }

  // --- Employer job management ---
  async listEmployerJobs(employerId: string, userId: string, status?: string) {
    await assertEmployerMember(this.database, employerId, userId);
    let query = this.database
      .selectFrom('career.job as j')
      .leftJoin('career.job_category as c', 'c.id', 'j.category_id')
      .select([
        'j.id',
        'j.created_by',
        'j.title',
        'j.status',
        'j.verification_status',
        'j.opportunity_type',
        'j.employment_type',
        'j.work_arrangement',
        'j.experience_level',
        'j.openings',
        'j.application_deadline',
        'j.published_at',
        'j.updated_at',
        'c.name as category_name',
      ])
      .where('j.employer_id', '=', employerId)
      .orderBy('j.updated_at', 'desc');
    if (status) {
      query = query.where('j.status', '=', status as never);
    }
    const rows = await query.execute();
    const jobIds = rows.map((r) => r.id);
    const appCounts =
      jobIds.length === 0
        ? []
        : await this.database
            .selectFrom('career.job_application')
            .select(['job_id', (eb) => eb.fn.count<string>('id').as('count')])
            .where('job_id', 'in', jobIds)
            .groupBy('job_id')
            .execute();
    const countMap = new Map(appCounts.map((c) => [c.job_id, Number(c.count)]));
    return {
      items: rows.map((r) => ({
        id: r.id,
        title: r.title,
        status: r.status,
        verificationStatus: r.verification_status,
        categoryName: r.category_name,
        opportunityType: r.opportunity_type,
        employmentType: r.employment_type,
        workArrangement: r.work_arrangement,
        experienceLevel: r.experience_level,
        openings: r.openings,
        applicationDeadline: r.application_deadline,
        publishedAt: r.published_at,
        updatedAt: r.updated_at,
        applicationCount: countMap.get(r.id) ?? 0,
      })),
    };
  }

  async getEmployerJob(employerId: string, userId: string, jobId: string) {
    await assertEmployerMember(this.database, employerId, userId);
    const job = await assertEmployerOwnsJob(this.database, employerId, jobId);
    const [skills, requirements, history] = await Promise.all([
      this.database
        .selectFrom('career.job_skill as js')
        .innerJoin('identity.skill as s', 's.id', 'js.skill_id')
        .select(['s.id', 's.name', 'js.requirement_type'])
        .where('js.job_id', '=', jobId)
        .execute(),
      this.database
        .selectFrom('career.job_requirement')
        .selectAll()
        .where('job_id', '=', jobId)
        .orderBy('sort_order')
        .execute(),
      this.database
        .selectFrom('career.job_status_history')
        .selectAll()
        .where('job_id', '=', jobId)
        .orderBy('occurred_at', 'desc')
        .execute(),
    ]);
    return {
      id: job.id,
      employerId: job.employer_id,
      categoryId: job.category_id,
      title: job.title,
      description: job.description,
      responsibilities: job.responsibilities,
      qualifications: job.qualifications,
      opportunityType: job.opportunity_type,
      employmentType: job.employment_type,
      workArrangement: job.work_arrangement,
      experienceLevel: job.experience_level,
      minYearsExp: job.min_years_exp,
      maxYearsExp: job.max_years_exp,
      salaryMin: job.salary_min,
      salaryMax: job.salary_max,
      salaryCurrency: job.salary_currency,
      salaryPeriod: job.salary_period,
      salaryDisclosed: job.salary_disclosed,
      locationCity: job.location_city,
      locationState: job.location_state,
      locationCountry: job.location_country,
      openings: job.openings,
      applicationDeadline: job.application_deadline,
      applicationInstructions: job.application_instructions,
      externalDestinationUrl: job.external_destination_url,
      status: job.status,
      verificationStatus: job.verification_status,
      version: job.version,
      publishedAt: job.published_at,
      skills: skills.map((s) => ({ id: s.id, name: s.name, requirementType: s.requirement_type })),
      requirements: requirements.map((r) => ({
        id: r.id,
        label: r.label,
        requirementType: r.requirement_type,
        skillId: r.skill_id,
      })),
      statusHistory: history.map((h) => ({
        id: h.id,
        previousStatus: h.previous_status,
        newStatus: h.new_status,
        reason: h.reason,
        occurredAt: h.occurred_at,
      })),
    };
  }

  async createJob(
    employerId: string,
    userId: string,
    input: JobInput & { publishNow?: boolean },
    traceId: string,
  ) {
    await assertEmployerMember(this.database, employerId, userId, MANAGE_JOB_ROLES);
    const status = input.publishNow ? 'PUBLISHED' : 'DRAFT';
    const created = await this.database.transaction().execute(async (tx) => {
      const job = await tx
        .insertInto('career.job')
        .values({
          employer_id: employerId,
          created_by: userId,
          category_id: input.categoryId ?? null,
          title: input.title,
          description: input.description,
          responsibilities: input.responsibilities ?? null,
          qualifications: input.qualifications ?? null,
          opportunity_type: input.opportunityType ?? 'FULL_TIME',
          employment_type: input.employmentType ?? 'FULL_TIME',
          work_arrangement: input.workArrangement ?? 'REMOTE',
          experience_level: input.experienceLevel ?? 'ENTRY',
          min_years_exp: input.minYearsExp ?? null,
          max_years_exp: input.maxYearsExp ?? null,
          salary_min: input.salaryMin ?? null,
          salary_max: input.salaryMax ?? null,
          salary_currency: input.salaryCurrency ?? 'USD',
          salary_period: input.salaryPeriod ?? 'YEAR',
          salary_disclosed: Boolean(input.salaryDisclosed),
          location_city: input.locationCity ?? null,
          location_state: input.locationState ?? null,
          location_country: input.locationCountry ?? 'US',
          openings: input.openings ?? 1,
          application_deadline: input.applicationDeadline
            ? new Date(input.applicationDeadline)
            : null,
          application_instructions: input.applicationInstructions ?? null,
          external_destination_url: input.externalDestinationUrl ?? null,
          status,
          verification_status: 'VERIFICATION_PENDING',
          last_confirmed_at: new Date(),
          published_at: input.publishNow ? new Date() : null,
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      await tx
        .insertInto('career.job_verification')
        .values({ job_id: job.id, status: 'VERIFICATION_PENDING', last_confirmed_at: new Date() })
        .execute();

      await this.replaceJobSkills(
        tx,
        job.id,
        input.requiredSkillIds ?? [],
        input.preferredSkillIds ?? [],
      );
      if (input.requirements) {
        await this.replaceJobRequirements(tx, job.id, input.requirements);
      }
      await tx
        .insertInto('career.job_status_history')
        .values({
          job_id: job.id,
          previous_status: null,
          new_status: status,
          actor_id: userId,
          reason: input.publishNow ? 'Created and published' : 'Saved as draft',
        })
        .execute();
      await recordAudit(tx, {
        action: 'JOB_CREATED',
        actorId: userId,
        detail: status,
        traceId,
      });
      return job;
    });
    return this.getEmployerJob(employerId, userId, created.id);
  }

  async updateJob(
    employerId: string,
    userId: string,
    jobId: string,
    input: Partial<JobInput>,
    traceId: string,
  ) {
    await assertEmployerMember(this.database, employerId, userId, MANAGE_JOB_ROLES);
    await assertEmployerOwnsJob(this.database, employerId, jobId);

    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('career.job')
        .set((eb) => ({
          ...(input.categoryId !== undefined ? { category_id: input.categoryId } : {}),
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.responsibilities !== undefined
            ? { responsibilities: input.responsibilities }
            : {}),
          ...(input.qualifications !== undefined ? { qualifications: input.qualifications } : {}),
          ...(input.opportunityType !== undefined
            ? { opportunity_type: input.opportunityType }
            : {}),
          ...(input.employmentType !== undefined ? { employment_type: input.employmentType } : {}),
          ...(input.workArrangement !== undefined
            ? { work_arrangement: input.workArrangement }
            : {}),
          ...(input.experienceLevel !== undefined
            ? { experience_level: input.experienceLevel }
            : {}),
          ...(input.minYearsExp !== undefined ? { min_years_exp: input.minYearsExp } : {}),
          ...(input.maxYearsExp !== undefined ? { max_years_exp: input.maxYearsExp } : {}),
          ...(input.salaryMin !== undefined ? { salary_min: input.salaryMin } : {}),
          ...(input.salaryMax !== undefined ? { salary_max: input.salaryMax } : {}),
          ...(input.salaryCurrency !== undefined ? { salary_currency: input.salaryCurrency } : {}),
          ...(input.salaryPeriod !== undefined ? { salary_period: input.salaryPeriod } : {}),
          ...(input.salaryDisclosed !== undefined
            ? { salary_disclosed: input.salaryDisclosed }
            : {}),
          ...(input.locationCity !== undefined ? { location_city: input.locationCity } : {}),
          ...(input.locationState !== undefined ? { location_state: input.locationState } : {}),
          ...(input.locationCountry !== undefined
            ? { location_country: input.locationCountry }
            : {}),
          ...(input.openings !== undefined ? { openings: input.openings } : {}),
          ...(input.applicationDeadline !== undefined
            ? {
                application_deadline: input.applicationDeadline
                  ? new Date(input.applicationDeadline)
                  : null,
              }
            : {}),
          ...(input.applicationInstructions !== undefined
            ? { application_instructions: input.applicationInstructions }
            : {}),
          ...(input.externalDestinationUrl !== undefined
            ? { external_destination_url: input.externalDestinationUrl }
            : {}),
          last_confirmed_at: new Date(),
          version: eb('version', '+', 1),
          updated_at: new Date(),
        }))
        .where('id', '=', jobId)
        .execute();

      if (input.requiredSkillIds !== undefined || input.preferredSkillIds !== undefined) {
        const existingSkills = await tx
          .selectFrom('career.job_skill')
          .select(['skill_id', 'requirement_type'])
          .where('job_id', '=', jobId)
          .execute();
        const reqIds =
          input.requiredSkillIds ??
          existingSkills.filter((s) => s.requirement_type === 'REQUIRED').map((s) => s.skill_id);
        const prefIds =
          input.preferredSkillIds ??
          existingSkills.filter((s) => s.requirement_type === 'PREFERRED').map((s) => s.skill_id);
        await this.replaceJobSkills(tx, jobId, reqIds, prefIds);
      }
      if (input.requirements !== undefined) {
        await this.replaceJobRequirements(tx, jobId, input.requirements);
      }
      await recordAudit(tx, {
        action: 'JOB_UPDATED',
        actorId: userId,
        detail: jobId.slice(0, 8),
        traceId,
      });
    });

    return this.getEmployerJob(employerId, userId, jobId);
  }

  async transitionJobStatus(
    employerId: string,
    userId: string,
    jobId: string,
    nextStatus: 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED',
    reason: string | null,
    traceId: string,
  ) {
    await assertEmployerMember(this.database, employerId, userId, MANAGE_JOB_ROLES);
    const job = await assertEmployerOwnsJob(this.database, employerId, jobId);
    if (!ALLOWED_JOB_TRANSITIONS[job.status]?.has(nextStatus)) {
      throw new AppError(
        409,
        'INVALID_TRANSITION',
        `Cannot change job status from ${job.status} to ${nextStatus}.`,
      );
    }
    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('career.job')
        .set({
          status: nextStatus,
          ...(nextStatus === 'PUBLISHED'
            ? { published_at: new Date(), last_confirmed_at: new Date() }
            : {}),
          ...(nextStatus === 'CLOSED' ? { closed_at: new Date() } : {}),
          updated_at: new Date(),
        })
        .where('id', '=', jobId)
        .execute();
      await tx
        .insertInto('career.job_status_history')
        .values({
          job_id: jobId,
          previous_status: job.status,
          new_status: nextStatus,
          actor_id: userId,
          reason,
        })
        .execute();
      await recordAudit(tx, {
        action: 'JOB_STATUS_CHANGED',
        actorId: userId,
        detail: `${job.status}->${nextStatus}`,
        traceId,
      });
    });
    return this.getEmployerJob(employerId, userId, jobId);
  }

  private async replaceJobSkills(
    tx: Database,
    jobId: string,
    requiredIds: number[],
    preferredIds: number[],
  ) {
    await tx.deleteFrom('career.job_skill').where('job_id', '=', jobId).execute();
    const seen = new Set<number>();
    const rows: { job_id: string; skill_id: number; requirement_type: 'REQUIRED' | 'PREFERRED' }[] =
      [];
    for (const id of requiredIds) {
      if (!seen.has(id)) {
        seen.add(id);
        rows.push({ job_id: jobId, skill_id: id, requirement_type: 'REQUIRED' });
      }
    }
    for (const id of preferredIds) {
      if (!seen.has(id)) {
        seen.add(id);
        rows.push({ job_id: jobId, skill_id: id, requirement_type: 'PREFERRED' });
      }
    }
    if (rows.length > 0) {
      await tx.insertInto('career.job_skill').values(rows).execute();
    }
  }

  private async replaceJobRequirements(
    tx: Database,
    jobId: string,
    items: { label: string; requirementType: 'REQUIRED' | 'PREFERRED'; skillId?: number | null }[],
  ) {
    await tx.deleteFrom('career.job_requirement').where('job_id', '=', jobId).execute();
    if (items.length === 0) return;
    await tx
      .insertInto('career.job_requirement')
      .values(
        items.map((item, idx) => ({
          job_id: jobId,
          label: item.label,
          requirement_type: item.requirementType,
          skill_id: item.skillId ?? null,
          sort_order: idx,
        })),
      )
      .execute();
  }

  private async loadJobSkillsMap(jobIds: string[]) {
    const map = new Map<string, { id: number; name: string; requirementType: string }[]>();
    if (jobIds.length === 0) return map;
    const rows = await this.database
      .selectFrom('career.job_skill as js')
      .innerJoin('identity.skill as s', 's.id', 'js.skill_id')
      .select(['js.job_id', 's.id', 's.name', 'js.requirement_type'])
      .where('js.job_id', 'in', jobIds)
      .orderBy('js.requirement_type', 'desc')
      .orderBy('s.name', 'asc')
      .execute();
    for (const r of rows) {
      const list = map.get(r.job_id) ?? [];
      list.push({ id: r.id, name: r.name, requirementType: r.requirement_type });
      map.set(r.job_id, list);
    }
    return map;
  }

  private async loadSavedSet(userId: string, jobIds: string[]) {
    if (jobIds.length === 0) return new Set<string>();
    const rows = await this.database
      .selectFrom('career.saved_opportunity')
      .select('job_id')
      .where('user_id', '=', userId)
      .where('job_id', 'in', jobIds)
      .execute();
    return new Set(rows.map((r) => r.job_id));
  }

  private async loadAppliedSet(userId: string, jobIds: string[]) {
    if (jobIds.length === 0) return new Set<string>();
    const rows = await this.database
      .selectFrom('career.job_application')
      .select('job_id')
      .where('candidate_id', '=', userId)
      .where('job_id', 'in', jobIds)
      .execute();
    return new Set(rows.map((r) => r.job_id));
  }
}
