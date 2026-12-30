import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import {
  addMentorSlot,
  bookMentorSlot,
  createRevisionCard,
  createStudyNote,
  deleteStudyNote,
  getLearnMentors,
  getMentorDashboard,
  getMyMentorBookings,
  getRevisionOverview,
  respondMentorBooking,
  reviewRevisionCard,
  saveMentorProfile,
} from '../../../shared/api/learnEcosystem';
import { Button } from '../../../design-system/Button';
import { LearnShell, learnStyles as s, useLearnLanguage } from '../components/LearnShell';

export function LearnRevisionPage() {
  const { lang, setLang } = useLearnLanguage();
  const qc = useQueryClient();
  const [noteTopic, setNoteTopic] = useState('General');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [cardTopic, setCardTopic] = useState('General');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});

  const q = useQuery({ queryKey: ['learn', 'revision'], queryFn: getRevisionOverview });

  const addNote = useMutation({
    mutationFn: () => createStudyNote({ topic: noteTopic, title: noteTitle, body: noteBody }),
    onSuccess: () => {
      setNoteTitle('');
      setNoteBody('');
      void qc.invalidateQueries({ queryKey: ['learn', 'revision'] });
    },
  });

  const delNote = useMutation({
    mutationFn: deleteStudyNote,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['learn', 'revision'] }),
  });

  const addCard = useMutation({
    mutationFn: () => createRevisionCard({ topic: cardTopic, frontText: front, backText: back }),
    onSuccess: () => {
      setFront('');
      setBack('');
      void qc.invalidateQueries({ queryKey: ['learn', 'revision'] });
    },
  });

  const gradeCard = useMutation({
    mutationFn: ({ id, quality }: { id: string; quality: number }) =>
      reviewRevisionCard(id, quality),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['learn', 'revision'] }),
  });

  return (
    <LearnShell
      workspace="learner"
      title="Revision Centre"
      subtitle="Study notes, flashcards and deterministic SM-2 spaced repetition scheduling."
      lang={lang}
      onLangChange={setLang}
    >
      {q.data && (
        <div className={s.stats}>
          <div className={s.stat}>
            <span className={s.statLabel}>Current Streak</span>
            <span className={s.statValue}>{q.data.streak.currentDays}d</span>
          </div>
          <div className={s.stat}>
            <span className={s.statLabel}>Total Reviews</span>
            <span className={s.statValue}>{q.data.streak.totalReviews}</span>
          </div>
          <div className={s.stat}>
            <span className={s.statLabel}>Cards Due Now</span>
            <span className={s.statValue}>{q.data.dueCount}</span>
          </div>
        </div>
      )}

      <section className={s.card}>
        <h2>Flashcards (SM-2)</h2>
        <form
          className={s.formGrid}
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            addCard.mutate();
          }}
        >
          <label className={s.field}>
            Topic
            <input
              className={s.input}
              value={cardTopic}
              onChange={(e) => setCardTopic(e.target.value)}
              required
            />
          </label>
          <label className={s.field}>
            Front (Prompt)
            <input
              className={s.input}
              value={front}
              onChange={(e) => setFront(e.target.value)}
              required
            />
          </label>
          <label className={s.field}>
            Back (Answer)
            <input
              className={s.input}
              value={back}
              onChange={(e) => setBack(e.target.value)}
              required
            />
          </label>
          <div className={s.row}>
            <Button type="submit" disabled={addCard.isPending}>
              Add Flashcard
            </Button>
          </div>
        </form>
        <ul className={s.stack}>
          {q.data?.cards.map((c) => (
            <li key={c.id} className={s.box}>
              <div className={s.row}>
                <span className={s.badge}>{c.topic}</span>
                <span className={`${s.badge} ${c.isDue ? s.badgeWarn : s.badgeOk}`}>
                  {c.isDue ? 'Due now' : `Interval ${c.intervalDays}d`}
                </span>
              </div>
              <strong>{c.frontText}</strong>
              {flipped[c.id] ? (
                <>
                  <p>{c.backText}</p>
                  <div className={s.row}>
                    <Button
                      variant="secondary"
                      onClick={() => gradeCard.mutate({ id: c.id, quality: 1 })}
                    >
                      Again
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => gradeCard.mutate({ id: c.id, quality: 3 })}
                    >
                      Hard
                    </Button>
                    <Button onClick={() => gradeCard.mutate({ id: c.id, quality: 5 })}>Easy</Button>
                  </div>
                </>
              ) : (
                <div>
                  <Button
                    variant="secondary"
                    onClick={() => setFlipped((p) => ({ ...p, [c.id]: true }))}
                  >
                    Show Answer
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className={s.card}>
        <h2>Study Notes</h2>
        <form
          className={s.formGrid}
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            addNote.mutate();
          }}
        >
          <label className={s.field}>
            Topic
            <input
              className={s.input}
              value={noteTopic}
              onChange={(e) => setNoteTopic(e.target.value)}
              required
            />
          </label>
          <label className={s.field}>
            Title
            <input
              className={s.input}
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              required
            />
          </label>
          <label className={s.field} style={{ gridColumn: '1 / -1' }}>
            Notes
            <textarea
              className={s.textarea}
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              required
            />
          </label>
          <div>
            <Button type="submit" disabled={addNote.isPending}>
              Save Note
            </Button>
          </div>
        </form>
        <ul className={s.stack}>
          {q.data?.notes.map((n) => (
            <li key={n.id} className={s.box}>
              <div className={s.row}>
                <span className={s.badge}>{n.topic}</span>
                <strong>{n.title}</strong>
                <Button variant="secondary" onClick={() => delNote.mutate(n.id)}>
                  Delete
                </Button>
              </div>
              <p className={s.muted}>{n.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </LearnShell>
  );
}

export function LearnMentorsPage() {
  const { lang, setLang } = useLearnLanguage();
  const qc = useQueryClient();
  const [topic, setTopic] = useState('Code review & architecture');
  const [notice, setNotice] = useState<string | null>(null);

  const mentors = useQuery({ queryKey: ['learn', 'mentors'], queryFn: getLearnMentors });
  const bookings = useQuery({ queryKey: ['learn', 'my-bookings'], queryFn: getMyMentorBookings });

  const book = useMutation({
    mutationFn: (slotId: string) => bookMentorSlot({ slotId, topic }),
    onSuccess: () => {
      setNotice('Mentorship session requested!');
      void qc.invalidateQueries({ queryKey: ['learn', 'mentors'] });
      void qc.invalidateQueries({ queryKey: ['learn', 'my-bookings'] });
    },
    onError: (e: Error) => setNotice(e.message),
  });

  const cancel = useMutation({
    mutationFn: (id: string) => respondMentorBooking(id, { status: 'CANCELLED' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['learn', 'mentors'] });
      void qc.invalidateQueries({ queryKey: ['learn', 'my-bookings'] });
    },
  });

  return (
    <LearnShell
      workspace="learner"
      title="Mentorship"
      subtitle="Book 1-on-1 sessions with verified mentors."
      lang={lang}
      onLangChange={setLang}
    >
      {notice && <div className={s.box}>{notice}</div>}
      <label className={s.field}>
        Session Topic (used when booking)
        <input className={s.input} value={topic} onChange={(e) => setTopic(e.target.value)} />
      </label>
      <div className={s.grid}>
        {mentors.data?.items.map((m) => (
          <article key={m.userId} className={s.card}>
            <h3>{m.fullName}</h3>
            <p>{m.headline}</p>
            <p className={s.muted}>{m.bio}</p>
            <div className={s.row}>
              {m.expertise.map((e) => (
                <span key={e} className={s.badge}>
                  {e}
                </span>
              ))}
            </div>
            <strong>Available Slots</strong>
            {m.availableSlots.length === 0 && <p className={s.muted}>No open slots right now.</p>}
            <ul className={s.stack}>
              {m.availableSlots.map((slot) => (
                <li key={slot.id} className={s.box}>
                  <span>
                    {new Date(slot.startsAt).toLocaleString()} ({slot.sessionMode})
                  </span>
                  <Button
                    variant="secondary"
                    onClick={() => book.mutate(slot.id)}
                    disabled={book.isPending}
                  >
                    Request Slot
                  </Button>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <section className={s.card}>
        <h2>My Bookings</h2>
        {bookings.data?.items.length === 0 && (
          <p className={s.muted}>No mentorship bookings yet.</p>
        )}
        <ul className={s.stack}>
          {bookings.data?.items.map((b) => (
            <li key={b.id} className={s.box}>
              <div className={s.row}>
                <strong>{b.mentorName}</strong>
                <span className={s.badge}>{b.status}</span>
                <span>{new Date(b.scheduledStart).toLocaleString()}</span>
                {b.status === 'REQUESTED' && (
                  <Button variant="secondary" onClick={() => cancel.mutate(b.id)}>
                    Cancel
                  </Button>
                )}
              </div>
              <p className={s.muted}>{b.topic}</p>
            </li>
          ))}
        </ul>
      </section>
    </LearnShell>
  );
}

export function MentorWorkspacePage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['learn', 'mentor-dash'], queryFn: getMentorDashboard });
  const [headline, setHeadline] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const saveProf = useMutation({
    mutationFn: () =>
      saveMentorProfile({ headline: headline || q.data?.profile?.headline || 'Mentor' }),
    onSuccess: () => {
      setMsg('Mentor profile updated.');
      void qc.invalidateQueries({ queryKey: ['learn', 'mentor-dash'] });
    },
  });

  const addSlot = useMutation({
    mutationFn: () =>
      addMentorSlot({
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
        sessionMode: 'ONLINE',
      }),
    onSuccess: () => {
      setMsg('Availability slot published.');
      setStartsAt('');
      setEndsAt('');
      void qc.invalidateQueries({ queryKey: ['learn', 'mentor-dash'] });
    },
  });

  const respond = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'CONFIRMED' | 'DECLINED' | 'COMPLETED' }) =>
      respondMentorBooking(id, { status }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['learn', 'mentor-dash'] }),
  });

  return (
    <LearnShell
      workspace="mentor"
      title="Mentor Workspace"
      subtitle="Manage profile, open slots and learner requests."
    >
      {msg && <div className={s.box}>{msg}</div>}
      <section className={s.card}>
        <h2>Profile ({q.data?.profile?.verificationStatus ?? 'NOT CREATED'})</h2>
        <form
          className={s.row}
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveProf.mutate();
          }}
        >
          <input
            className={s.input}
            placeholder={q.data?.profile?.headline ?? 'Your mentoring headline'}
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
          />
          <Button type="submit">Save Profile</Button>
        </form>
      </section>
      <section className={s.card}>
        <h2>Add Availability Slot</h2>
        <form
          className={s.formGrid}
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            addSlot.mutate();
          }}
        >
          <label className={s.field}>
            Start
            <input
              type="datetime-local"
              className={s.input}
              required
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
            />
          </label>
          <label className={s.field}>
            End
            <input
              type="datetime-local"
              className={s.input}
              required
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
            />
          </label>
          <div>
            <Button type="submit">Publish Slot</Button>
          </div>
        </form>
      </section>
      <section className={s.card}>
        <h2>Incoming Bookings</h2>
        {q.data?.bookings.length === 0 && <p className={s.muted}>No bookings yet.</p>}
        <ul className={s.stack}>
          {q.data?.bookings.map((b) => (
            <li key={b.id} className={s.box}>
              <div className={s.row}>
                <strong>{b.learnerName}</strong>
                <span className={s.badge}>{b.status}</span>
                <span>{new Date(b.scheduledStart).toLocaleString()}</span>
              </div>
              <p className={s.muted}>{b.topic}</p>
              <div className={s.row}>
                {b.status === 'REQUESTED' && (
                  <>
                    <Button onClick={() => respond.mutate({ id: b.id, status: 'CONFIRMED' })}>
                      Confirm
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => respond.mutate({ id: b.id, status: 'DECLINED' })}
                    >
                      Decline
                    </Button>
                  </>
                )}
                {b.status === 'CONFIRMED' && (
                  <Button onClick={() => respond.mutate({ id: b.id, status: 'COMPLETED' })}>
                    Mark Completed
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </LearnShell>
  );
}
