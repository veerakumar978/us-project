import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database } from '../../platform/index.js';

/** Deterministic SM-2 spaced repetition calculation (pure math, zero AI). */
function computeSm2(
  quality: number,
  repetitions: number,
  intervalDays: number,
  easeFactor: number,
) {
  let nextReps = repetitions;
  let nextInterval: number;

  if (quality < 3) {
    nextReps = 0;
    nextInterval = 1;
  } else {
    if (nextReps === 0) nextInterval = 1;
    else if (nextReps === 1) nextInterval = 6;
    else nextInterval = Math.round(intervalDays * easeFactor);
    nextReps += 1;
  }

  const nextEase = Math.max(
    1.3,
    Math.round((easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))) * 100) / 100,
  );
  const dueAt = new Date(Date.now() + nextInterval * 86_400_000);
  return { nextReps, nextInterval, nextEase, dueAt };
}

@Injectable()
export class RevisionService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async getOverview(userId: string) {
    const [notes, cards, streak] = await Promise.all([
      this.db
        .selectFrom('learn.study_note')
        .selectAll()
        .where('user_id', '=', userId)
        .orderBy('updated_at', 'desc')
        .execute(),
      this.db
        .selectFrom('learn.revision_card')
        .selectAll()
        .where('user_id', '=', userId)
        .orderBy('due_at', 'asc')
        .execute(),
      this.db
        .selectFrom('learn.revision_streak')
        .selectAll()
        .where('user_id', '=', userId)
        .executeTakeFirst(),
    ]);

    const now = Date.now();
    return {
      streak: {
        currentDays: streak?.current_streak_days ?? 0,
        longestDays: streak?.longest_streak_days ?? 0,
        totalReviews: streak?.total_reviews ?? 0,
        lastStudyDate: streak?.last_study_date ?? null,
      },
      dueCount: cards.filter((c) => new Date(c.due_at).getTime() <= now).length,
      notes: notes.map((n) => ({
        id: n.id,
        courseId: n.course_id,
        topic: n.topic,
        title: n.title,
        body: n.body,
        updatedAt: n.updated_at,
      })),
      cards: cards.map((c) => ({
        id: c.id,
        topic: c.topic,
        frontText: c.front_text,
        backText: c.back_text,
        easeFactor: Number(c.ease_factor),
        intervalDays: c.interval_days,
        repetitions: c.repetitions,
        dueAt: c.due_at,
        lastQuality: c.last_quality,
        isDue: new Date(c.due_at).getTime() <= now,
      })),
    };
  }

  async createNote(
    userId: string,
    input: { topic: string; title: string; body: string; courseId?: string | null },
  ) {
    const row = await this.db
      .insertInto('learn.study_note')
      .values({
        user_id: userId,
        course_id: input.courseId ?? null,
        topic: input.topic,
        title: input.title,
        body: input.body,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return {
      id: row.id,
      topic: row.topic,
      title: row.title,
      body: row.body,
      updatedAt: row.updated_at,
    };
  }

  async deleteNote(userId: string, noteId: string) {
    await this.db
      .deleteFrom('learn.study_note')
      .where('id', '=', noteId)
      .where('user_id', '=', userId)
      .execute();
    return { deleted: true };
  }

  async createCard(userId: string, input: { topic: string; frontText: string; backText: string }) {
    const row = await this.db
      .insertInto('learn.revision_card')
      .values({
        user_id: userId,
        topic: input.topic,
        front_text: input.frontText,
        back_text: input.backText,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return { id: row.id, topic: row.topic, dueAt: row.due_at };
  }

  async reviewCard(userId: string, cardId: string, quality: number) {
    const card = await this.db
      .selectFrom('learn.revision_card')
      .selectAll()
      .where('id', '=', cardId)
      .where('user_id', '=', userId)
      .executeTakeFirst();
    if (!card) throw AppError.notFound();

    const { nextReps, nextInterval, nextEase, dueAt } = computeSm2(
      quality,
      card.repetitions,
      card.interval_days,
      Number(card.ease_factor),
    );

    await this.db
      .updateTable('learn.revision_card')
      .set({
        repetitions: nextReps,
        interval_days: nextInterval,
        ease_factor: nextEase.toFixed(2),
        due_at: dueAt,
        last_reviewed_at: new Date(),
        last_quality: quality,
      })
      .where('id', '=', cardId)
      .execute();

    // Update deterministic daily study streak
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const existing = await this.db
      .selectFrom('learn.revision_streak')
      .selectAll()
      .where('user_id', '=', userId)
      .executeTakeFirst();

    if (!existing) {
      await this.db
        .insertInto('learn.revision_streak')
        .values({
          user_id: userId,
          current_streak_days: 1,
          longest_streak_days: 1,
          total_reviews: 1,
          last_study_date: today,
        })
        .execute();
    } else {
      const sameDay = existing.last_study_date === today;
      const nextStreak = sameDay
        ? existing.current_streak_days
        : existing.last_study_date === yesterday
          ? existing.current_streak_days + 1
          : 1;
      await this.db
        .updateTable('learn.revision_streak')
        .set({
          current_streak_days: nextStreak,
          longest_streak_days: Math.max(existing.longest_streak_days, nextStreak),
          total_reviews: existing.total_reviews + 1,
          last_study_date: today,
        })
        .where('user_id', '=', userId)
        .execute();
    }

    return {
      cardId,
      repetitions: nextReps,
      intervalDays: nextInterval,
      easeFactor: nextEase,
      dueAt,
    };
  }
}
