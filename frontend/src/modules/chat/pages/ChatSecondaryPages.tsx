import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import {
  createMeeting,
  discoverChannels,
  getChatAdminOverview,
  getChatReports,
  getChatSettings,
  getFileVault,
  getSavedMessages,
  joinChannel,
  listCalls,
  listMeetings,
  moderateChatReport,
  rsvpMeeting,
  searchChatAll,
  unblockChatUser,
  updateChatNotifications,
  updateChatPrivacy,
} from '../../../shared/api/chat';
import { Button } from '../../../design-system/Button';
import styles from '../components/Chat.module.css';

export function ChatChannelsPanel({ onOpen }: { onOpen: (id: string) => void }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['chat', 'channels'], queryFn: discoverChannels });
  const join = useMutation({
    mutationFn: joinChannel,
    onSuccess: (_d, id) => {
      void qc.invalidateQueries({ queryKey: ['chat'] });
      onOpen(id);
    },
  });

  return (
    <section className={styles.pane}>
      <h2>Channels Directory</h2>
      <p className={styles.muted}>Public topic discussions separated from private groups.</p>
      <div className={styles.grid}>
        {q.data?.items.map((ch) => (
          <div key={ch.id} className={styles.box}>
            <strong>{ch.title}</strong>
            <p className={styles.muted}>{ch.description}</p>
            {ch.joined ? (
              <Button variant="secondary" onClick={() => onOpen(ch.id)}>
                Open Channel
              </Button>
            ) : (
              <Button onClick={() => join.mutate(ch.id)}>Join Channel</Button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export function ChatMeetingsAndCallsPanel() {
  const qc = useQueryClient();
  const meetings = useQuery({ queryKey: ['chat', 'meetings'], queryFn: listMeetings });
  const calls = useQuery({ queryKey: ['chat', 'calls'], queryFn: listCalls });
  const [title, setTitle] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');

  const add = useMutation({
    mutationFn: () =>
      createMeeting({
        title,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
      }),
    onSuccess: () => {
      setTitle('');
      setStartsAt('');
      setEndsAt('');
      void qc.invalidateQueries({ queryKey: ['chat', 'meetings'] });
    },
  });

  const rsvp = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'ACCEPTED' | 'DECLINED' }) =>
      rsvpMeeting(id, status),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['chat', 'meetings'] }),
  });

  return (
    <div className={styles.grid}>
      <section className={styles.pane}>
        <h2>Schedule & Meetings</h2>
        <form
          className={styles.box}
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            add.mutate();
          }}
        >
          <input
            className={styles.input}
            placeholder="Meeting title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            type="datetime-local"
            className={styles.input}
            aria-label="Start time"
            required
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
          />
          <input
            type="datetime-local"
            className={styles.input}
            aria-label="End time"
            required
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
          />
          <Button type="submit">Schedule Meeting</Button>
        </form>
        {meetings.data?.items.map((m) => (
          <div key={m.id} className={styles.box}>
            <div className={styles.row}>
              <strong>{m.title}</strong>
              <span className={styles.badge}>{m.myRsvp}</span>
            </div>
            <p className={styles.muted}>
              Host: {m.hostName} · {new Date(m.startsAt).toLocaleString()} ({m.timezone})
            </p>
            {m.myRsvp === 'INVITED' && (
              <div className={styles.row}>
                <Button onClick={() => rsvp.mutate({ id: m.id, status: 'ACCEPTED' })}>
                  Accept
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => rsvp.mutate({ id: m.id, status: 'DECLINED' })}
                >
                  Decline
                </Button>
              </div>
            )}
          </div>
        ))}
      </section>
      <section className={styles.pane}>
        <h2>Calls & Signaling History</h2>
        <div className={styles.box}>
          <span className={`${styles.badge} ${styles.badgeWarn}`}>Signaling Only</span>
          <p className={styles.muted}>
            Call invitations, accept/decline/end states and SSE events are live. External WebRTC
            TURN/SFU relay infrastructure is required for WAN audio/video streams.
          </p>
        </div>
        {calls.data?.items.length === 0 && <p className={styles.muted}>No call sessions yet.</p>}
        {calls.data?.items.map((c) => (
          <div key={c.id} className={styles.box}>
            <strong>
              {c.callType} · {c.conversationTitle}
            </strong>
            <p className={styles.muted}>
              {c.status} · {new Date(c.startedAt).toLocaleString()}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}

export function ChatVaultPanel({ onOpen }: { onOpen: (id: string) => void }) {
  const [q, setQ] = useState('');
  const vault = useQuery({ queryKey: ['chat', 'vault', q], queryFn: () => getFileVault(q) });

  return (
    <section className={styles.pane}>
      <h2>File Vault</h2>
      <p className={styles.muted}>
        Membership-verified downloads only. No public permanent file links.
      </p>
      <input
        className={styles.input}
        placeholder="Search shared files…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {vault.data?.items.length === 0 && <p className={styles.muted}>No shared files found.</p>}
      <div className={styles.grid}>
        {vault.data?.items.map((f) => (
          <div key={f.id} className={styles.box}>
            <strong>{f.originalName}</strong>
            <p className={styles.muted}>
              {Math.ceil(f.sizeBytes / 1024)} KB · {f.uploaderName} · {f.conversationTitle}
            </p>
            <div className={styles.row}>
              <a href={`/api/v1/chat/files/${f.id}/download`} className={styles.miniBtn}>
                Download
              </a>
              <button
                type="button"
                className={styles.miniBtn}
                onClick={() => onOpen(f.conversationId)}
              >
                Open Thread
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ChatSavedAndSearchPanel({ onOpen }: { onOpen: (id: string) => void }) {
  const saved = useQuery({ queryKey: ['chat', 'saved'], queryFn: getSavedMessages });
  const [q, setQ] = useState('');
  const search = useQuery({
    queryKey: ['chat', 'search', q],
    queryFn: () => searchChatAll(q),
    enabled: q.trim().length >= 2,
  });

  return (
    <div className={styles.grid}>
      <section className={styles.pane}>
        <h2>Authorised Global Search</h2>
        <input
          className={styles.input}
          placeholder="Search messages, conversations or files (min 2 chars)…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {search.data?.messages.map((m) => (
          <div key={m.id} className={styles.box}>
            <strong>
              {m.senderName} in {m.conversationTitle}
            </strong>
            <p className={styles.muted}>{m.body}</p>
            <button
              type="button"
              className={styles.miniBtn}
              onClick={() => onOpen(m.conversationId)}
            >
              Jump to chat
            </button>
          </div>
        ))}
      </section>
      <section className={styles.pane}>
        <h2>Saved Messages</h2>
        {saved.data?.items.length === 0 && <p className={styles.muted}>No saved messages yet.</p>}
        {saved.data?.items.map((item) => (
          <div key={item.messageId} className={styles.box}>
            <strong>
              {item.senderName} · {item.conversationTitle}
            </strong>
            <p className={styles.muted}>{item.body}</p>
            <button
              type="button"
              className={styles.miniBtn}
              onClick={() => onOpen(item.conversationId)}
            >
              Open conversation
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}

export function ChatSettingsPanel() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['chat', 'settings'], queryFn: getChatSettings });
  const priv = useMutation({
    mutationFn: updateChatPrivacy,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['chat', 'settings'] }),
  });
  const notif = useMutation({
    mutationFn: updateChatNotifications,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['chat', 'settings'] }),
  });
  const unblock = useMutation({
    mutationFn: unblockChatUser,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['chat', 'settings'] }),
  });

  if (!q.data) return <section className={styles.pane}>Loading settings…</section>;

  return (
    <div className={styles.grid}>
      <section className={styles.pane}>
        <h2>Privacy Controls</h2>
        {(
          [
            ['showOnline', 'Show online status'],
            ['showLastSeen', 'Show last-seen timestamp'],
            ['sendReadReceipts', 'Send read receipts'],
            ['sendTypingIndicators', 'Send typing indicators'],
            ['allowMessageRequests', 'Allow message requests'],
            ['allowGroupInvites', 'Allow group invitations'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className={styles.row}>
            <input
              type="checkbox"
              checked={q.data.privacy[key]}
              onChange={(e) => priv.mutate({ ...q.data.privacy, [key]: e.target.checked })}
            />
            <span>{label}</span>
          </label>
        ))}
      </section>
      <section className={styles.pane}>
        <h2>Notification Preferences</h2>
        {(
          [
            ['directMessages', 'Direct messages'],
            ['mentions', 'Mentions'],
            ['groupInvites', 'Group invitations'],
            ['workroomUpdates', 'Workroom updates'],
            ['channelPosts', 'Channel posts'],
            ['actionRequests', 'Action requests'],
            ['meetingReminders', 'Meeting reminders'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className={styles.row}>
            <input
              type="checkbox"
              checked={q.data.notifications[key]}
              onChange={(e) => notif.mutate({ ...q.data.notifications, [key]: e.target.checked })}
            />
            <span>{label}</span>
          </label>
        ))}
      </section>
      <section className={styles.pane}>
        <h2>Blocked Users</h2>
        {q.data.blockedUsers.length === 0 && <p className={styles.muted}>No blocked users.</p>}
        {q.data.blockedUsers.map((b) => (
          <div key={b.userId} className={styles.row}>
            <span>{b.displayName}</span>
            <Button variant="secondary" onClick={() => unblock.mutate(b.userId)}>
              Unblock
            </Button>
          </div>
        ))}
      </section>
    </div>
  );
}

export function ChatAdminModerationPanel() {
  const qc = useQueryClient();
  const overview = useQuery({
    queryKey: ['chat', 'admin-overview'],
    queryFn: getChatAdminOverview,
  });
  const reports = useQuery({ queryKey: ['chat', 'admin-reports'], queryFn: getChatReports });
  const mod = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) =>
      moderateChatReport(id, action, 'Reviewed by moderator.'),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['chat', 'admin-reports'] });
      void qc.invalidateQueries({ queryKey: ['chat', 'admin-overview'] });
    },
  });

  return (
    <div className={styles.contentCol}>
      {overview.data && (
        <section className={styles.pane}>
          <h2>U CHAT Administration (Aggregate Only)</h2>
          <p className={styles.muted}>{overview.data.privacyPolicyNote}</p>
          <div className={styles.grid}>
            <div className={styles.stat}>
              <span className={styles.muted}>Conversations</span>
              <span className={styles.statValue}>{overview.data.totalConversations}</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.muted}>Messages</span>
              <span className={styles.statValue}>{overview.data.totalMessages}</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.muted}>Open Reports</span>
              <span className={styles.statValue}>{overview.data.openReports}</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.muted}>Active Files</span>
              <span className={styles.statValue}>{overview.data.activeFiles}</span>
            </div>
          </div>
        </section>
      )}
      <section className={styles.pane}>
        <h2>Moderation Queue</h2>
        {reports.data?.items.length === 0 && <p className={styles.muted}>No reports in queue.</p>}
        {reports.data?.items.map((r) => (
          <div key={r.id} className={styles.box}>
            <div className={styles.row}>
              <span className={styles.badge}>{r.targetType}</span>
              <span className={styles.badge}>{r.status}</span>
              <strong>{r.reporterName}</strong>
            </div>
            <p>{r.reason}</p>
            {r.reportedExcerpt && <p className={styles.muted}>Excerpt: “{r.reportedExcerpt}”</p>}
            {r.status === 'OPEN' && (
              <div className={styles.row}>
                <Button onClick={() => mod.mutate({ id: r.id, action: 'MESSAGE_HIDDEN' })}>
                  Hide Message
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => mod.mutate({ id: r.id, action: 'DISMISSED' })}
                >
                  Dismiss
                </Button>
              </div>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
