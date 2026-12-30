import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import { CertifyService } from '../certify/certify.service.js';

const OBJECTIVE_TYPES = new Set(['MCQ', 'MULTI_SELECT', 'TRUE_FALSE']);

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Deterministic assessment engine — strictly zero AI grading.
 * Objective items (MCQ, MULTI_SELECT, TRUE_FALSE) evaluate against exact DB keys.
 * Subjective items enter a human instructor/admin manual review queue.
 */
@Injectable()
export class AssessService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CertifyService) private readonly certify: CertifyService,
  ) {}

  async listAssessments(userId: string) {
    const [items, attempts, qCounts] = await Promise.all([
      this.db
        .selectFrom('learn.assessment as a')
        .leftJoin('learn.course as c', 'c.id', 'a.course_id')
        .select([
          'a.id',
          'a.title',
          'a.description',
          'a.assessment_type',
          'a.difficulty',
          'a.duration_minutes',
          'a.passing_score_percent',
          'a.negative_marking_percent',
          'a.attempt_limit',
          'a.is_demo',
          'c.title as course_title',
        ])
        .where('a.status', '=', 'PUBLISHED')
        .orderBy('a.created_at', 'desc')
        .execute(),
      this.db
        .selectFrom('learn.assessment_attempt as att')
        .leftJoin('learn.assessment_result as res', 'res.attempt_id', 'att.id')
        .select([
          'att.assessment_id',
          'att.id',
          'att.status',
          'res.percentage',
          'res.passed',
          'res.published',
        ])
        .where('att.user_id', '=', userId)
        .orderBy('att.attempt_number', 'desc')
        .execute(),
      this.db
        .selectFrom('learn.question')
        .select(['assessment_id'])
        .where('assessment_id', 'is not', null)
        .execute(),
    ]);

    const qCountMap = new Map<string, number>();
    for (const q of qCounts) {
      if (q.assessment_id)
        qCountMap.set(q.assessment_id, (qCountMap.get(q.assessment_id) ?? 0) + 1);
    }

    const attemptsByAssess = new Map<string, typeof attempts>();
    for (const a of attempts) {
      const list = attemptsByAssess.get(a.assessment_id) ?? [];
      list.push(a);
      attemptsByAssess.set(a.assessment_id, list);
    }

    return {
      items: items.map((a) => {
        const my = attemptsByAssess.get(a.id) ?? [];
        const latest = my[0];
        return {
          id: a.id,
          title: a.title,
          description: a.description,
          assessmentType: a.assessment_type,
          difficulty: a.difficulty,
          durationMinutes: a.duration_minutes,
          passingScorePercent: a.passing_score_percent,
          negativeMarkingPercent: Number(a.negative_marking_percent),
          attemptLimit: a.attempt_limit,
          courseTitle: a.course_title,
          isDemo: a.is_demo,
          questionCount: qCountMap.get(a.id) ?? 0,
          attemptsUsed: my.length,
          latestStatus: latest?.status ?? null,
          latestPercentage: latest?.published ? Number(latest.percentage) : null,
          latestPassed: latest?.published ? latest.passed : null,
        };
      }),
    };
  }

  async startAttempt(assessmentId: string, userId: string) {
    const assessment = await this.db
      .selectFrom('learn.assessment')
      .selectAll()
      .where('id', '=', assessmentId)
      .where('status', '=', 'PUBLISHED')
      .executeTakeFirst();
    if (!assessment) throw AppError.notFound();

    const existing = await this.db
      .selectFrom('learn.assessment_attempt')
      .selectAll()
      .where('assessment_id', '=', assessmentId)
      .where('user_id', '=', userId)
      .orderBy('attempt_number', 'desc')
      .execute();

    const inProgress = existing.find((a) => a.status === 'IN_PROGRESS');
    if (inProgress) {
      return this.getAttemptPayload(inProgress.id, userId);
    }

    if (existing.length >= assessment.attempt_limit) {
      throw new AppError(409, 'CONFLICT', `Attempt limit (${assessment.attempt_limit}) reached.`);
    }

    const questions = await this.db
      .selectFrom('learn.question')
      .select(['id'])
      .where('assessment_id', '=', assessmentId)
      .orderBy('sort_order', 'asc')
      .execute();

    if (questions.length === 0) {
      throw new AppError(409, 'CONFLICT', 'This assessment has no questions configured yet.');
    }

    const orderedIds = assessment.shuffle_questions
      ? shuffleArray(questions.map((q) => q.id))
      : questions.map((q) => q.id);

    const expiresAt = new Date(Date.now() + assessment.duration_minutes * 60_000);
    const created = await this.db
      .insertInto('learn.assessment_attempt')
      .values({
        assessment_id: assessmentId,
        user_id: userId,
        attempt_number: existing.length + 1,
        question_order: orderedIds,
        status: 'IN_PROGRESS',
        expires_at: expiresAt,
      })
      .returning(['id'])
      .executeTakeFirstOrThrow();

    return this.getAttemptPayload(created.id, userId);
  }

  /** Never exposes is_correct or explanations while attempt is IN_PROGRESS or unpublished. */
  async getAttemptPayload(attemptId: string, userId: string) {
    const attempt = await this.db
      .selectFrom('learn.assessment_attempt as att')
      .innerJoin('learn.assessment as a', 'a.id', 'att.assessment_id')
      .leftJoin('learn.assessment_result as r', 'r.attempt_id', 'att.id')
      .select([
        'att.id',
        'att.assessment_id',
        'att.user_id',
        'att.attempt_number',
        'att.question_order',
        'att.status',
        'att.started_at',
        'att.expires_at',
        'att.submitted_at',
        'a.title',
        'a.duration_minutes',
        'a.passing_score_percent',
        'a.negative_marking_percent',
        'r.total_marks',
        'r.earned_marks',
        'r.percentage',
        'r.passed',
        'r.published',
      ])
      .where('att.id', '=', attemptId)
      .executeTakeFirst();

    if (!attempt || attempt.user_id !== userId) throw AppError.notFound();

    const [questions, options, answers] = await Promise.all([
      this.db
        .selectFrom('learn.question')
        .selectAll()
        .where('assessment_id', '=', attempt.assessment_id)
        .execute(),
      attempt.question_order.length > 0
        ? this.db
            .selectFrom('learn.question_option')
            .selectAll()
            .where('question_id', 'in', attempt.question_order)
            .orderBy('sort_order', 'asc')
            .execute()
        : Promise.resolve([]),
      this.db.selectFrom('learn.answer').selectAll().where('attempt_id', '=', attemptId).execute(),
    ]);

    const qMap = new Map(questions.map((q) => [q.id, q]));
    const optMap = new Map<string, typeof options>();
    for (const o of options) {
      const list = optMap.get(o.question_id) ?? [];
      list.push(o);
      optMap.set(o.question_id, list);
    }
    const ansMap = new Map(answers.map((a) => [a.question_id, a]));

    const revealKeys = attempt.status === 'GRADED' && Boolean(attempt.published);

    return {
      attemptId: attempt.id,
      assessmentId: attempt.assessment_id,
      title: attempt.title,
      attemptNumber: attempt.attempt_number,
      status: attempt.status,
      startedAt: attempt.started_at,
      expiresAt: attempt.expires_at,
      submittedAt: attempt.submitted_at,
      durationMinutes: attempt.duration_minutes,
      passingScorePercent: attempt.passing_score_percent,
      negativeMarkingPercent: Number(attempt.negative_marking_percent),
      result: revealKeys
        ? {
            totalMarks: Number(attempt.total_marks),
            earnedMarks: Number(attempt.earned_marks),
            percentage: Number(attempt.percentage),
            passed: Boolean(attempt.passed),
          }
        : null,
      questions: attempt.question_order
        .map((qid) => qMap.get(qid))
        .filter((q): q is NonNullable<typeof q> => Boolean(q))
        .map((q) => {
          const ans = ansMap.get(q.id);
          return {
            id: q.id,
            questionType: q.question_type,
            prompt: q.prompt,
            marks: Number(q.marks),
            explanation: revealKeys ? q.explanation : null,
            options: (optMap.get(q.id) ?? []).map((o) => ({
              id: o.id,
              optionText: o.option_text,
              ...(revealKeys ? { isCorrect: o.is_correct } : {}),
            })),
            answer: ans
              ? {
                  selectedOptionIds: ans.selected_option_ids,
                  textAnswer: ans.text_answer,
                  ...(revealKeys
                    ? {
                        isCorrect: ans.is_correct,
                        marksAwarded: ans.marks_awarded !== null ? Number(ans.marks_awarded) : null,
                        reviewerFeedback: ans.reviewer_feedback,
                      }
                    : {}),
                }
              : null,
          };
        }),
    };
  }

  async submitAttempt(
    attemptId: string,
    userId: string,
    answers: { questionId: string; selectedOptionIds?: string[]; textAnswer?: string | null }[],
    traceId: string,
  ) {
    const attempt = await this.db
      .selectFrom('learn.assessment_attempt as att')
      .innerJoin('learn.assessment as a', 'a.id', 'att.assessment_id')
      .select([
        'att.id',
        'att.user_id',
        'att.assessment_id',
        'att.status',
        'att.expires_at',
        'a.title',
        'a.passing_score_percent',
        'a.negative_marking_percent',
        'a.publish_results_immediately',
      ])
      .where('att.id', '=', attemptId)
      .executeTakeFirst();

    if (!attempt || attempt.user_id !== userId) throw AppError.notFound();
    if (attempt.status !== 'IN_PROGRESS') {
      throw new AppError(409, 'CONFLICT', 'This attempt has already been submitted.');
    }

    const questions = await this.db
      .selectFrom('learn.question')
      .selectAll()
      .where('assessment_id', '=', attempt.assessment_id)
      .execute();

    const options =
      questions.length > 0
        ? await this.db
            .selectFrom('learn.question_option')
            .selectAll()
            .where(
              'question_id',
              'in',
              questions.map((q) => q.id),
            )
            .execute()
        : [];

    const correctMap = new Map<string, Set<string>>();
    for (const o of options) {
      if (o.is_correct) {
        const s = correctMap.get(o.question_id) ?? new Set<string>();
        s.add(o.id);
        correctMap.set(o.question_id, s);
      }
    }

    const submittedMap = new Map(answers.map((a) => [a.questionId, a]));
    const negFactor = Number(attempt.negative_marking_percent) / 100;
    let hasSubjective = false;
    let totalMarks = 0;
    let earnedMarks = 0;

    for (const q of questions) {
      const qMarks = Number(q.marks);
      totalMarks += qMarks;
      const ans = submittedMap.get(q.id);
      const selected = [...new Set(ans?.selectedOptionIds ?? [])];

      if (OBJECTIVE_TYPES.has(q.question_type)) {
        const expected = correctMap.get(q.id) ?? new Set<string>();
        const isCorrect =
          selected.length > 0 &&
          selected.length === expected.size &&
          selected.every((id) => expected.has(id));
        const awarded = isCorrect ? qMarks : selected.length > 0 ? -(qMarks * negFactor) : 0;
        earnedMarks += awarded;

        await this.db
          .insertInto('learn.answer')
          .values({
            attempt_id: attemptId,
            question_id: q.id,
            selected_option_ids: selected,
            text_answer: null,
            is_correct: isCorrect,
            marks_awarded: awarded.toFixed(2),
            graded_at: new Date(),
          })
          .onConflict((oc) =>
            oc.columns(['attempt_id', 'question_id']).doUpdateSet({
              selected_option_ids: selected,
              is_correct: isCorrect,
              marks_awarded: awarded.toFixed(2),
              graded_at: new Date(),
            }),
          )
          .execute();
      } else {
        hasSubjective = true;
        await this.db
          .insertInto('learn.answer')
          .values({
            attempt_id: attemptId,
            question_id: q.id,
            selected_option_ids: [],
            text_answer: ans?.textAnswer?.trim() || null,
            is_correct: null,
            marks_awarded: null,
          })
          .onConflict((oc) =>
            oc.columns(['attempt_id', 'question_id']).doUpdateSet({
              text_answer: ans?.textAnswer?.trim() || null,
            }),
          )
          .execute();
      }
    }

    const nextStatus = hasSubjective ? 'PENDING_MANUAL_REVIEW' : 'GRADED';
    await this.db
      .updateTable('learn.assessment_attempt')
      .set({ status: nextStatus, submitted_at: new Date() })
      .where('id', '=', attemptId)
      .execute();

    if (!hasSubjective) {
      const clamped = Math.max(0, earnedMarks);
      const percentage = totalMarks > 0 ? Math.round((clamped / totalMarks) * 10000) / 100 : 0;
      const passed = percentage >= attempt.passing_score_percent;
      await this.db
        .insertInto('learn.assessment_result')
        .values({
          attempt_id: attemptId,
          total_marks: totalMarks.toFixed(2),
          earned_marks: clamped.toFixed(2),
          percentage: percentage.toFixed(2),
          passed,
          published: attempt.publish_results_immediately,
        })
        .onConflict((oc) =>
          oc.column('attempt_id').doUpdateSet({
            total_marks: totalMarks.toFixed(2),
            earned_marks: clamped.toFixed(2),
            percentage: percentage.toFixed(2),
            passed,
            published: attempt.publish_results_immediately,
          }),
        )
        .execute();

      if (passed) {
        await this.certify.issueCertificate({
          userId,
          certificateType: 'ASSESSMENT_PASS',
          sourceId: attempt.assessment_id,
          title: attempt.title,
          criteriaSummary: `Achieved ${percentage}% (required ${attempt.passing_score_percent}%) via deterministic objective scoring.`,
          badgeSlug: 'first-assessment-pass',
          traceId,
        });
      }
    }

    return this.getAttemptPayload(attemptId, userId);
  }

  async listManualGradingQueue() {
    const rows = await this.db
      .selectFrom('learn.assessment_attempt as att')
      .innerJoin('learn.assessment as a', 'a.id', 'att.assessment_id')
      .leftJoin('identity.user_profile as p', 'p.user_id', 'att.user_id')
      .select([
        'att.id',
        'att.assessment_id',
        'att.submitted_at',
        'a.title as assessment_title',
        'p.display_name as learner_name',
      ])
      .where('att.status', '=', 'PENDING_MANUAL_REVIEW')
      .orderBy('att.submitted_at', 'asc')
      .execute();

    const result = [];
    for (const r of rows) {
      const subjective = await this.db
        .selectFrom('learn.answer as ans')
        .innerJoin('learn.question as q', 'q.id', 'ans.question_id')
        .select([
          'ans.id as answer_id',
          'ans.text_answer',
          'ans.marks_awarded',
          'q.prompt',
          'q.marks as max_marks',
          'q.question_type',
        ])
        .where('ans.attempt_id', '=', r.id)
        .where('q.question_type', 'in', ['SHORT_ANSWER', 'LONG_ANSWER', 'CODING_PROMPT'])
        .execute();

      result.push({
        attemptId: r.id,
        assessmentTitle: r.assessment_title,
        learnerName: r.learner_name ?? 'Learner',
        submittedAt: r.submitted_at,
        subjectiveAnswers: subjective.map((s) => ({
          answerId: s.answer_id,
          questionType: s.question_type,
          prompt: s.prompt,
          textAnswer: s.text_answer,
          maxMarks: Number(s.max_marks),
          marksAwarded: s.marks_awarded !== null ? Number(s.marks_awarded) : null,
        })),
      });
    }
    return { items: result };
  }

  async gradeManualAttempt(
    reviewerId: string,
    attemptId: string,
    grades: { answerId: string; marksAwarded: number; feedback?: string | null }[],
    traceId: string,
  ) {
    const attempt = await this.db
      .selectFrom('learn.assessment_attempt as att')
      .innerJoin('learn.assessment as a', 'a.id', 'att.assessment_id')
      .select(['att.id', 'att.user_id', 'att.assessment_id', 'a.title', 'a.passing_score_percent'])
      .where('att.id', '=', attemptId)
      .executeTakeFirst();
    if (!attempt) throw AppError.notFound();

    for (const g of grades) {
      const ans = await this.db
        .selectFrom('learn.answer as ans')
        .innerJoin('learn.question as q', 'q.id', 'ans.question_id')
        .select(['ans.id', 'q.marks'])
        .where('ans.id', '=', g.answerId)
        .where('ans.attempt_id', '=', attemptId)
        .executeTakeFirst();
      if (!ans) continue;
      const bounded = Math.max(0, Math.min(g.marksAwarded, Number(ans.marks)));
      await this.db
        .updateTable('learn.answer')
        .set({
          marks_awarded: bounded.toFixed(2),
          reviewer_feedback: g.feedback ?? null,
          graded_by: reviewerId,
          graded_at: new Date(),
        })
        .where('id', '=', ans.id)
        .execute();
    }

    const allAnswers = await this.db
      .selectFrom('learn.answer as ans')
      .innerJoin('learn.question as q', 'q.id', 'ans.question_id')
      .select(['ans.marks_awarded', 'q.marks'])
      .where('ans.attempt_id', '=', attemptId)
      .execute();

    const totalMarks = allAnswers.reduce((s, r) => s + Number(r.marks), 0);
    const earnedMarks = Math.max(
      0,
      allAnswers.reduce((s, r) => s + Number(r.marks_awarded ?? 0), 0),
    );
    const percentage = totalMarks > 0 ? Math.round((earnedMarks / totalMarks) * 10000) / 100 : 0;
    const passed = percentage >= attempt.passing_score_percent;

    await this.db
      .insertInto('learn.assessment_result')
      .values({
        attempt_id: attemptId,
        total_marks: totalMarks.toFixed(2),
        earned_marks: earnedMarks.toFixed(2),
        percentage: percentage.toFixed(2),
        passed,
        published: true,
      })
      .onConflict((oc) =>
        oc.column('attempt_id').doUpdateSet({
          total_marks: totalMarks.toFixed(2),
          earned_marks: earnedMarks.toFixed(2),
          percentage: percentage.toFixed(2),
          passed,
          published: true,
        }),
      )
      .execute();

    await this.db
      .updateTable('learn.assessment_attempt')
      .set({ status: 'GRADED' })
      .where('id', '=', attemptId)
      .execute();

    if (passed) {
      await this.certify.issueCertificate({
        userId: attempt.user_id,
        certificateType: 'ASSESSMENT_PASS',
        sourceId: attempt.assessment_id,
        title: attempt.title,
        criteriaSummary: `Achieved ${percentage}% after human instructor review.`,
        badgeSlug: 'first-assessment-pass',
        traceId,
      });
    }

    await recordAudit(this.db, {
      actorId: reviewerId,
      action: 'LEARN_ASSESSMENT_GRADED',
      detail: passed ? 'PASSED' : 'FAILED',
      traceId,
    });

    return { attemptId, percentage, passed };
  }

  async createAssessment(
    creatorId: string,
    input: {
      courseId?: string | null;
      title: string;
      description: string;
      assessmentType?: 'QUIZ' | 'TIMED_EXAM' | 'MOCK_EXAM' | 'ASSIGNMENT' | 'PRACTICAL';
      difficulty?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
      durationMinutes?: number;
      passingScorePercent?: number;
      negativeMarkingPercent?: number;
      attemptLimit?: number;
      shuffleQuestions?: boolean;
      questions: {
        questionType:
          'MCQ' | 'MULTI_SELECT' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'LONG_ANSWER' | 'CODING_PROMPT';
        prompt: string;
        marks?: number;
        explanation?: string | null;
        options?: { optionText: string; isCorrect: boolean }[];
      }[];
    },
  ) {
    const assessment = await this.db
      .insertInto('learn.assessment')
      .values({
        created_by: creatorId,
        course_id: input.courseId ?? null,
        title: input.title,
        description: input.description,
        assessment_type: input.assessmentType ?? 'QUIZ',
        difficulty: input.difficulty ?? 'BEGINNER',
        duration_minutes: input.durationMinutes ?? 30,
        passing_score_percent: input.passingScorePercent ?? 60,
        negative_marking_percent: (input.negativeMarkingPercent ?? 0).toFixed(2),
        attempt_limit: input.attemptLimit ?? 3,
        shuffle_questions: input.shuffleQuestions ?? false,
        status: 'PUBLISHED',
      })
      .returning(['id', 'title'])
      .executeTakeFirstOrThrow();

    let ord = 1;
    for (const q of input.questions) {
      const qRow = await this.db
        .insertInto('learn.question')
        .values({
          assessment_id: assessment.id,
          created_by: creatorId,
          question_type: q.questionType,
          difficulty: input.difficulty ?? 'BEGINNER',
          prompt: q.prompt,
          explanation: q.explanation ?? null,
          marks: (q.marks ?? 1).toFixed(2),
          sort_order: ord++,
        })
        .returning(['id'])
        .executeTakeFirstOrThrow();

      let oOrd = 1;
      for (const o of q.options ?? []) {
        await this.db
          .insertInto('learn.question_option')
          .values({
            question_id: qRow.id,
            option_text: o.optionText,
            is_correct: o.isCorrect,
            sort_order: oOrd++,
          })
          .execute();
      }
    }

    return assessment;
  }
}
