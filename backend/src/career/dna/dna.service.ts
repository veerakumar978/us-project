import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import type { VisibilityScope } from '../../platform/database/tables.js';

export type AudienceLevel = 'DISCOVERABLE_EMPLOYERS' | 'EMPLOYER_INVITED' | 'SIGNED_IN_USERS';

const AUDIENCE_ALLOWS: Record<AudienceLevel, ReadonlySet<VisibilityScope>> = {
  SIGNED_IN_USERS: new Set(['SIGNED_IN_USERS']),
  DISCOVERABLE_EMPLOYERS: new Set(['SIGNED_IN_USERS', 'DISCOVERABLE_EMPLOYERS']),
  EMPLOYER_INVITED: new Set(['SIGNED_IN_USERS', 'DISCOVERABLE_EMPLOYERS', 'EMPLOYER_INVITED']),
};

export interface CareerProfileUpdate {
  targetRole?: string | null;
  yearsExperience?: number | null;
  careerGoalSummary?: string | null;
  availabilityStatus?: 'ACTIVELY_LOOKING' | 'OPEN_TO_OPPORTUNITIES' | 'NOT_LOOKING';
  preferredArrangement?: 'REMOTE' | 'HYBRID' | 'ONSITE' | 'ANY' | null;
  desiredLocations?: string[];
  portfolioUrl?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  resumeUrl?: string | null;
}

export interface VisibilityUpdate {
  summaryVisibility?: VisibilityScope;
  educationVisibility?: VisibilityScope;
  experienceVisibility?: VisibilityScope;
  skillsVisibility?: VisibilityScope;
  evidenceVisibility?: VisibilityScope;
  certificationsVisibility?: VisibilityScope;
  goalsVisibility?: VisibilityScope;
  locationVisibility?: VisibilityScope;
  resumeVisibility?: VisibilityScope;
}

@Injectable()
export class DnaService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async getFullDna(userId: string) {
    const [
      baseProfile,
      careerProfile,
      visibility,
      education,
      experience,
      skills,
      projects,
      evidence,
      certifications,
      goals,
    ] = await Promise.all([
      this.database
        .selectFrom('identity.user_profile as p')
        .innerJoin('identity.users as u', 'u.id', 'p.user_id')
        .select([
          'u.id',
          'u.is_demo',
          'p.display_name',
          'p.headline',
          'p.summary',
          'p.city',
          'p.state',
        ])
        .where('u.id', '=', userId)
        .executeTakeFirst(),
      this.database
        .selectFrom('career.career_profile')
        .selectAll()
        .where('user_id', '=', userId)
        .executeTakeFirst(),
      this.getVisibility(userId),
      this.database
        .selectFrom('career.education')
        .selectAll()
        .where('user_id', '=', userId)
        .orderBy('start_date', 'desc')
        .execute(),
      this.database
        .selectFrom('career.experience')
        .selectAll()
        .where('user_id', '=', userId)
        .orderBy('start_date', 'desc')
        .execute(),
      this.database
        .selectFrom('career.candidate_skill as cs')
        .innerJoin('identity.skill as s', 's.id', 'cs.skill_id')
        .select([
          'cs.id',
          'cs.skill_id',
          's.name as skill_name',
          'cs.proficiency_level',
          'cs.years_experience',
          'cs.evidence_status',
          'cs.is_primary',
          'cs.updated_at',
        ])
        .where('cs.user_id', '=', userId)
        .orderBy('cs.is_primary', 'desc')
        .orderBy('s.name', 'asc')
        .execute(),
      this.database
        .selectFrom('career.project_evidence')
        .selectAll()
        .where('user_id', '=', userId)
        .orderBy('created_at', 'desc')
        .execute(),
      this.database
        .selectFrom('career.skill_evidence')
        .selectAll()
        .where('user_id', '=', userId)
        .orderBy('created_at', 'desc')
        .execute(),
      this.database
        .selectFrom('career.certification')
        .selectAll()
        .where('user_id', '=', userId)
        .orderBy('created_at', 'desc')
        .execute(),
      this.database
        .selectFrom('career.career_goal')
        .selectAll()
        .where('user_id', '=', userId)
        .orderBy('created_at', 'desc')
        .execute(),
    ]);

    if (!baseProfile) throw AppError.notFound();

    const evidenceBySkill = new Map<string, typeof evidence>();
    for (const item of evidence) {
      const list = evidenceBySkill.get(item.candidate_skill_id) ?? [];
      list.push(item);
      evidenceBySkill.set(item.candidate_skill_id, list);
    }

    const mappedSkills = skills.map((s) => ({
      id: s.id,
      skillId: s.skill_id,
      name: s.skill_name,
      proficiencyLevel: s.proficiency_level,
      yearsExperience: s.years_experience === null ? null : Number(s.years_experience),
      evidenceStatus: s.evidence_status,
      isPrimary: s.is_primary,
      evidence: (evidenceBySkill.get(s.id) ?? []).map(mapEvidence),
    }));

    const checks = [
      Boolean(baseProfile.headline?.trim()),
      Boolean(baseProfile.summary?.trim()),
      Boolean(careerProfile?.target_role?.trim()),
      education.length > 0,
      experience.length > 0,
      mappedSkills.length > 0,
      evidence.length > 0 || projects.length > 0,
      goals.length > 0,
    ];
    const doneCount = checks.filter(Boolean).length;

    return {
      identity: {
        userId: baseProfile.id,
        displayName: baseProfile.display_name,
        headline: baseProfile.headline,
        summary: baseProfile.summary,
        city: baseProfile.city,
        state: baseProfile.state,
        demoAccount: baseProfile.is_demo,
      },
      careerProfile: {
        targetRole: careerProfile?.target_role ?? null,
        yearsExperience: careerProfile?.years_experience ?? null,
        careerGoalSummary: careerProfile?.career_goal_summary ?? null,
        availabilityStatus: careerProfile?.availability_status ?? 'OPEN_TO_OPPORTUNITIES',
        preferredArrangement: careerProfile?.preferred_arrangement ?? null,
        desiredLocations: careerProfile?.desired_locations ?? [],
        portfolioUrl: careerProfile?.portfolio_url ?? null,
        linkedinUrl: careerProfile?.linkedin_url ?? null,
        githubUrl: careerProfile?.github_url ?? null,
        resumeUrl: careerProfile?.resume_url ?? null,
        version: careerProfile?.version ?? 0,
      },
      visibility,
      education: education.map(mapEducation),
      experience: experience.map(mapExperience),
      skills: mappedSkills,
      projects: projects.map(mapProject),
      certifications: certifications.map(mapCertification),
      goals: goals.map(mapGoal),
      completion: {
        done: doneCount,
        total: checks.length,
        percent: Math.round((doneCount / checks.length) * 100),
      },
    };
  }

  /** Projects only the fields permitted by the candidate's visibility rules. */
  async getVisibleDna(userId: string, audience: AudienceLevel) {
    const dna = await this.getFullDna(userId);
    const allowed = AUDIENCE_ALLOWS[audience];
    const v = dna.visibility;
    return {
      userId: dna.identity.userId,
      displayName: dna.identity.displayName,
      headline: dna.identity.headline,
      demoAccount: dna.identity.demoAccount,
      availabilityStatus: dna.careerProfile.availabilityStatus,
      targetRole: allowed.has(v.goalsVisibility) ? dna.careerProfile.targetRole : null,
      location: allowed.has(v.locationVisibility)
        ? { city: dna.identity.city, state: dna.identity.state }
        : null,
      summary: allowed.has(v.summaryVisibility) ? dna.identity.summary : null,
      resumeUrl: allowed.has(v.resumeVisibility) ? dna.careerProfile.resumeUrl : null,
      portfolioUrl: allowed.has(v.evidenceVisibility) ? dna.careerProfile.portfolioUrl : null,
      githubUrl: allowed.has(v.evidenceVisibility) ? dna.careerProfile.githubUrl : null,
      linkedinUrl: allowed.has(v.summaryVisibility) ? dna.careerProfile.linkedinUrl : null,
      education: allowed.has(v.educationVisibility) ? dna.education : null,
      experience: allowed.has(v.experienceVisibility) ? dna.experience : null,
      skills: allowed.has(v.skillsVisibility)
        ? dna.skills.map((s) => ({
            ...s,
            evidence: allowed.has(v.evidenceVisibility) ? s.evidence : [],
          }))
        : null,
      projects: allowed.has(v.evidenceVisibility) ? dna.projects : null,
      certifications: allowed.has(v.certificationsVisibility) ? dna.certifications : null,
      goals: allowed.has(v.goalsVisibility) ? dna.goals : null,
      hiddenSections: {
        summary: !allowed.has(v.summaryVisibility),
        location: !allowed.has(v.locationVisibility),
        education: !allowed.has(v.educationVisibility),
        experience: !allowed.has(v.experienceVisibility),
        skills: !allowed.has(v.skillsVisibility),
        evidence: !allowed.has(v.evidenceVisibility),
        certifications: !allowed.has(v.certificationsVisibility),
        goals: !allowed.has(v.goalsVisibility),
        resume: !allowed.has(v.resumeVisibility),
      },
    };
  }

  async upsertCareerProfile(userId: string, data: CareerProfileUpdate) {
    const existing = await this.database
      .selectFrom('career.career_profile')
      .select('version')
      .where('user_id', '=', userId)
      .executeTakeFirst();
    const values = {
      ...(data.targetRole !== undefined ? { target_role: data.targetRole } : {}),
      ...(data.yearsExperience !== undefined ? { years_experience: data.yearsExperience } : {}),
      ...(data.careerGoalSummary !== undefined
        ? { career_goal_summary: data.careerGoalSummary }
        : {}),
      ...(data.availabilityStatus !== undefined
        ? { availability_status: data.availabilityStatus }
        : {}),
      ...(data.preferredArrangement !== undefined
        ? { preferred_arrangement: data.preferredArrangement }
        : {}),
      ...(data.desiredLocations !== undefined ? { desired_locations: data.desiredLocations } : {}),
      ...(data.portfolioUrl !== undefined ? { portfolio_url: data.portfolioUrl } : {}),
      ...(data.linkedinUrl !== undefined ? { linkedin_url: data.linkedinUrl } : {}),
      ...(data.githubUrl !== undefined ? { github_url: data.githubUrl } : {}),
      ...(data.resumeUrl !== undefined ? { resume_url: data.resumeUrl } : {}),
      updated_at: new Date(),
    };
    if (!existing) {
      await this.database
        .insertInto('career.career_profile')
        .values({ user_id: userId, ...values })
        .execute();
    } else {
      await this.database
        .updateTable('career.career_profile')
        .set((eb) => ({ ...values, version: eb('version', '+', 1) }))
        .where('user_id', '=', userId)
        .execute();
    }
    return this.getFullDna(userId);
  }

  async getVisibility(userId: string) {
    const row = await this.database
      .selectFrom('career.profile_visibility')
      .selectAll()
      .where('user_id', '=', userId)
      .executeTakeFirst();
    return {
      summaryVisibility: row?.summary_visibility ?? 'SIGNED_IN_USERS',
      educationVisibility: row?.education_visibility ?? 'EMPLOYER_INVITED',
      experienceVisibility: row?.experience_visibility ?? 'EMPLOYER_INVITED',
      skillsVisibility: row?.skills_visibility ?? 'DISCOVERABLE_EMPLOYERS',
      evidenceVisibility: row?.evidence_visibility ?? 'EMPLOYER_INVITED',
      certificationsVisibility: row?.certifications_visibility ?? 'DISCOVERABLE_EMPLOYERS',
      goalsVisibility: row?.goals_visibility ?? 'PRIVATE',
      locationVisibility: row?.location_visibility ?? 'DISCOVERABLE_EMPLOYERS',
      resumeVisibility: row?.resume_visibility ?? 'EMPLOYER_INVITED',
    };
  }

  async upsertVisibility(userId: string, input: VisibilityUpdate) {
    const patch = {
      ...(input.summaryVisibility ? { summary_visibility: input.summaryVisibility } : {}),
      ...(input.educationVisibility ? { education_visibility: input.educationVisibility } : {}),
      ...(input.experienceVisibility ? { experience_visibility: input.experienceVisibility } : {}),
      ...(input.skillsVisibility ? { skills_visibility: input.skillsVisibility } : {}),
      ...(input.evidenceVisibility ? { evidence_visibility: input.evidenceVisibility } : {}),
      ...(input.certificationsVisibility
        ? { certifications_visibility: input.certificationsVisibility }
        : {}),
      ...(input.goalsVisibility ? { goals_visibility: input.goalsVisibility } : {}),
      ...(input.locationVisibility ? { location_visibility: input.locationVisibility } : {}),
      ...(input.resumeVisibility ? { resume_visibility: input.resumeVisibility } : {}),
      updated_at: new Date(),
    };
    const existing = await this.database
      .selectFrom('career.profile_visibility')
      .select('user_id')
      .where('user_id', '=', userId)
      .executeTakeFirst();
    if (!existing) {
      await this.database
        .insertInto('career.profile_visibility')
        .values({ user_id: userId, ...patch })
        .execute();
    } else {
      await this.database
        .updateTable('career.profile_visibility')
        .set(patch)
        .where('user_id', '=', userId)
        .execute();
    }
    return this.getVisibility(userId);
  }

  // --- Education ---
  async addEducation(
    userId: string,
    input: {
      institution: string;
      degree: string;
      fieldOfStudy?: string | null;
      startDate: string;
      endDate?: string | null;
      isCurrent?: boolean;
      description?: string | null;
    },
  ) {
    const row = await this.database
      .insertInto('career.education')
      .values({
        user_id: userId,
        institution: input.institution,
        degree: input.degree,
        field_of_study: input.fieldOfStudy ?? null,
        start_date: input.startDate,
        end_date: input.isCurrent ? null : (input.endDate ?? null),
        is_current: Boolean(input.isCurrent),
        description: input.description ?? null,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return mapEducation(row);
  }

  async updateEducation(
    userId: string,
    id: string,
    input: Partial<{
      institution: string;
      degree: string;
      fieldOfStudy: string | null;
      startDate: string;
      endDate: string | null;
      isCurrent: boolean;
      description: string | null;
    }>,
  ) {
    const updated = await this.database
      .updateTable('career.education')
      .set({
        ...(input.institution !== undefined ? { institution: input.institution } : {}),
        ...(input.degree !== undefined ? { degree: input.degree } : {}),
        ...(input.fieldOfStudy !== undefined ? { field_of_study: input.fieldOfStudy } : {}),
        ...(input.startDate !== undefined ? { start_date: input.startDate } : {}),
        ...(input.endDate !== undefined ? { end_date: input.endDate } : {}),
        ...(input.isCurrent !== undefined ? { is_current: input.isCurrent } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        updated_at: new Date(),
      })
      .where('id', '=', id)
      .where('user_id', '=', userId)
      .returningAll()
      .executeTakeFirst();
    if (!updated) throw AppError.notFound();
    return mapEducation(updated);
  }

  async deleteEducation(userId: string, id: string) {
    const deleted = await this.database
      .deleteFrom('career.education')
      .where('id', '=', id)
      .where('user_id', '=', userId)
      .returning('id')
      .executeTakeFirst();
    if (!deleted) throw AppError.notFound();
    return { deleted: true };
  }

  // --- Experience ---
  async addExperience(
    userId: string,
    input: {
      company: string;
      roleTitle: string;
      employmentType?:
        | 'FULL_TIME'
        | 'PART_TIME'
        | 'INTERNSHIP'
        | 'APPRENTICESHIP'
        | 'CONTRACT'
        | 'FREELANCE'
        | null;
      location?: string | null;
      startDate: string;
      endDate?: string | null;
      isCurrent?: boolean;
      description?: string | null;
    },
  ) {
    const row = await this.database
      .insertInto('career.experience')
      .values({
        user_id: userId,
        company: input.company,
        role_title: input.roleTitle,
        employment_type: input.employmentType ?? null,
        location: input.location ?? null,
        start_date: input.startDate,
        end_date: input.isCurrent ? null : (input.endDate ?? null),
        is_current: Boolean(input.isCurrent),
        description: input.description ?? null,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return mapExperience(row);
  }

  async updateExperience(
    userId: string,
    id: string,
    input: Partial<{
      company: string;
      roleTitle: string;
      employmentType:
        | 'FULL_TIME'
        | 'PART_TIME'
        | 'INTERNSHIP'
        | 'APPRENTICESHIP'
        | 'CONTRACT'
        | 'FREELANCE'
        | null;
      location: string | null;
      startDate: string;
      endDate: string | null;
      isCurrent: boolean;
      description: string | null;
    }>,
  ) {
    const updated = await this.database
      .updateTable('career.experience')
      .set({
        ...(input.company !== undefined ? { company: input.company } : {}),
        ...(input.roleTitle !== undefined ? { role_title: input.roleTitle } : {}),
        ...(input.employmentType !== undefined ? { employment_type: input.employmentType } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.startDate !== undefined ? { start_date: input.startDate } : {}),
        ...(input.endDate !== undefined ? { end_date: input.endDate } : {}),
        ...(input.isCurrent !== undefined ? { is_current: input.isCurrent } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        updated_at: new Date(),
      })
      .where('id', '=', id)
      .where('user_id', '=', userId)
      .returningAll()
      .executeTakeFirst();
    if (!updated) throw AppError.notFound();
    return mapExperience(updated);
  }

  async deleteExperience(userId: string, id: string) {
    const deleted = await this.database
      .deleteFrom('career.experience')
      .where('id', '=', id)
      .where('user_id', '=', userId)
      .returning('id')
      .executeTakeFirst();
    if (!deleted) throw AppError.notFound();
    return { deleted: true };
  }

  // --- Certifications ---
  async addCertification(
    userId: string,
    input: {
      name: string;
      issuer: string;
      issueDate?: string | null;
      expiryDate?: string | null;
      credentialId?: string | null;
      credentialUrl?: string | null;
    },
  ) {
    const row = await this.database
      .insertInto('career.certification')
      .values({
        user_id: userId,
        name: input.name,
        issuer: input.issuer,
        issue_date: input.issueDate ?? null,
        expiry_date: input.expiryDate ?? null,
        credential_id: input.credentialId ?? null,
        credential_url: input.credentialUrl ?? null,
        // Never auto-verified just because a URL is provided.
        verification_status: input.credentialUrl ? 'EVIDENCE_LINKED' : 'SELF_REPORTED',
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return mapCertification(row);
  }

  async deleteCertification(userId: string, id: string) {
    const deleted = await this.database
      .deleteFrom('career.certification')
      .where('id', '=', id)
      .where('user_id', '=', userId)
      .returning('id')
      .executeTakeFirst();
    if (!deleted) throw AppError.notFound();
    return { deleted: true };
  }

  // --- Goals ---
  async addGoal(
    userId: string,
    input: {
      title: string;
      targetRoleTitle: string;
      horizonMonths?: number | null;
      priority?: 'PRIMARY' | 'SECONDARY' | 'EXPLORATORY';
      notes?: string | null;
    },
  ) {
    const row = await this.database
      .insertInto('career.career_goal')
      .values({
        user_id: userId,
        title: input.title,
        target_role_title: input.targetRoleTitle,
        horizon_months: input.horizonMonths ?? null,
        priority: input.priority ?? 'PRIMARY',
        notes: input.notes ?? null,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return mapGoal(row);
  }

  async updateGoal(
    userId: string,
    id: string,
    input: Partial<{
      title: string;
      targetRoleTitle: string;
      horizonMonths: number | null;
      priority: 'PRIMARY' | 'SECONDARY' | 'EXPLORATORY';
      status: 'ACTIVE' | 'PAUSED' | 'ACHIEVED' | 'ARCHIVED';
      notes: string | null;
    }>,
  ) {
    const updated = await this.database
      .updateTable('career.career_goal')
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.targetRoleTitle !== undefined
          ? { target_role_title: input.targetRoleTitle }
          : {}),
        ...(input.horizonMonths !== undefined ? { horizon_months: input.horizonMonths } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
        updated_at: new Date(),
      })
      .where('id', '=', id)
      .where('user_id', '=', userId)
      .returningAll()
      .executeTakeFirst();
    if (!updated) throw AppError.notFound();
    return mapGoal(updated);
  }

  async deleteGoal(userId: string, id: string) {
    const deleted = await this.database
      .deleteFrom('career.career_goal')
      .where('id', '=', id)
      .where('user_id', '=', userId)
      .returning('id')
      .executeTakeFirst();
    if (!deleted) throw AppError.notFound();
    return { deleted: true };
  }

  // --- Skills & Evidence ---
  async addSkill(
    userId: string,
    input: {
      skillId: number;
      proficiencyLevel?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
      yearsExperience?: number | null;
      isPrimary?: boolean;
    },
  ) {
    const skillExists = await this.database
      .selectFrom('identity.skill')
      .select(['id', 'name'])
      .where('id', '=', input.skillId)
      .executeTakeFirst();
    if (!skillExists) {
      throw AppError.invalid([{ field: 'skillId', message: 'Choose a skill from the list.' }]);
    }
    const existing = await this.database
      .selectFrom('career.candidate_skill')
      .select('id')
      .where('user_id', '=', userId)
      .where('skill_id', '=', input.skillId)
      .executeTakeFirst();
    if (existing) {
      throw new AppError(409, 'SKILL_EXISTS', 'This skill is already in your Career DNA.');
    }
    const row = await this.database.transaction().execute(async (tx) => {
      const inserted = await tx
        .insertInto('career.candidate_skill')
        .values({
          user_id: userId,
          skill_id: input.skillId,
          proficiency_level: input.proficiencyLevel ?? 'INTERMEDIATE',
          years_experience: input.yearsExperience ?? null,
          evidence_status: 'SELF_REPORTED',
          is_primary: Boolean(input.isPrimary),
        })
        .returningAll()
        .executeTakeFirstOrThrow();
      // Keep shared identity.user_skill in sync.
      await tx
        .insertInto('identity.user_skill')
        .values({ user_id: userId, skill_id: input.skillId })
        .onConflict((oc) => oc.columns(['user_id', 'skill_id']).doNothing())
        .execute();
      return inserted;
    });
    return {
      id: row.id,
      skillId: row.skill_id,
      name: skillExists.name,
      proficiencyLevel: row.proficiency_level,
      yearsExperience: row.years_experience === null ? null : Number(row.years_experience),
      evidenceStatus: row.evidence_status,
      isPrimary: row.is_primary,
      evidence: [],
    };
  }

  async deleteSkill(userId: string, candidateSkillId: string) {
    const deleted = await this.database
      .deleteFrom('career.candidate_skill')
      .where('id', '=', candidateSkillId)
      .where('user_id', '=', userId)
      .returning('id')
      .executeTakeFirst();
    if (!deleted) throw AppError.notFound();
    return { deleted: true };
  }

  async addProject(
    userId: string,
    input: {
      title: string;
      summary: string;
      contribution?: string | null;
      repoUrl?: string | null;
      liveUrl?: string | null;
      portfolioUrl?: string | null;
      completedAt?: string | null;
    },
  ) {
    const row = await this.database
      .insertInto('career.project_evidence')
      .values({
        user_id: userId,
        title: input.title,
        summary: input.summary,
        contribution: input.contribution ?? null,
        repo_url: input.repoUrl ?? null,
        live_url: input.liveUrl ?? null,
        portfolio_url: input.portfolioUrl ?? null,
        completed_at: input.completedAt ?? null,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return mapProject(row);
  }

  async updateProject(
    userId: string,
    id: string,
    input: Partial<{
      title: string;
      summary: string;
      contribution: string | null;
      repoUrl: string | null;
      liveUrl: string | null;
      portfolioUrl: string | null;
      completedAt: string | null;
    }>,
  ) {
    const updated = await this.database
      .updateTable('career.project_evidence')
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.summary !== undefined ? { summary: input.summary } : {}),
        ...(input.contribution !== undefined ? { contribution: input.contribution } : {}),
        ...(input.repoUrl !== undefined ? { repo_url: input.repoUrl } : {}),
        ...(input.liveUrl !== undefined ? { live_url: input.liveUrl } : {}),
        ...(input.portfolioUrl !== undefined ? { portfolio_url: input.portfolioUrl } : {}),
        ...(input.completedAt !== undefined ? { completed_at: input.completedAt } : {}),
        updated_at: new Date(),
      })
      .where('id', '=', id)
      .where('user_id', '=', userId)
      .returningAll()
      .executeTakeFirst();
    if (!updated) throw AppError.notFound();
    return mapProject(updated);
  }

  async deleteProject(userId: string, id: string) {
    const deleted = await this.database
      .deleteFrom('career.project_evidence')
      .where('id', '=', id)
      .where('user_id', '=', userId)
      .returning('id')
      .executeTakeFirst();
    if (!deleted) throw AppError.notFound();
    return { deleted: true };
  }

  async addSkillEvidence(
    userId: string,
    candidateSkillId: string,
    input: {
      projectEvidenceId?: string | null;
      evidenceType?:
        | 'PROJECT'
        | 'PORTFOLIO'
        | 'GITHUB_REPO'
        | 'LIVE_DEMO'
        | 'CERTIFICATION'
        | 'WORK_SAMPLE'
        | 'SKILL_PROOF_LINK';
      title: string;
      evidenceUrl?: string | null;
      contributionNote?: string | null;
    },
  ) {
    const skill = await this.database
      .selectFrom('career.candidate_skill')
      .select(['id', 'evidence_status'])
      .where('id', '=', candidateSkillId)
      .where('user_id', '=', userId)
      .executeTakeFirst();
    if (!skill) throw AppError.notFound();

    if (input.projectEvidenceId) {
      const project = await this.database
        .selectFrom('career.project_evidence')
        .select('id')
        .where('id', '=', input.projectEvidenceId)
        .where('user_id', '=', userId)
        .executeTakeFirst();
      if (!project) throw AppError.notFound();
    }

    const row = await this.database.transaction().execute(async (tx) => {
      const inserted = await tx
        .insertInto('career.skill_evidence')
        .values({
          user_id: userId,
          candidate_skill_id: candidateSkillId,
          project_evidence_id: input.projectEvidenceId ?? null,
          evidence_type: input.evidenceType ?? 'PROJECT',
          title: input.title,
          evidence_url: input.evidenceUrl ?? null,
          contribution_note: input.contributionNote ?? null,
          // Never auto-verify when adding a link.
          review_status: 'EVIDENCE_LINKED',
        })
        .returningAll()
        .executeTakeFirstOrThrow();
      if (skill.evidence_status === 'SELF_REPORTED') {
        await tx
          .updateTable('career.candidate_skill')
          .set({ evidence_status: 'EVIDENCE_LINKED', updated_at: new Date() })
          .where('id', '=', candidateSkillId)
          .execute();
      }
      return inserted;
    });
    return mapEvidence(row);
  }

  async deleteSkillEvidence(userId: string, evidenceId: string) {
    const existing = await this.database
      .selectFrom('career.skill_evidence')
      .select(['id', 'candidate_skill_id'])
      .where('id', '=', evidenceId)
      .where('user_id', '=', userId)
      .executeTakeFirst();
    if (!existing) throw AppError.notFound();

    await this.database.transaction().execute(async (tx) => {
      await tx.deleteFrom('career.skill_evidence').where('id', '=', evidenceId).execute();
      await recomputeSkillEvidenceStatus(tx, existing.candidate_skill_id);
    });
    return { deleted: true };
  }

  async submitEvidenceForReview(userId: string, evidenceId: string, traceId: string) {
    const existing = await this.database
      .selectFrom('career.skill_evidence')
      .select(['id', 'candidate_skill_id', 'review_status'])
      .where('id', '=', evidenceId)
      .where('user_id', '=', userId)
      .executeTakeFirst();
    if (!existing) throw AppError.notFound();
    if (existing.review_status === 'VERIFIED') {
      throw new AppError(409, 'ALREADY_VERIFIED', 'This evidence is already verified.');
    }
    const updated = await this.database.transaction().execute(async (tx) => {
      const row = await tx
        .updateTable('career.skill_evidence')
        .set({ review_status: 'SUBMITTED_FOR_REVIEW', updated_at: new Date() })
        .where('id', '=', evidenceId)
        .returningAll()
        .executeTakeFirstOrThrow();
      await recomputeSkillEvidenceStatus(tx, existing.candidate_skill_id);
      await recordAudit(tx, {
        action: 'EVIDENCE_REVIEW_SUBMITTED',
        actorId: userId,
        detail: evidenceId.slice(0, 8),
        traceId,
      });
      return row;
    });
    return mapEvidence(updated);
  }
}

export async function recomputeSkillEvidenceStatus(tx: Database, candidateSkillId: string) {
  const evidences = await tx
    .selectFrom('career.skill_evidence')
    .select('review_status')
    .where('candidate_skill_id', '=', candidateSkillId)
    .execute();
  const statuses = new Set(evidences.map((e) => e.review_status));
  let next: 'SELF_REPORTED' | 'EVIDENCE_LINKED' | 'SUBMITTED_FOR_REVIEW' | 'REVIEWED' | 'VERIFIED' =
    'SELF_REPORTED';
  if (statuses.has('VERIFIED')) next = 'VERIFIED';
  else if (statuses.has('REVIEWED')) next = 'REVIEWED';
  else if (statuses.has('SUBMITTED_FOR_REVIEW')) next = 'SUBMITTED_FOR_REVIEW';
  else if (statuses.has('EVIDENCE_LINKED')) next = 'EVIDENCE_LINKED';
  await tx
    .updateTable('career.candidate_skill')
    .set({ evidence_status: next, updated_at: new Date() })
    .where('id', '=', candidateSkillId)
    .execute();
}

const dateStr = (v: Date | string | null) =>
  v === null ? null : v instanceof Date ? v.toISOString().slice(0, 10) : v;

function mapEducation(r: {
  id: string;
  institution: string;
  degree: string;
  field_of_study: string | null;
  start_date: Date | string;
  end_date: Date | string | null;
  is_current: boolean;
  description: string | null;
}) {
  return {
    id: r.id,
    institution: r.institution,
    degree: r.degree,
    fieldOfStudy: r.field_of_study,
    startDate: dateStr(r.start_date),
    endDate: dateStr(r.end_date),
    isCurrent: r.is_current,
    description: r.description,
  };
}

function mapExperience(r: {
  id: string;
  company: string;
  role_title: string;
  employment_type: string | null;
  location: string | null;
  start_date: Date | string;
  end_date: Date | string | null;
  is_current: boolean;
  description: string | null;
  source_module: string;
}) {
  return {
    id: r.id,
    company: r.company,
    roleTitle: r.role_title,
    employmentType: r.employment_type,
    location: r.location,
    startDate: dateStr(r.start_date),
    endDate: dateStr(r.end_date),
    isCurrent: r.is_current,
    description: r.description,
    sourceModule: r.source_module,
  };
}

function mapProject(r: {
  id: string;
  title: string;
  summary: string;
  contribution: string | null;
  repo_url: string | null;
  live_url: string | null;
  portfolio_url: string | null;
  source_module: string;
  completed_at: Date | string | null;
}) {
  return {
    id: r.id,
    title: r.title,
    summary: r.summary,
    contribution: r.contribution,
    repoUrl: r.repo_url,
    liveUrl: r.live_url,
    portfolioUrl: r.portfolio_url,
    sourceModule: r.source_module,
    completedAt: dateStr(r.completed_at),
  };
}

function mapEvidence(r: {
  id: string;
  candidate_skill_id: string;
  project_evidence_id: string | null;
  evidence_type: string;
  title: string;
  evidence_url: string | null;
  contribution_note: string | null;
  review_status: string;
  reviewed_at: Date | null;
  review_notes: string | null;
}) {
  return {
    id: r.id,
    candidateSkillId: r.candidate_skill_id,
    projectEvidenceId: r.project_evidence_id,
    evidenceType: r.evidence_type,
    title: r.title,
    evidenceUrl: r.evidence_url,
    contributionNote: r.contribution_note,
    reviewStatus: r.review_status,
    reviewedAt: r.reviewed_at,
    reviewNotes: r.review_notes,
  };
}

function mapCertification(r: {
  id: string;
  name: string;
  issuer: string;
  issue_date: Date | string | null;
  expiry_date: Date | string | null;
  credential_id: string | null;
  credential_url: string | null;
  verification_status: string;
}) {
  return {
    id: r.id,
    name: r.name,
    issuer: r.issuer,
    issueDate: dateStr(r.issue_date),
    expiryDate: dateStr(r.expiry_date),
    credentialId: r.credential_id,
    credentialUrl: r.credential_url,
    verificationStatus: r.verification_status,
  };
}

function mapGoal(r: {
  id: string;
  title: string;
  target_role_title: string;
  horizon_months: number | null;
  priority: string;
  status: string;
  notes: string | null;
}) {
  return {
    id: r.id,
    title: r.title,
    targetRoleTitle: r.target_role_title,
    horizonMonths: r.horizon_months,
    priority: r.priority,
    status: r.status,
    notes: r.notes,
  };
}
