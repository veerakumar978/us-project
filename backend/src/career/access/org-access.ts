import { AppError, type Database } from '../../platform/index.js';

export type EmployerOrgRole = 'OWNER' | 'ADMIN' | 'RECRUITER' | 'HIRING_MANAGER' | 'INTERVIEWER';

export const MANAGE_TEAM_ROLES: readonly EmployerOrgRole[] = ['OWNER', 'ADMIN'];
export const MANAGE_JOB_ROLES: readonly EmployerOrgRole[] = ['OWNER', 'ADMIN', 'RECRUITER'];
export const PIPELINE_ROLES: readonly EmployerOrgRole[] = [
  'OWNER',
  'ADMIN',
  'RECRUITER',
  'HIRING_MANAGER',
];
export const INTERVIEW_ROLES: readonly EmployerOrgRole[] = [
  'OWNER',
  'ADMIN',
  'RECRUITER',
  'HIRING_MANAGER',
  'INTERVIEWER',
];

export interface EmployerMembership {
  id: string;
  employerId: string;
  userId: string;
  orgRole: EmployerOrgRole;
}

/** Verifies the signed-in user is an ACTIVE member of this employer with a permitted org role. */
export async function assertEmployerMember(
  database: Database,
  employerId: string,
  userId: string,
  allowedRoles?: readonly EmployerOrgRole[],
): Promise<EmployerMembership> {
  const row = await database
    .selectFrom('career.employer_member')
    .select(['id', 'employer_id', 'user_id', 'org_role', 'status'])
    .where('employer_id', '=', employerId)
    .where('user_id', '=', userId)
    .where('status', '=', 'ACTIVE')
    .executeTakeFirst();
  if (!row) throw AppError.notAllowed();
  if (allowedRoles && !allowedRoles.includes(row.org_role)) {
    throw AppError.notAllowed();
  }
  return {
    id: row.id,
    employerId: row.employer_id,
    userId: row.user_id,
    orgRole: row.org_role,
  };
}

/** Confirms a job belongs strictly to the specified employer. */
export async function assertEmployerOwnsJob(database: Database, employerId: string, jobId: string) {
  const job = await database
    .selectFrom('career.job')
    .selectAll()
    .where('id', '=', jobId)
    .where('employer_id', '=', employerId)
    .executeTakeFirst();
  if (!job) throw AppError.notFound();
  return job;
}

/** Confirms an application belongs strictly to a job owned by the specified employer. */
export async function assertEmployerOwnsApplication(
  database: Database,
  employerId: string,
  applicationId: string,
) {
  const row = await database
    .selectFrom('career.job_application as a')
    .innerJoin('career.job as j', 'j.id', 'a.job_id')
    .select([
      'a.id',
      'a.reference_code',
      'a.job_id',
      'a.candidate_id',
      'a.status',
      'a.cover_note',
      'a.recruiter_contact_ref',
      'a.profile_snapshot',
      'a.match_evaluation_id',
      'a.submitted_at',
      'a.updated_at',
      'a.withdrawn_at',
      'j.title as job_title',
      'j.employer_id',
    ])
    .where('a.id', '=', applicationId)
    .where('j.employer_id', '=', employerId)
    .executeTakeFirst();
  if (!row) throw AppError.notFound();
  return row;
}
