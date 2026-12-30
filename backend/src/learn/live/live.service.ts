import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database } from '../../platform/index.js';

@Injectable()
export class LiveService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async listSessions(userId: string) {
    const [sessions, regs, myRegs] = await Promise.all([
      this.db
        .selectFrom('learn.live_session as s')
        .leftJoin('identity.user_profile as p', 'p.user_id', 's.host_id')
        .leftJoin('learn.course as c', 'c.id', 's.course_id')
        .select([
          's.id',
          's.host_id',
          's.title',
          's.description',
          's.session_type',
          's.language_code',
          's.starts_at',
          's.ends_at',
          's.capacity',
          's.meeting_url',
          's.recording_url',
          's.materials_url',
          's.status',
          's.is_demo',
          'p.display_name as host_name',
          'c.title as course_title',
        ])
        .orderBy('s.starts_at', 'asc')
        .execute(),
      this.db.selectFrom('learn.session_registration').select(['session_id']).execute(),
      this.db
        .selectFrom('learn.session_registration')
        .select(['session_id'])
        .where('user_id', '=', userId)
        .execute(),
    ]);

    const regCountMap = new Map<string, number>();
    for (const r of regs) regCountMap.set(r.session_id, (regCountMap.get(r.session_id) ?? 0) + 1);
    const mySet = new Set(myRegs.map((r) => r.session_id));

    return {
      items: sessions.map((s) => ({
        id: s.id,
        hostId: s.host_id,
        hostName: s.host_name ?? 'Instructor',
        courseTitle: s.course_title,
        title: s.title,
        description: s.description,
        sessionType: s.session_type,
        languageCode: s.language_code,
        startsAt: s.starts_at,
        endsAt: s.ends_at,
        capacity: s.capacity,
        registeredCount: regCountMap.get(s.id) ?? 0,
        isRegistered: mySet.has(s.id),
        meetingUrl: mySet.has(s.id) || s.host_id === userId ? s.meeting_url : null,
        recordingUrl: s.recording_url,
        materialsUrl: s.materials_url,
        status: s.status,
        isDemo: s.is_demo,
      })),
    };
  }

  async register(sessionId: string, userId: string) {
    const session = await this.db
      .selectFrom('learn.live_session')
      .select(['id', 'capacity', 'status'])
      .where('id', '=', sessionId)
      .executeTakeFirst();
    if (!session) throw AppError.notFound();
    if (session.status === 'CANCELLED')
      throw new AppError(409, 'CONFLICT', 'This session was cancelled.');

    const existing = await this.db
      .selectFrom('learn.session_registration')
      .select(['id'])
      .where('session_id', '=', sessionId)
      .where('user_id', '=', userId)
      .executeTakeFirst();
    if (existing) return { registered: true };

    const countRow = await this.db
      .selectFrom('learn.session_registration')
      .select((eb) => eb.fn.countAll<string>().as('cnt'))
      .where('session_id', '=', sessionId)
      .executeTakeFirst();
    if (Number(countRow?.cnt ?? 0) >= session.capacity) {
      throw new AppError(409, 'CONFLICT', 'This live session has reached full capacity.');
    }

    await this.db
      .insertInto('learn.session_registration')
      .values({ session_id: sessionId, user_id: userId })
      .execute();

    return { registered: true };
  }

  async createSession(
    hostId: string,
    input: {
      title: string;
      description: string;
      sessionType: 'CLASS' | 'WEBINAR' | 'WORKSHOP' | 'DOUBT_CLEARING';
      languageCode: 'en' | 'te' | 'hi';
      startsAt: string;
      endsAt: string;
      capacity: number;
      meetingUrl?: string | null;
      materialsUrl?: string | null;
    },
  ) {
    const start = new Date(input.startsAt);
    const end = new Date(input.endsAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      throw new AppError(409, 'CONFLICT', 'Session end time must be after start time.');
    }

    return this.db
      .insertInto('learn.live_session')
      .values({
        host_id: hostId,
        title: input.title,
        description: input.description,
        session_type: input.sessionType,
        language_code: input.languageCode,
        starts_at: start,
        ends_at: end,
        capacity: input.capacity,
        meeting_url: input.meetingUrl ?? null,
        materials_url: input.materialsUrl ?? null,
        status: 'SCHEDULED',
      })
      .returning(['id', 'title', 'starts_at', 'ends_at'])
      .executeTakeFirstOrThrow();
  }

  async markAttendance(
    hostId: string,
    sessionId: string,
    attendeeId: string,
    status: 'PRESENT' | 'ABSENT' | 'LATE',
  ) {
    const session = await this.db
      .selectFrom('learn.live_session')
      .select(['id', 'host_id'])
      .where('id', '=', sessionId)
      .executeTakeFirst();
    if (!session) throw AppError.notFound();
    if (session.host_id !== hostId) throw AppError.notAllowed();

    await this.db
      .insertInto('learn.session_attendance')
      .values({
        session_id: sessionId,
        user_id: attendeeId,
        status,
        recorded_by: hostId,
      })
      .onConflict((oc) =>
        oc.columns(['session_id', 'user_id']).doUpdateSet({
          status,
          recorded_by: hostId,
          recorded_at: new Date(),
        }),
      )
      .execute();

    return { saved: true };
  }
}
