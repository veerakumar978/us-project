import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database } from '../../platform/index.js';

export type SupportLevel =
  'SUPPORTED' | 'PARTIALLY_SUPPORTED' | 'SELF_REPORTED' | 'NO_EVIDENCE' | 'MISSING';

export interface MatchEvidenceRef {
  skillEvidenceId: string | null;
  projectEvidenceId: string | null;
  title: string;
  evidenceUrl: string | null;
  status: string;
}

export interface RequirementEvaluation {
  skillId: number | null;
  jobRequirementId: string | null;
  label: string;
  requirementType: 'REQUIRED' | 'PREFERRED';
  supportLevel: SupportLevel;
  explanation: string;
  evidenceRefs: MatchEvidenceRef[];
}

export interface MatchEvaluationResult {
  evaluationId: string;
  jobId: string;
  jobTitle: string;
  ruleVersion: string;
  disclaimer: string;
  evaluatedAt: Date;
  summary: {
    supported: number;
    partiallySupported: number;
    selfReported: number;
    noEvidence: number;
    missing: number;
    total: number;
  };
  requirements: RequirementEvaluation[];
}

const RULE_VERSION = 'v1-rules-explainable';

/**
 * Modular, explainable rules-based Proof-to-Job matching engine.
 * Never invents skills, never claims URLs prove ownership, and never emits an opaque hiring score.
 */
@Injectable()
export class MatchingService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async evaluateAndPersist(jobId: string, candidateId: string): Promise<MatchEvaluationResult> {
    const job = await this.database
      .selectFrom('career.job')
      .select(['id', 'title', 'status'])
      .where('id', '=', jobId)
      .executeTakeFirst();
    if (!job) throw AppError.notFound();

    const [jobSkills, jobRequirements, candSkills, identitySkills, evidences] = await Promise.all([
      this.database
        .selectFrom('career.job_skill as js')
        .innerJoin('identity.skill as s', 's.id', 'js.skill_id')
        .select(['js.skill_id', 's.name as skill_name', 'js.requirement_type'])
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
        .selectFrom('career.candidate_skill')
        .select(['id', 'skill_id', 'proficiency_level', 'evidence_status'])
        .where('user_id', '=', candidateId)
        .execute(),
      this.database
        .selectFrom('identity.user_skill')
        .select('skill_id')
        .where('user_id', '=', candidateId)
        .execute(),
      this.database
        .selectFrom('career.skill_evidence')
        .select([
          'id',
          'candidate_skill_id',
          'project_evidence_id',
          'title',
          'evidence_url',
          'review_status',
        ])
        .where('user_id', '=', candidateId)
        .execute(),
    ]);

    const candSkillBySkillId = new Map(candSkills.map((s) => [s.skill_id, s]));
    const identitySkillIds = new Set(identitySkills.map((s) => s.skill_id));
    const evidenceByCandSkill = new Map<string, typeof evidences>();
    for (const ev of evidences) {
      const list = evidenceByCandSkill.get(ev.candidate_skill_id) ?? [];
      list.push(ev);
      evidenceByCandSkill.set(ev.candidate_skill_id, list);
    }

    const evaluations: RequirementEvaluation[] = [];

    for (const js of jobSkills) {
      const cs = candSkillBySkillId.get(js.skill_id);
      if (!cs) {
        if (identitySkillIds.has(js.skill_id)) {
          evaluations.push({
            skillId: js.skill_id,
            jobRequirementId: null,
            label: js.skill_name,
            requirementType: js.requirement_type,
            supportLevel: 'NO_EVIDENCE',
            explanation:
              'Listed on your shared profile, but not yet added to Career DNA with supporting project evidence.',
            evidenceRefs: [],
          });
        } else {
          evaluations.push({
            skillId: js.skill_id,
            jobRequirementId: null,
            label: js.skill_name,
            requirementType: js.requirement_type,
            supportLevel: 'MISSING',
            explanation: 'Not yet listed in your Career DNA or shared profile.',
            evidenceRefs: [],
          });
        }
        continue;
      }

      const evs = evidenceByCandSkill.get(cs.id) ?? [];
      const activeEvs = evs.filter((e) => e.review_status !== 'REJECTED');
      const hasVerifiedOrReviewed = activeEvs.some(
        (e) => e.review_status === 'VERIFIED' || e.review_status === 'REVIEWED',
      );
      const hasTwoOrMoreLinks = activeEvs.length >= 2;

      let supportLevel: SupportLevel;
      let explanation: string;

      if (activeEvs.length === 0) {
        supportLevel = 'SELF_REPORTED';
        explanation = `Self-reported in Career DNA (${cs.proficiency_level}), with no supporting project evidence linked yet.`;
      } else if (hasVerifiedOrReviewed || hasTwoOrMoreLinks) {
        supportLevel = 'SUPPORTED';
        explanation = hasVerifiedOrReviewed
          ? `Supported by ${activeEvs.length} evidence item(s), including reviewed/verified proof.`
          : `Supported by ${activeEvs.length} linked evidence items (note: external links do not automatically prove ownership).`;
      } else {
        supportLevel = 'PARTIALLY_SUPPORTED';
        explanation = `Supported by 1 linked evidence item (${activeEvs[0]?.review_status ?? 'EVIDENCE_LINKED'}). Adding another work sample or submitting for review strengthens this proof.`;
      }

      evaluations.push({
        skillId: js.skill_id,
        jobRequirementId: null,
        label: js.skill_name,
        requirementType: js.requirement_type,
        supportLevel,
        explanation,
        evidenceRefs: activeEvs.map((e) => ({
          skillEvidenceId: e.id,
          projectEvidenceId: e.project_evidence_id,
          title: e.title,
          evidenceUrl: e.evidence_url,
          status: e.review_status,
        })),
      });
    }

    for (const req of jobRequirements) {
      if (req.skill_id && jobSkills.some((js) => js.skill_id === req.skill_id)) continue;
      evaluations.push({
        skillId: req.skill_id,
        jobRequirementId: req.id,
        label: req.label,
        requirementType: req.requirement_type,
        supportLevel: 'NO_EVIDENCE',
        explanation:
          'Non-skill requirement for human review during screening; confirm details in your application note.',
        evidenceRefs: [],
      });
    }

    const summary = {
      supported: evaluations.filter((e) => e.supportLevel === 'SUPPORTED').length,
      partiallySupported: evaluations.filter((e) => e.supportLevel === 'PARTIALLY_SUPPORTED')
        .length,
      selfReported: evaluations.filter((e) => e.supportLevel === 'SELF_REPORTED').length,
      noEvidence: evaluations.filter((e) => e.supportLevel === 'NO_EVIDENCE').length,
      missing: evaluations.filter((e) => e.supportLevel === 'MISSING').length,
      total: evaluations.length,
    };

    const persisted = await this.database.transaction().execute(async (tx) => {
      const evalRow = await tx
        .insertInto('career.match_evaluation')
        .values({
          job_id: jobId,
          candidate_id: candidateId,
          rule_version: RULE_VERSION,
          summary_counts: summary,
        })
        .returning(['id', 'evaluated_at'])
        .executeTakeFirstOrThrow();

      for (const item of evaluations) {
        const resRow = await tx
          .insertInto('career.match_requirement_result')
          .values({
            evaluation_id: evalRow.id,
            skill_id: item.skillId,
            job_requirement_id: item.jobRequirementId,
            requirement_label: item.label,
            requirement_type: item.requirementType,
            support_level: item.supportLevel,
            explanation: item.explanation,
          })
          .returning('id')
          .executeTakeFirstOrThrow();

        if (item.evidenceRefs.length > 0) {
          await tx
            .insertInto('career.match_evidence_reference')
            .values(
              item.evidenceRefs.map((ref) => ({
                match_requirement_result_id: resRow.id,
                skill_evidence_id: ref.skillEvidenceId,
                project_evidence_id: ref.projectEvidenceId,
                title_snapshot: ref.title,
                evidence_url_snapshot: ref.evidenceUrl,
                status_at_eval: ref.status,
              })),
            )
            .execute();
        }
      }
      return evalRow;
    });

    return {
      evaluationId: persisted.id,
      jobId: job.id,
      jobTitle: job.title,
      ruleVersion: RULE_VERSION,
      disclaimer:
        'Explainable rules-based comparison only. External URLs do not automatically prove ownership, and this breakdown is never an automated hiring decision.',
      evaluatedAt: persisted.evaluated_at,
      summary,
      requirements: evaluations,
    };
  }

  async getEvaluationById(evaluationId: string) {
    const evalRow = await this.database
      .selectFrom('career.match_evaluation as me')
      .innerJoin('career.job as j', 'j.id', 'me.job_id')
      .select([
        'me.id',
        'me.job_id',
        'j.title as job_title',
        'me.rule_version',
        'me.summary_counts',
        'me.evaluated_at',
      ])
      .where('me.id', '=', evaluationId)
      .executeTakeFirst();
    if (!evalRow) return null;

    const reqRows = await this.database
      .selectFrom('career.match_requirement_result')
      .selectAll()
      .where('evaluation_id', '=', evaluationId)
      .execute();

    const refRows =
      reqRows.length === 0
        ? []
        : await this.database
            .selectFrom('career.match_evidence_reference')
            .selectAll()
            .where(
              'match_requirement_result_id',
              'in',
              reqRows.map((r) => r.id),
            )
            .execute();

    const refsByReq = new Map<string, MatchEvidenceRef[]>();
    for (const ref of refRows) {
      const list = refsByReq.get(ref.match_requirement_result_id) ?? [];
      list.push({
        skillEvidenceId: ref.skill_evidence_id,
        projectEvidenceId: ref.project_evidence_id,
        title: ref.title_snapshot,
        evidenceUrl: ref.evidence_url_snapshot,
        status: ref.status_at_eval,
      });
      refsByReq.set(ref.match_requirement_result_id, list);
    }

    return {
      evaluationId: evalRow.id,
      jobId: evalRow.job_id,
      jobTitle: evalRow.job_title,
      ruleVersion: evalRow.rule_version,
      disclaimer:
        'Explainable rules-based comparison only. External URLs do not automatically prove ownership, and this breakdown is never an automated hiring decision.',
      evaluatedAt: evalRow.evaluated_at,
      summary: evalRow.summary_counts,
      requirements: reqRows.map((r) => ({
        skillId: r.skill_id,
        jobRequirementId: r.job_requirement_id,
        label: r.requirement_label,
        requirementType: r.requirement_type,
        supportLevel: r.support_level,
        explanation: r.explanation,
        evidenceRefs: refsByReq.get(r.id) ?? [],
      })),
    };
  }
}
