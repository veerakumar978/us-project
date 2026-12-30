import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database } from '../../platform/index.js';

/**
 * U LEARN LAB — strictly isolated execution model.
 * Untrusted learner code is NEVER executed on the primary application server.
 * - HTML / CSS / JAVASCRIPT: runs client-side in <iframe sandbox="allow-scripts"> with no origin access.
 * - PYTHON / SQL: requires an external isolated container sandbox adapter (honestly reported as unconfigured).
 */
@Injectable()
export class LabService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async listExercises(userId: string) {
    const [exercises, subs] = await Promise.all([
      this.db
        .selectFrom('learn.lab_exercise')
        .selectAll()
        .where('status', '=', 'PUBLISHED')
        .orderBy('created_at', 'desc')
        .execute(),
      this.db
        .selectFrom('learn.lab_submission')
        .select(['exercise_id', 'status', 'submitted_at'])
        .where('user_id', '=', userId)
        .orderBy('submitted_at', 'desc')
        .execute(),
    ]);

    const latestByEx = new Map<string, (typeof subs)[number]>();
    for (const s of subs) {
      if (!latestByEx.has(s.exercise_id)) latestByEx.set(s.exercise_id, s);
    }

    return {
      sandboxStatus: {
        browserHtmlCssJs: 'ENABLED_IFRAME_SANDBOX',
        pythonContainer: 'UNCONFIGURED_SANDBOX_REQUIRED',
        sqlContainer: 'UNCONFIGURED_SANDBOX_REQUIRED',
        note: 'Learner code is never executed on the primary NOVA5 API server.',
      },
      items: exercises.map((e) => ({
        id: e.id,
        slug: e.slug,
        title: e.title,
        language: e.language,
        difficulty: e.difficulty,
        instructions: e.instructions,
        starterCode: e.starter_code,
        sampleInput: e.sample_input,
        expectedOutput: e.expected_output,
        executionMode: e.execution_mode,
        isDemo: e.is_demo,
        latestStatus: latestByEx.get(e.id)?.status ?? null,
      })),
    };
  }

  async getSubmissions(exerciseId: string, userId: string) {
    const rows = await this.db
      .selectFrom('learn.lab_submission')
      .selectAll()
      .where('exercise_id', '=', exerciseId)
      .where('user_id', '=', userId)
      .orderBy('submitted_at', 'desc')
      .limit(20)
      .execute();

    return {
      items: rows.map((r) => ({
        id: r.id,
        code: r.code,
        status: r.status,
        selfCheckNotes: r.self_check_notes,
        submittedAt: r.submitted_at,
      })),
    };
  }

  async saveSubmission(
    exerciseId: string,
    userId: string,
    input: { code: string; markCompleted?: boolean; selfCheckNotes?: string | null },
  ) {
    const exercise = await this.db
      .selectFrom('learn.lab_exercise')
      .select(['id', 'execution_mode', 'language'])
      .where('id', '=', exerciseId)
      .where('status', '=', 'PUBLISHED')
      .executeTakeFirst();
    if (!exercise) throw AppError.notFound();

    const needsContainer = exercise.execution_mode === 'CONTAINER_SANDBOX_REQUIRED';
    const status = needsContainer ? 'PENDING_SANDBOX' : input.markCompleted ? 'COMPLETED' : 'SAVED';

    const sub = await this.db
      .insertInto('learn.lab_submission')
      .values({
        exercise_id: exerciseId,
        user_id: userId,
        code: input.code,
        status,
        self_check_notes: input.selfCheckNotes ?? null,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    await this.db
      .insertInto('learn.lab_execution_record')
      .values({
        submission_id: sub.id,
        exercise_id: exerciseId,
        user_id: userId,
        execution_mode: exercise.execution_mode,
        outcome: needsContainer ? 'SANDBOX_UNCONFIGURED' : 'CLIENT_PREVIEWED',
        detail: needsContainer
          ? `Isolated ${exercise.language} container sandbox is not configured; code saved safely without server execution.`
          : 'Code saved for isolated browser iframe preview.',
      })
      .execute();

    return {
      id: sub.id,
      status: sub.status,
      executionMode: exercise.execution_mode,
      sandboxMessage: needsContainer
        ? `Saved safely. Remote ${exercise.language} sandbox execution is not configured in this environment, so no code ran on the server.`
        : 'Saved. Preview HTML/CSS/JS safely in the isolated browser sandbox frame.',
    };
  }
}
