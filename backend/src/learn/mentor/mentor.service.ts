import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';

@Injectable()
export class MentorService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async listMentors() {
    const [profiles, slots] = await Promise.all([
      this.db
        .selectFrom('learn.mentor_profile as m')
        .leftJoin('identity.user_profile as p', 'p.user_id', 'm.user_id')
        .select([
          'm.user_id',
          'm.headline',
          'm.bio',
          'm.expertise',
          'm.qualifications',
          'm.experience_years',
          'm.languages',
          'm.session_modes',
          'm.verification_status',
          'p.display_name',
        ])
        .where('m.verification_status', '=', 'VERIFIED')
        .execute(),
      this.db
        .selectFrom('learn.mentor_availability')
        .selectAll()
        .where('is_booked', '=', false)
        .where('starts_at', '>', new Date())
        .orderBy('starts_at', 'asc')
        .execute(),
    ]);

    const slotsByMentor = new Map<string, typeof slots>();
    for (const s of slots) {
      const list = slotsByMentor.get(s.mentor_id) ?? [];
      list.push(s);
      slotsByMentor.set(s.mentor_id, list);
    }

    return {
      items: profiles.map((m) => ({
        userId: m.user_id,
        fullName: m.display_name ?? 'Mentor',
        headline: m.headline,
        bio: m.bio,
        expertise: m.expertise,
        qualifications: m.qualifications,
        experienceYears: m.experience_years,
        languages: m.languages,
        sessionModes: m.session_modes,
        verificationStatus: m.verification_status,
        availableSlots: (slotsByMentor.get(m.user_id) ?? []).map((s) => ({
          id: s.id,
          startsAt: s.starts_at,
          endsAt: s.ends_at,
          sessionMode: s.session_mode,
          meetingNote: s.meeting_note,
        })),
      })),
    };
  }

  async bookSlot(
    learnerId: string,
    input: { slotId: string; topic: string; learnerNotes?: string | null },
    traceId: string,
  ) {
    const slot = await this.db
      .selectFrom('learn.mentor_availability')
      .selectAll()
      .where('id', '=', input.slotId)
      .executeTakeFirst();
    if (!slot) throw AppError.notFound();
    if (slot.is_booked)
      throw new AppError(409, 'CONFLICT', 'That availability slot is already booked.');
    if (slot.mentor_id === learnerId) {
      throw new AppError(409, 'CONFLICT', 'You cannot book your own mentorship slot.');
    }

    const booking = await this.db
      .insertInto('learn.mentor_booking')
      .values({
        slot_id: slot.id,
        mentor_id: slot.mentor_id,
        learner_id: learnerId,
        topic: input.topic,
        learner_notes: input.learnerNotes ?? null,
        scheduled_start: slot.starts_at,
        scheduled_end: slot.ends_at,
        session_mode: slot.session_mode,
        status: 'REQUESTED',
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    await this.db
      .updateTable('learn.mentor_availability')
      .set({ is_booked: true })
      .where('id', '=', slot.id)
      .execute();

    await recordAudit(this.db, {
      actorId: learnerId,
      action: 'LEARN_BOOKING_CHANGED',
      detail: 'REQUESTED',
      traceId,
    });

    await this.db
      .insertInto('platform.notification')
      .values({
        user_id: slot.mentor_id,
        category: 'SYSTEM',
        title: 'New mentorship request',
        body: `A learner requested a session on "${input.topic}".`,
        link_path: '/mentor',
      })
      .execute();

    return { id: booking.id, status: booking.status };
  }

  async listLearnerBookings(learnerId: string) {
    const rows = await this.db
      .selectFrom('learn.mentor_booking as b')
      .leftJoin('identity.user_profile as p', 'p.user_id', 'b.mentor_id')
      .select([
        'b.id',
        'b.mentor_id',
        'b.topic',
        'b.learner_notes',
        'b.mentor_notes',
        'b.scheduled_start',
        'b.scheduled_end',
        'b.session_mode',
        'b.meeting_link',
        'b.status',
        'p.display_name as mentor_name',
      ])
      .where('b.learner_id', '=', learnerId)
      .orderBy('b.scheduled_start', 'desc')
      .execute();

    return {
      items: rows.map((r) => ({
        id: r.id,
        mentorId: r.mentor_id,
        mentorName: r.mentor_name ?? 'Mentor',
        topic: r.topic,
        learnerNotes: r.learner_notes,
        mentorNotes: r.mentor_notes,
        scheduledStart: r.scheduled_start,
        scheduledEnd: r.scheduled_end,
        sessionMode: r.session_mode,
        meetingLink: r.meeting_link,
        status: r.status,
      })),
    };
  }

  async getMentorDashboard(mentorId: string) {
    const [profile, slots, bookings] = await Promise.all([
      this.db
        .selectFrom('learn.mentor_profile')
        .selectAll()
        .where('user_id', '=', mentorId)
        .executeTakeFirst(),
      this.db
        .selectFrom('learn.mentor_availability')
        .selectAll()
        .where('mentor_id', '=', mentorId)
        .orderBy('starts_at', 'asc')
        .execute(),
      this.db
        .selectFrom('learn.mentor_booking as b')
        .leftJoin('identity.user_profile as p', 'p.user_id', 'b.learner_id')
        .select([
          'b.id',
          'b.topic',
          'b.learner_notes',
          'b.mentor_notes',
          'b.scheduled_start',
          'b.scheduled_end',
          'b.session_mode',
          'b.meeting_link',
          'b.status',
          'p.display_name as learner_name',
        ])
        .where('b.mentor_id', '=', mentorId)
        .orderBy('b.scheduled_start', 'desc')
        .execute(),
    ]);

    return {
      profile: profile
        ? {
            headline: profile.headline,
            bio: profile.bio,
            expertise: profile.expertise,
            qualifications: profile.qualifications,
            experienceYears: profile.experience_years,
            verificationStatus: profile.verification_status,
          }
        : null,
      slots: slots.map((s) => ({
        id: s.id,
        startsAt: s.starts_at,
        endsAt: s.ends_at,
        sessionMode: s.session_mode,
        isBooked: s.is_booked,
      })),
      bookings: bookings.map((b) => ({
        id: b.id,
        learnerName: b.learner_name ?? 'Learner',
        topic: b.topic,
        learnerNotes: b.learner_notes,
        mentorNotes: b.mentor_notes,
        scheduledStart: b.scheduled_start,
        scheduledEnd: b.scheduled_end,
        sessionMode: b.session_mode,
        meetingLink: b.meeting_link,
        status: b.status,
      })),
    };
  }

  async upsertMentorProfile(
    mentorId: string,
    input: {
      headline: string;
      bio?: string | null;
      expertise?: string[];
      qualifications?: string | null;
      experienceYears?: number;
    },
  ) {
    await this.db
      .insertInto('learn.mentor_profile')
      .values({
        user_id: mentorId,
        headline: input.headline,
        bio: input.bio ?? null,
        expertise: input.expertise ?? [],
        qualifications: input.qualifications ?? null,
        experience_years: input.experienceYears ?? 0,
      })
      .onConflict((oc) =>
        oc.column('user_id').doUpdateSet({
          headline: input.headline,
          bio: input.bio ?? null,
          expertise: input.expertise ?? [],
          qualifications: input.qualifications ?? null,
          experience_years: input.experienceYears ?? 0,
          updated_at: new Date(),
        }),
      )
      .execute();
    return { saved: true };
  }

  async addAvailability(
    mentorId: string,
    input: {
      startsAt: string;
      endsAt: string;
      sessionMode: 'ONLINE' | 'IN_PERSON';
      meetingNote?: string | null;
    },
  ) {
    const start = new Date(input.startsAt);
    const end = new Date(input.endsAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      throw new AppError(409, 'CONFLICT', 'End time must be after start time.');
    }
    const row = await this.db
      .insertInto('learn.mentor_availability')
      .values({
        mentor_id: mentorId,
        starts_at: start,
        ends_at: end,
        session_mode: input.sessionMode,
        meeting_note: input.meetingNote ?? null,
      })
      .returning(['id', 'starts_at', 'ends_at', 'session_mode'])
      .executeTakeFirstOrThrow();
    return {
      id: row.id,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      sessionMode: row.session_mode,
    };
  }

  async respondBooking(
    actorId: string,
    bookingId: string,
    input: {
      status: 'CONFIRMED' | 'DECLINED' | 'COMPLETED' | 'CANCELLED';
      meetingLink?: string | null;
      mentorNotes?: string | null;
    },
    traceId: string,
  ) {
    const booking = await this.db
      .selectFrom('learn.mentor_booking')
      .selectAll()
      .where('id', '=', bookingId)
      .executeTakeFirst();
    if (!booking) throw AppError.notFound();
    if (booking.mentor_id !== actorId && booking.learner_id !== actorId) {
      throw AppError.notAllowed();
    }
    if (booking.learner_id === actorId && input.status !== 'CANCELLED') {
      throw AppError.notAllowed();
    }

    await this.db
      .updateTable('learn.mentor_booking')
      .set({
        status: input.status,
        meeting_link: input.meetingLink ?? booking.meeting_link,
        mentor_notes: input.mentorNotes ?? booking.mentor_notes,
        updated_at: new Date(),
      })
      .where('id', '=', bookingId)
      .execute();

    if ((input.status === 'CANCELLED' || input.status === 'DECLINED') && booking.slot_id) {
      await this.db
        .updateTable('learn.mentor_availability')
        .set({ is_booked: false })
        .where('id', '=', booking.slot_id)
        .execute();
    }

    await recordAudit(this.db, {
      actorId,
      action: 'LEARN_BOOKING_CHANGED',
      detail: input.status,
      traceId,
    });
    return { id: bookingId, status: input.status };
  }

  async leaveFeedback(
    userId: string,
    bookingId: string,
    input: { rating: number; comment?: string | null },
  ) {
    const booking = await this.db
      .selectFrom('learn.mentor_booking')
      .selectAll()
      .where('id', '=', bookingId)
      .executeTakeFirst();
    if (!booking) throw AppError.notFound();
    const role =
      booking.learner_id === userId ? 'LEARNER' : booking.mentor_id === userId ? 'MENTOR' : null;
    if (!role) throw AppError.notAllowed();

    await this.db
      .insertInto('learn.mentor_feedback')
      .values({
        booking_id: bookingId,
        author_id: userId,
        author_role: role,
        rating: input.rating,
        comment: input.comment ?? null,
      })
      .onConflict((oc) =>
        oc.columns(['booking_id', 'author_id']).doUpdateSet({
          rating: input.rating,
          comment: input.comment ?? null,
        }),
      )
      .execute();
    return { saved: true };
  }

  async adminListMentors() {
    const rows = await this.db
      .selectFrom('learn.mentor_profile as m')
      .leftJoin('identity.user_profile as p', 'p.user_id', 'm.user_id')
      .select([
        'm.user_id',
        'm.headline',
        'm.expertise',
        'm.experience_years',
        'm.verification_status',
        'm.verification_notes',
        'p.display_name',
      ])
      .execute();
    return {
      items: rows.map((r) => ({
        userId: r.user_id,
        fullName: r.display_name ?? 'Mentor',
        headline: r.headline,
        expertise: r.expertise,
        experienceYears: r.experience_years,
        verificationStatus: r.verification_status,
        verificationNotes: r.verification_notes,
      })),
    };
  }

  async adminVerifyMentor(
    adminId: string,
    mentorUserId: string,
    status: 'VERIFIED' | 'REJECTED' | 'SUSPENDED',
    notes: string,
    traceId: string,
  ) {
    await this.db
      .updateTable('learn.mentor_profile')
      .set({
        verification_status: status,
        verified_by: adminId,
        verified_at: new Date(),
        verification_notes: notes,
        updated_at: new Date(),
      })
      .where('user_id', '=', mentorUserId)
      .execute();

    await recordAudit(this.db, {
      actorId: adminId,
      action: 'LEARN_MENTOR_VERIFIED',
      detail: status,
      traceId,
    });
    return { userId: mentorUserId, status };
  }
}
