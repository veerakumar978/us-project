import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import { slugify } from '../common/validation.js';

@Injectable()
export class OrganisationService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  private async getManagedOrgId(userId: string): Promise<string | null> {
    const membership = await this.db
      .selectFrom('learn.organisation_member')
      .select(['organisation_id'])
      .where('user_id', '=', userId)
      .where('org_role', 'in', ['ORG_ADMIN', 'COORDINATOR'])
      .where('status', '=', 'ACTIVE')
      .executeTakeFirst();
    return membership?.organisation_id ?? null;
  }

  async getDashboard(userId: string) {
    const orgId = await this.getManagedOrgId(userId);
    if (!orgId) {
      return { organisation: null, departments: [], batches: [], assignments: [], members: [] };
    }

    const [org, departments, batches, assignments, members] = await Promise.all([
      this.db
        .selectFrom('learn.organisation')
        .selectAll()
        .where('id', '=', orgId)
        .executeTakeFirst(),
      this.db
        .selectFrom('learn.org_department')
        .selectAll()
        .where('organisation_id', '=', orgId)
        .orderBy('name', 'asc')
        .execute(),
      this.db
        .selectFrom('learn.org_batch as b')
        .leftJoin('learn.org_department as d', 'd.id', 'b.department_id')
        .leftJoin('identity.user_profile as ip', 'ip.user_id', 'b.instructor_id')
        .select([
          'b.id',
          'b.name',
          'b.status',
          'b.start_date',
          'b.end_date',
          'd.name as department_name',
          'ip.display_name as instructor_name',
        ])
        .where('b.organisation_id', '=', orgId)
        .orderBy('b.created_at', 'desc')
        .execute(),
      this.db
        .selectFrom('learn.org_course_assignment as a')
        .innerJoin('learn.org_batch as b', 'b.id', 'a.batch_id')
        .innerJoin('learn.course as c', 'c.id', 'a.course_id')
        .select([
          'a.id',
          'a.due_date',
          'b.name as batch_name',
          'c.id as course_id',
          'c.title as course_title',
        ])
        .where('a.organisation_id', '=', orgId)
        .execute(),
      this.db
        .selectFrom('learn.organisation_member as m')
        .leftJoin('identity.user_profile as p', 'p.user_id', 'm.user_id')
        .select(['m.user_id', 'm.org_role', 'm.status', 'p.display_name'])
        .where('m.organisation_id', '=', orgId)
        .where('m.status', '=', 'ACTIVE')
        .execute(),
    ]);

    return {
      organisation: org
        ? {
            id: org.id,
            name: org.name,
            slug: org.slug,
            orgType: org.org_type,
            description: org.description,
            websiteUrl: org.website_url,
            verificationStatus: org.verification_status,
          }
        : null,
      departments: departments.map((d) => ({
        id: d.id,
        name: d.name,
        code: d.code,
        description: d.description,
      })),
      batches: batches.map((b) => ({
        id: b.id,
        name: b.name,
        status: b.status,
        departmentName: b.department_name,
        instructorName: b.instructor_name,
        startDate: b.start_date,
        endDate: b.end_date,
      })),
      assignments: assignments.map((a) => ({
        id: a.id,
        batchName: a.batch_name,
        courseId: a.course_id,
        courseTitle: a.course_title,
        dueDate: a.due_date,
      })),
      members: members.map((m) => ({
        userId: m.user_id,
        fullName: m.display_name ?? 'Member',
        orgRole: m.org_role,
      })),
    };
  }

  async createOrganisation(
    userId: string,
    input: {
      name: string;
      orgType: 'SCHOOL' | 'COLLEGE' | 'UNIVERSITY' | 'TRAINING_INSTITUTE' | 'CORPORATE';
      description?: string | null;
      websiteUrl?: string | null;
    },
    traceId: string,
  ) {
    const org = await this.db
      .insertInto('learn.organisation')
      .values({
        name: input.name,
        slug: slugify(input.name),
        org_type: input.orgType,
        description: input.description ?? null,
        website_url: input.websiteUrl ?? null,
        created_by: userId,
      })
      .returning(['id', 'name', 'slug'])
      .executeTakeFirstOrThrow();

    await this.db
      .insertInto('learn.organisation_member')
      .values({
        organisation_id: org.id,
        user_id: userId,
        org_role: 'ORG_ADMIN',
        status: 'ACTIVE',
      })
      .execute();

    await recordAudit(this.db, {
      actorId: userId,
      action: 'LEARN_ORG_CHANGED',
      detail: 'CREATED',
      traceId,
    });
    return org;
  }

  async createDepartment(
    userId: string,
    input: { name: string; code?: string | null; description?: string | null },
  ) {
    const orgId = await this.getManagedOrgId(userId);
    if (!orgId) throw new AppError(409, 'CONFLICT', 'Create an organisation profile first.');
    return this.db
      .insertInto('learn.org_department')
      .values({
        organisation_id: orgId,
        name: input.name,
        code: input.code ?? null,
        description: input.description ?? null,
      })
      .returning(['id', 'name', 'code'])
      .executeTakeFirstOrThrow();
  }

  async createBatch(
    userId: string,
    input: {
      name: string;
      departmentId?: string | null;
      startDate?: string | null;
      endDate?: string | null;
    },
  ) {
    const orgId = await this.getManagedOrgId(userId);
    if (!orgId) throw new AppError(409, 'CONFLICT', 'Create an organisation profile first.');
    return this.db
      .insertInto('learn.org_batch')
      .values({
        organisation_id: orgId,
        department_id: input.departmentId ?? null,
        name: input.name,
        start_date: input.startDate ?? null,
        end_date: input.endDate ?? null,
      })
      .returning(['id', 'name', 'status'])
      .executeTakeFirstOrThrow();
  }

  async assignCourse(
    userId: string,
    input: { batchId: string; courseId: string; dueDate?: string | null },
  ) {
    const orgId = await this.getManagedOrgId(userId);
    if (!orgId) throw AppError.notAllowed();

    const batch = await this.db
      .selectFrom('learn.org_batch')
      .select('id')
      .where('id', '=', input.batchId)
      .where('organisation_id', '=', orgId)
      .executeTakeFirst();
    if (!batch) throw AppError.notFound();

    return this.db
      .insertInto('learn.org_course_assignment')
      .values({
        organisation_id: orgId,
        batch_id: input.batchId,
        course_id: input.courseId,
        assigned_by: userId,
        due_date: input.dueDate ?? null,
      })
      .onConflict((oc) =>
        oc.columns(['batch_id', 'course_id']).doUpdateSet({ due_date: input.dueDate ?? null }),
      )
      .returning(['id', 'batch_id', 'course_id'])
      .executeTakeFirstOrThrow();
  }
}
