import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import { assertEmployerMember, PIPELINE_ROLES } from '../access/org-access.js';
import { csvIntList } from '../common/validation.js';
import { DnaService } from '../dna/dna.service.js';
import { createNotification } from '../notifications/notifications.service.js';

@Injectable()
export class ReverseHiringService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(DnaService) private readonly dna: DnaService,
  ) {}

  // --- Candidate Controls ---
  async getSettings(userId: string) {
    const [disc, prefs] = await Promise.all([
      this.database
        .selectFrom('career.candidate_discoverability')
        .selectAll()
        .where('user_id', '=', userId)
        .executeTakeFirst(),
      this.database
        .selectFrom('career.candidate_discovery_preference')
        .selectAll()
        .where('user_id', '=', userId)
        .executeTakeFirst(),
    ]);

    return {
      isDiscoverable: disc?.is_discoverable ?? false,
      consentRecordedAt: disc?.consent_recorded_at ?? null,
      consentVersion: disc?.consent_version ?? null,
      allowedFields: disc?.allowed_fields ?? {
        headline: true,
        location: true,
        skills: true,
        experience: false,
        education: false,
        evidence: false,
        certifications: false,
        goals: false,
      },
      preferences: {
        targetRoles: prefs?.target_roles ?? [],
        preferredArrangements: prefs?.preferred_arrangements ?? [],
        preferredLocations: prefs?.preferred_locations ?? [],
        opportunityTypes: prefs?.opportunity_types ?? [],
      },
    };
  }

  async updateSettings(
    userId: string,
    input: {
      isDiscoverable: boolean;
      allowedFields?: Record<string, boolean>;
      targetRoles?: string[];
      preferredArrangements?: string[];
      preferredLocations?: string[];
      opportunityTypes?: string[];
    },
    traceId: string,
  ) {
    await this.database.transaction().execute(async (tx) => {
      const existing = await tx
        .selectFrom('career.candidate_discoverability')
        .select('user_id')
        .where('user_id', '=', userId)
        .executeTakeFirst();

      const discPatch = {
        is_discoverable: input.isDiscoverable,
        consent_recorded_at: input.isDiscoverable ? new Date() : null,
        consent_version: input.isDiscoverable ? 'v1-poc' : null,
        ...(input.allowedFields ? { allowed_fields: input.allowedFields } : {}),
        updated_at: new Date(),
      };
      if (!existing) {
        await tx
          .insertInto('career.candidate_discoverability')
          .values({ user_id: userId, ...discPatch })
          .execute();
      } else {
        await tx
          .updateTable('career.candidate_discoverability')
          .set(discPatch)
          .where('user_id', '=', userId)
          .execute();
      }

      const existingPrefs = await tx
        .selectFrom('career.candidate_discovery_preference')
        .select('user_id')
        .where('user_id', '=', userId)
        .executeTakeFirst();
      const prefPatch = {
        ...(input.targetRoles ? { target_roles: input.targetRoles } : {}),
        ...(input.preferredArrangements
          ? { preferred_arrangements: input.preferredArrangements }
          : {}),
        ...(input.preferredLocations ? { preferred_locations: input.preferredLocations } : {}),
        ...(input.opportunityTypes ? { opportunity_types: input.opportunityTypes } : {}),
        updated_at: new Date(),
      };
      if (!existingPrefs) {
        await tx
          .insertInto('career.candidate_discovery_preference')
          .values({ user_id: userId, ...prefPatch })
          .execute();
      } else {
        await tx
          .updateTable('career.candidate_discovery_preference')
          .set(prefPatch)
          .where('user_id', '=', userId)
          .execute();
      }

      await recordAudit(tx, {
        action: 'DISCOVERABILITY_CHANGED',
        actorId: userId,
        detail: input.isDiscoverable ? 'ENABLED' : 'DISABLED',
        traceId,
      });
    });

    return this.getSettings(userId);
  }

  async listCandidateInvitations(userId: string) {
    const rows = await this.database
      .selectFrom('career.employer_invitation as inv')
      .innerJoin('career.employer as e', 'e.id', 'inv.employer_id')
      .leftJoin('career.job as j', 'j.id', 'inv.job_id')
      .select([
        'inv.id',
        'inv.message',
        'inv.status',
        'inv.candidate_response_note',
        'inv.responded_at',
        'inv.expires_at',
        'inv.created_at',
        'e.id as employer_id',
        'e.name as employer_name',
        'e.verification_status as employer_verification_status',
        'j.id as job_id',
        'j.title as job_title',
      ])
      .where('inv.candidate_id', '=', userId)
      .orderBy('inv.created_at', 'desc')
      .execute();

    return {
      items: rows.map((r) => ({
        id: r.id,
        message: r.message,
        status: r.status,
        responseNote: r.candidate_response_note,
        respondedAt: r.responded_at,
        expiresAt: r.expires_at,
        createdAt: r.created_at,
        employer: {
          id: r.employer_id,
          name: r.employer_name,
          verificationStatus: r.employer_verification_status,
        },
        job: r.job_id ? { id: r.job_id, title: r.job_title } : null,
      })),
    };
  }

  async respondToInvitation(
    candidateId: string,
    invitationId: string,
    decision: 'ACCEPTED' | 'DECLINED',
    note: string | null,
    traceId: string,
  ) {
    const inv = await this.database
      .selectFrom('career.employer_invitation as inv')
      .innerJoin('career.employer as e', 'e.id', 'inv.employer_id')
      .select([
        'inv.id',
        'inv.status',
        'inv.sender_id',
        'inv.employer_id',
        'e.name as employer_name',
      ])
      .where('inv.id', '=', invitationId)
      .where('inv.candidate_id', '=', candidateId)
      .executeTakeFirst();
    if (!inv) throw AppError.notFound();
    if (inv.status !== 'PENDING') {
      throw new AppError(409, 'ALREADY_RESPONDED', 'This invitation has already been handled.');
    }

    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('career.employer_invitation')
        .set({
          status: decision,
          candidate_response_note: note,
          responded_at: new Date(),
          updated_at: new Date(),
        })
        .where('id', '=', invitationId)
        .execute();
      await tx
        .insertInto('career.invitation_status_history')
        .values({
          invitation_id: invitationId,
          previous_status: 'PENDING',
          new_status: decision,
          actor_id: candidateId,
          reason: note,
        })
        .execute();
      if (inv.sender_id) {
        await createNotification(tx, {
          userId: inv.sender_id,
          category: 'INVITATION_RESPONSE',
          title: `Invitation ${decision.toLowerCase()}`,
          body: `A candidate ${decision.toLowerCase()} your invitation from ${inv.employer_name}.`,
          linkPath: '/employer/talent-discovery',
          sourceType: 'INVITATION',
          sourceId: invitationId,
        });
      }
      await recordAudit(tx, {
        action: 'INVITATION_RESPONDED',
        actorId: candidateId,
        detail: decision,
        traceId,
      });
    });

    return { id: invitationId, status: decision };
  }

  // --- Employer Talent Discovery & Invitations ---
  async searchDiscoverableCandidates(
    employerId: string,
    userId: string,
    query: Record<string, unknown>,
  ) {
    await assertEmployerMember(this.database, employerId, userId, PIPELINE_ROLES);
    const skillIds = csvIntList(query.skillIds);
    const minExp = query.minYearsExp ? Number(query.minYearsExp) : null;
    const location = typeof query.location === 'string' ? query.location.trim().toLowerCase() : '';
    const q = typeof query.q === 'string' ? query.q.trim().toLowerCase() : '';

    // STRICT PRIVACY: ONLY users with is_discoverable = true and ACTIVE account.
    let base = this.database
      .selectFrom('career.candidate_discoverability as cd')
      .innerJoin('identity.users as u', 'u.id', 'cd.user_id')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'u.id')
      .leftJoin('career.career_profile as cp', 'cp.user_id', 'u.id')
      .leftJoin('career.candidate_discovery_preference as pref', 'pref.user_id', 'u.id')
      .select([
        'u.id',
        'u.is_demo',
        'p.display_name',
        'p.headline',
        'p.city',
        'p.state',
        'cp.target_role',
        'cp.years_experience',
        'cp.availability_status',
        'cd.allowed_fields',
        'pref.target_roles',
        'pref.preferred_arrangements',
      ])
      .where('cd.is_discoverable', '=', true)
      .where('u.status', '=', 'ACTIVE');

    if (q) {
      base = base.where((eb) =>
        eb.or([
          eb(eb.fn('lower', ['p.display_name']), 'like', `%${q}%`),
          eb(eb.fn('lower', ['p.headline']), 'like', `%${q}%`),
          eb(eb.fn('lower', ['cp.target_role']), 'like', `%${q}%`),
        ]),
      );
    }
    if (location) {
      base = base.where((eb) =>
        eb.or([
          eb(eb.fn('lower', ['p.city']), 'like', `%${location}%`),
          eb(eb.fn('lower', ['p.state']), 'like', `%${location}%`),
        ]),
      );
    }
    if (minExp !== null && Number.isFinite(minExp)) {
      base = base.where('cp.years_experience', '>=', minExp);
    }
    if (skillIds.length > 0) {
      base = base.where(({ exists, selectFrom }) =>
        exists(
          selectFrom('career.candidate_skill as cs')
            .select('cs.id')
            .whereRef('cs.user_id', '=', 'u.id')
            .where('cs.skill_id', 'in', skillIds),
        ),
      );
    }

    const rows = await base.limit(40).execute();
    const userIds = rows.map((r) => r.id);
    const skillsRows =
      userIds.length === 0
        ? []
        : await this.database
            .selectFrom('career.candidate_skill as cs')
            .innerJoin('identity.skill as s', 's.id', 'cs.skill_id')
            .select(['cs.user_id', 's.id', 's.name', 'cs.evidence_status'])
            .where('cs.user_id', 'in', userIds)
            .execute();
    const skillsByUser = new Map<string, { id: number; name: string; evidenceStatus: string }[]>();
    for (const s of skillsRows) {
      const list = skillsByUser.get(s.user_id) ?? [];
      list.push({ id: s.id, name: s.name, evidenceStatus: s.evidence_status });
      skillsByUser.set(s.user_id, list);
    }

    return {
      items: rows.map((r) => {
        const allow = r.allowed_fields ?? {};
        return {
          candidateId: r.id,
          displayName: r.display_name,
          demoAccount: r.is_demo,
          headline: allow.headline !== false ? r.headline : null,
          location: allow.location !== false ? { city: r.city, state: r.state } : null,
          targetRole: allow.goals ? r.target_role : null,
          yearsExperience: allow.experience ? r.years_experience : null,
          availabilityStatus: r.availability_status ?? 'OPEN_TO_OPPORTUNITIES',
          skills: allow.skills !== false ? (skillsByUser.get(r.id) ?? []) : [],
          preferredArrangements: r.preferred_arrangements ?? [],
        };
      }),
    };
  }

  async getDiscoverableCandidateDetail(employerId: string, userId: string, candidateId: string) {
    await assertEmployerMember(this.database, employerId, userId, PIPELINE_ROLES);
    const disc = await this.database
      .selectFrom('career.candidate_discoverability')
      .select(['is_discoverable', 'allowed_fields'])
      .where('user_id', '=', candidateId)
      .executeTakeFirst();
    const acceptedInvite = await this.database
      .selectFrom('career.employer_invitation')
      .select('id')
      .where('employer_id', '=', employerId)
      .where('candidate_id', '=', candidateId)
      .where('status', '=', 'ACCEPTED')
      .executeTakeFirst();

    if (!disc?.is_discoverable && !acceptedInvite) {
      throw AppError.notFound();
    }
    const audience = acceptedInvite ? 'EMPLOYER_INVITED' : 'DISCOVERABLE_EMPLOYERS';
    return this.dna.getVisibleDna(candidateId, audience);
  }

  async listEmployerInvitations(employerId: string, userId: string) {
    await assertEmployerMember(this.database, employerId, userId, PIPELINE_ROLES);
    const rows = await this.database
      .selectFrom('career.employer_invitation as inv')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'inv.candidate_id')
      .leftJoin('career.job as j', 'j.id', 'inv.job_id')
      .select([
        'inv.id',
        'inv.candidate_id',
        'inv.message',
        'inv.status',
        'inv.candidate_response_note',
        'inv.responded_at',
        'inv.created_at',
        'p.display_name as candidate_name',
        'j.id as job_id',
        'j.title as job_title',
      ])
      .where('inv.employer_id', '=', employerId)
      .orderBy('inv.created_at', 'desc')
      .execute();

    return {
      items: rows.map((r) => ({
        id: r.id,
        candidateId: r.candidate_id,
        candidateName: r.candidate_name,
        message: r.message,
        status: r.status,
        responseNote: r.candidate_response_note,
        respondedAt: r.responded_at,
        createdAt: r.created_at,
        job: r.job_id ? { id: r.job_id, title: r.job_title } : null,
      })),
    };
  }

  async sendInvitation(
    employerId: string,
    senderId: string,
    input: { candidateId: string; jobId?: string | null; message: string },
    traceId: string,
  ) {
    await assertEmployerMember(this.database, employerId, senderId, PIPELINE_ROLES);
    const disc = await this.database
      .selectFrom('career.candidate_discoverability')
      .select('is_discoverable')
      .where('user_id', '=', input.candidateId)
      .executeTakeFirst();
    if (!disc?.is_discoverable) {
      throw new AppError(
        403,
        'CANDIDATE_NOT_DISCOVERABLE',
        'This candidate has not enabled employer discovery.',
      );
    }

    const employer = await this.database
      .selectFrom('career.employer')
      .select('name')
      .where('id', '=', employerId)
      .executeTakeFirstOrThrow();

    const row = await this.database.transaction().execute(async (tx) => {
      const inv = await tx
        .insertInto('career.employer_invitation')
        .values({
          employer_id: employerId,
          sender_id: senderId,
          candidate_id: input.candidateId,
          job_id: input.jobId ?? null,
          message: input.message,
          status: 'PENDING',
        })
        .returningAll()
        .executeTakeFirstOrThrow();
      await tx
        .insertInto('career.invitation_status_history')
        .values({
          invitation_id: inv.id,
          previous_status: null,
          new_status: 'PENDING',
          actor_id: senderId,
          reason: 'Invitation sent',
        })
        .execute();
      await createNotification(tx, {
        userId: input.candidateId,
        category: 'EMPLOYER_INVITATION',
        title: `Invitation from ${employer.name}`,
        body: 'An employer invited you to connect about an opportunity.',
        linkPath: '/jobs/saved?tab=invitations',
        sourceType: 'INVITATION',
        sourceId: inv.id,
      });
      await recordAudit(tx, {
        action: 'INVITATION_SENT',
        actorId: senderId,
        detail: employerId.slice(0, 8),
        traceId,
      });
      return inv;
    });
    return { id: row.id, status: row.status, createdAt: row.created_at };
  }
}
