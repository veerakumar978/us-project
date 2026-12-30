import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  createActionMessage,
  createChatSpace,
  createWorkroomTask,
  deleteMessage,
  emitTyping,
  getChatDirectory,
  getChatHome,
  getConversationDetail,
  getMessages,
  listConversations,
  markConversationRead,
  respondActionMessage,
  respondChatRequest,
  sendMessage,
  startCallSession,
  startDirectChat,
  toggleMessagePin,
  toggleMessageReaction,
  toggleMessageSave,
  updateConversationPrefs,
  updateWorkroomTask,
  uploadChatFile,
  votePoll,
} from '../../../shared/api/chat';
import { Button } from '../../../design-system/Button';
import { ChatIcon } from '../../../design-system/Icons';
import { useAccount } from '../../identity';
import styles from '../components/Chat.module.css';
import {
  ChatAdminModerationPanel,
  ChatChannelsPanel,
  ChatMeetingsAndCallsPanel,
  ChatSavedAndSearchPanel,
  ChatSettingsPanel,
  ChatVaultPanel,
} from './ChatSecondaryPages';

type TabKey = 'inbox' | 'home' | 'channels' | 'meetings' | 'vault' | 'saved' | 'settings' | 'admin';

export function UChatPage() {
  const account = useAccount();
  const qc = useQueryClient();
  const [searchParams] = useSearchParams();
  const ctxType = searchParams.get('context');
  const ctxTitle = searchParams.get('title');
  const ctxPeer = searchParams.get('peer');
  const autoOpenedPeerRef = useRef<string | null>(null);
  const isMod =
    account.permissions.includes('CHAT_MODERATE') || account.permissions.includes('CHAT_ADMIN');

  const [tab, setTab] = useState<TabKey>('inbox');
  const [inboxFilter, setInboxFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState<string>('');
  const [draft, setDraft] = useState('');
  const [newSpaceTitle, setNewSpaceTitle] = useState('');
  const [newSpaceKind, setNewSpaceKind] = useState<'GROUP' | 'WORKROOM' | 'CHANNEL'>('GROUP');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newActionTitle, setNewActionTitle] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState('Live (Sync)');
  const [typingUser, setTypingUser] = useState<string | null>(null);

  const home = useQuery({ queryKey: ['chat', 'home'], queryFn: getChatHome });
  const convs = useQuery({
    queryKey: ['chat', 'convs', inboxFilter],
    queryFn: () => listConversations({ filter: inboxFilter }),
  });
  const directory = useQuery({ queryKey: ['chat', 'dir'], queryFn: () => getChatDirectory() });

  // Auto-open or create the direct conversation when launched from a Job (recruiter) or Project (client)
  useEffect(() => {
    if (!ctxPeer || ctxPeer === account.id || autoOpenedPeerRef.current === ctxPeer) return;
    autoOpenedPeerRef.current = ctxPeer;
    void startDirectChat(ctxPeer)
      .then((res) => {
        setSelectedId(res.id);
        setTab('inbox');
        void qc.invalidateQueries({ queryKey: ['chat', 'convs'] });
        void qc.invalidateQueries({ queryKey: ['chat', 'msgs', res.id] });
      })
      .catch(() => {
        autoOpenedPeerRef.current = null;
      });
  }, [ctxPeer, account.id, qc]);

  const activeId = selectedId || convs.data?.items[0]?.id || '';
  const activeIdRef = useRef(activeId);
  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);
  const detail = useQuery({
    queryKey: ['chat', 'conv', activeId],
    queryFn: () => getConversationDetail(activeId),
    enabled: Boolean(activeId),
  });
  const messages = useQuery({
    queryKey: ['chat', 'msgs', activeId],
    queryFn: () => getMessages(activeId),
    enabled: Boolean(activeId),
  });

  // Live authenticated SSE realtime stream with automatic fast fallback to polling on buffered proxies
  useEffect(() => {
    if (typeof EventSource === 'undefined') {
      return;
    }
    let typingTimer: number | undefined;
    let pollTimer: number | undefined;
    let sseConnected = false;
    const startPolling = () => {
      if (pollTimer) return;
      setLiveStatus('Live (Sync)');
      pollTimer = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          void qc.invalidateQueries({ queryKey: ['chat', 'convs'] });
          if (activeIdRef.current) {
            void qc.invalidateQueries({ queryKey: ['chat', 'msgs', activeIdRef.current] });
          }
        }
      }, 6000);
    };
    const fallbackTimer = window.setTimeout(() => {
      if (!sseConnected) startPolling();
    }, 3500);

    const es = new EventSource('/api/v1/chat/events', { withCredentials: true });
    es.addEventListener('connected', () => {
      sseConnected = true;
      window.clearTimeout(fallbackTimer);
      if (pollTimer) {
        window.clearInterval(pollTimer);
        pollTimer = undefined;
      }
      setLiveStatus('Live (SSE)');
    });
    es.addEventListener('message.created', () => {
      void qc.invalidateQueries({ queryKey: ['chat', 'msgs'] });
      void qc.invalidateQueries({ queryKey: ['chat', 'convs'] });
      void qc.invalidateQueries({ queryKey: ['chat', 'home'] });
    });
    es.addEventListener(
      'message.updated',
      () => void qc.invalidateQueries({ queryKey: ['chat', 'msgs'] }),
    );
    es.addEventListener(
      'message.deleted',
      () => void qc.invalidateQueries({ queryKey: ['chat', 'msgs'] }),
    );
    es.addEventListener(
      'message.reaction',
      () => void qc.invalidateQueries({ queryKey: ['chat', 'msgs'] }),
    );
    es.addEventListener('typing', (ev) => {
      try {
        const payload = JSON.parse((ev as MessageEvent<string>).data) as { conversationId: string };
        if (payload.conversationId === activeIdRef.current) {
          setTypingUser('Someone is typing…');
          if (typingTimer) window.clearTimeout(typingTimer);
          typingTimer = window.setTimeout(() => setTypingUser(null), 2500);
        }
      } catch {
        // ignore malformed event
      }
    });
    es.addEventListener('call.invite', () =>
      setNotice('Incoming call signal received in Calls & Meetings.'),
    );
    es.onerror = () => startPolling();
    return () => {
      window.clearTimeout(fallbackTimer);
      if (pollTimer) window.clearInterval(pollTimer);
      if (typingTimer) window.clearTimeout(typingTimer);
      es.close();
    };
  }, [qc]);

  const sendMut = useMutation({
    mutationFn: () =>
      sendMessage(activeId, {
        clientId: `web-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        body: draft,
      }),
    onSuccess: () => {
      setDraft('');
      void qc.invalidateQueries({ queryKey: ['chat', 'msgs', activeId] });
      void qc.invalidateQueries({ queryKey: ['chat', 'convs'] });
    },
  });

  const createSpace = useMutation({
    mutationFn: () => createChatSpace({ kind: newSpaceKind, title: newSpaceTitle }),
    onSuccess: (res) => {
      setNewSpaceTitle('');
      setSelectedId(res.id);
      void qc.invalidateQueries({ queryKey: ['chat'] });
    },
  });

  const directMut = useMutation({
    mutationFn: startDirectChat,
    onSuccess: (res) => {
      setSelectedId(res.id);
      setTab('inbox');
      void qc.invalidateQueries({ queryKey: ['chat'] });
    },
  });

  const reqMut = useMutation({
    mutationFn: ({ id, d }: { id: string; d: 'ACCEPTED' | 'DECLINED' }) =>
      respondChatRequest(id, d),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['chat'] }),
  });

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeId) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result ?? '');
      const base64 = res.includes(',') ? (res.split(',')[1] ?? '') : res;
      uploadChatFile(activeId, {
        fileName: file.name,
        mimeType: file.type || 'text/plain',
        contentBase64: base64,
      })
        .then(() => {
          setNotice(`Uploaded ${file.name}`);
          void qc.invalidateQueries({ queryKey: ['chat', 'msgs', activeId] });
          void qc.invalidateQueries({ queryKey: ['chat', 'conv', activeId] });
        })
        .catch((err: Error) => setNotice(err.message));
    };
    reader.readAsDataURL(file);
  };

  const openThread = (id: string) => {
    setSelectedId(id);
    setTab('inbox');
    void markConversationRead(id).catch(() => undefined);
  };

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'inbox', label: 'Inbox & Threads' },
    { key: 'home', label: 'Home' },
    { key: 'channels', label: 'Channels' },
    { key: 'meetings', label: 'Calls & Meetings' },
    { key: 'vault', label: 'File Vault' },
    { key: 'saved', label: 'Saved & Search' },
    { key: 'settings', label: 'Settings' },
    ...(isMod ? [{ key: 'admin' as TabKey, label: 'Moderation' }] : []),
  ];

  return (
    <div className={styles.shell}>
      <title>U CHAT – Unified Communication</title>

      <aside className={styles.rail} aria-label="U CHAT sidebar">
        <div className={styles.railHead}>
          <span className={styles.iconBadge}>
            <ChatIcon width={19} height={19} />
          </span>
          <div className={styles.railTitle}>
            <span className={styles.moduleName}>U CHAT</span>
            <span className={styles.moduleCat}>Messaging · Zero AI</span>
          </div>
        </div>
        <nav className={styles.nav} aria-label="U CHAT navigation">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`${styles.navBtn} ${tab === t.key ? styles.navActive : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </aside>

      <div className={styles.contentCol}>
        <header className={styles.pageHead}>
          <div>
            <h1 className={styles.title}>Unified Communication Workspace</h1>
            <p className={styles.muted}>Connect. Communicate. Collaborate. Complete. · Zero AI</p>
          </div>
          <span
            className={`${styles.badge} ${liveStatus.includes('Live') ? styles.badgeOk : styles.badgeWarn}`}
          >
            {liveStatus}
          </span>
        </header>

        <div className={styles.mobileTabs} role="group" aria-label="U CHAT sections">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`${styles.navBtn} ${tab === t.key ? styles.navActive : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {(ctxType || ctxTitle) && (
          <div className={styles.box}>
            <div className={styles.row} style={{ justifyContent: 'space-between' }}>
              <span>
                <strong>Linked from {ctxType ?? 'workspace'}:</strong>{' '}
                {ctxTitle ?? 'Select a conversation below or start a new chat in the directory.'}
              </span>
              <Button
                variant="secondary"
                onClick={() => {
                  setDraft(
                    ctxTitle
                      ? `Hi! Reaching out about: ${ctxTitle}.`
                      : `Hi! Reaching out regarding this ${ctxType?.toLowerCase() ?? 'item'}.`,
                  );
                  setTab('inbox');
                }}
              >
                Prefill message
              </Button>
            </div>
          </div>
        )}

        {notice && (
          <div className={styles.box}>
            <div className={styles.row}>
              <span>{notice}</span>
              <button type="button" className={styles.miniBtn} onClick={() => setNotice(null)}>
                Dismiss
              </button>
            </div>
          </div>
        )}

        {tab === 'home' && home.data && (
          <div className={styles.contentCol}>
            <div className={styles.grid}>
              <div className={styles.stat}>
                <span className={styles.muted}>Conversations</span>
                <span className={styles.statValue}>{home.data.counts.totalConversations}</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.muted}>Unread</span>
                <span className={styles.statValue}>{home.data.counts.unreadConversations}</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.muted}>Workrooms</span>
                <span className={styles.statValue}>{home.data.counts.workrooms}</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.muted}>Pending Actions</span>
                <span className={styles.statValue}>{home.data.counts.pendingActions}</span>
              </div>
            </div>
            <section className={styles.pane}>
              <h2>Integration & Capability Boundaries</h2>
              <div className={styles.grid}>
                {home.data.integrations.map((i) => (
                  <div key={i.module} className={styles.box}>
                    <div className={styles.row}>
                      <strong>{i.module}</strong>
                      <span
                        className={`${styles.badge} ${i.connected ? styles.badgeOk : styles.badgeWarn}`}
                      >
                        {i.mode}
                      </span>
                    </div>
                    <p className={styles.muted}>{i.note}</p>
                  </div>
                ))}
              </div>
            </section>
            <section className={styles.pane}>
              <h2>Start Direct Chat (Verified Directory)</h2>
              <div className={styles.grid}>
                {directory.data?.items.map((p) => (
                  <div key={p.userId} className={styles.box}>
                    <strong>{p.displayName}</strong>
                    <p className={styles.muted}>{p.headline ?? 'Platform Member'}</p>
                    <div className={styles.row}>
                      {p.badges.map((b) => (
                        <span key={b} className={styles.badge}>
                          {b}
                        </span>
                      ))}
                    </div>
                    <Button variant="secondary" onClick={() => directMut.mutate(p.userId)}>
                      Message
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {tab === 'inbox' && (
          <div className={styles.workspace}>
            {/* Column 1: Priority Inbox & Spaces */}
            <aside className={styles.pane}>
              <div className={styles.row}>
                <select
                  className={styles.select}
                  aria-label="Priority inbox filter"
                  value={inboxFilter}
                  onChange={(e) => setInboxFilter(e.target.value)}
                >
                  {[
                    'ALL',
                    'UNREAD',
                    'IMPORTANT',
                    'STARRED',
                    'PERSONAL',
                    'PROFESSIONAL',
                    'WORKROOM',
                    'ARCHIVED',
                  ].map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <form
                className={styles.box}
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  if (newSpaceTitle.trim()) createSpace.mutate();
                }}
              >
                <input
                  className={styles.input}
                  placeholder="New group / workroom / channel…"
                  value={newSpaceTitle}
                  onChange={(e) => setNewSpaceTitle(e.target.value)}
                />
                <div className={styles.row}>
                  <select
                    className={styles.select}
                    value={newSpaceKind}
                    onChange={(e) =>
                      setNewSpaceKind(e.target.value as 'GROUP' | 'WORKROOM' | 'CHANNEL')
                    }
                  >
                    <option value="GROUP">Group</option>
                    <option value="WORKROOM">Workroom</option>
                    <option value="CHANNEL">Channel</option>
                  </select>
                  <Button type="submit" variant="secondary">
                    Create
                  </Button>
                </div>
              </form>

              {convs.data?.requests && convs.data.requests.length > 0 && (
                <div className={styles.box}>
                  <strong>Message Requests ({convs.data.requests.length})</strong>
                  {convs.data.requests.map((r) => (
                    <div key={r.id} className={styles.row}>
                      <span>{r.title}</span>
                      <button
                        type="button"
                        className={styles.miniBtn}
                        onClick={() => reqMut.mutate({ id: r.id, d: 'ACCEPTED' })}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className={styles.miniBtn}
                        onClick={() => reqMut.mutate({ id: r.id, d: 'DECLINED' })}
                      >
                        Decline
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <ul className={styles.list}>
                {convs.data?.items.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      className={`${styles.convItem} ${c.id === activeId ? styles.convSelected : ''}`}
                      onClick={() => openThread(c.id)}
                    >
                      <div className={styles.row}>
                        <strong>{c.title}</strong>
                        <span className={styles.badge}>{c.kind}</span>
                        {c.unreadCount > 0 && (
                          <span className={`${styles.badge} ${styles.badgeOk}`}>
                            {c.unreadCount}
                          </span>
                        )}
                      </div>
                      {c.context && (
                        <span className={styles.muted}>Linked: {c.context.module}</span>
                      )}
                      <span className={styles.muted}>
                        {c.lastMessagePreview ?? 'No messages yet.'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </aside>

            {/* Column 2: Active Message Thread */}
            <main className={styles.pane}>
              {!activeId ? (
                <p className={styles.muted}>
                  Select or create a conversation to start communicating.
                </p>
              ) : (
                <>
                  <div className={styles.top}>
                    <div>
                      <h2 style={{ margin: 0 }}>{detail.data?.title ?? 'Direct Message'}</h2>
                      {detail.data?.description && (
                        <p className={styles.muted}>{detail.data.description}</p>
                      )}
                    </div>
                    <div className={styles.row}>
                      <button
                        type="button"
                        className={styles.miniBtn}
                        onClick={() =>
                          startCallSession(activeId, 'AUDIO').then((r) => setNotice(r.mediaNotice))
                        }
                      >
                        Audio Call
                      </button>
                      <button
                        type="button"
                        className={styles.miniBtn}
                        onClick={() =>
                          updateConversationPrefs(activeId, {
                            isImportant: !detail.data?.myPrefs.isImportant,
                          }).then(() => void qc.invalidateQueries({ queryKey: ['chat'] }))
                        }
                      >
                        {detail.data?.myPrefs.isImportant ? 'Unmark Important' : 'Important'}
                      </button>
                      <button
                        type="button"
                        className={styles.miniBtn}
                        onClick={() =>
                          updateConversationPrefs(activeId, {
                            isStarred: !detail.data?.myPrefs.isStarred,
                          }).then(() => void qc.invalidateQueries({ queryKey: ['chat'] }))
                        }
                      >
                        {detail.data?.myPrefs.isStarred ? 'Unstar' : 'Star'}
                      </button>
                    </div>
                  </div>

                  <div className={styles.messages}>
                    {messages.data?.items.map((m) => (
                      <article
                        key={m.id}
                        className={`${styles.bubble} ${m.senderId === account.id ? styles.bubbleMine : ''}`}
                      >
                        <div className={styles.row}>
                          <strong>{m.senderName}</strong>
                          <span className={styles.muted}>
                            {new Date(m.createdAt).toLocaleTimeString()}
                          </span>
                          {m.editedAt && <span className={styles.badge}>Edited</span>}
                          {m.pinned && <span className={styles.badge}>Pinned</span>}
                          {m.messageType !== 'TEXT' && (
                            <span className={styles.badge}>{m.messageType}</span>
                          )}
                        </div>
                        {m.deleted ? (
                          <p className={styles.muted}>
                            <em>Message deleted</em>
                          </p>
                        ) : (
                          <p style={{ margin: 0 }}>{m.body}</p>
                        )}
                        {m.attachments.map((a) => (
                          <a
                            key={a.id}
                            href={`/api/v1/chat/files/${a.id}/download`}
                            className={styles.miniBtn}
                          >
                            📎 {a.originalName}
                          </a>
                        ))}
                        {!m.deleted && (
                          <div className={styles.row}>
                            {m.reactions.map((rx) => (
                              <button
                                key={rx.emoji}
                                type="button"
                                className={styles.miniBtn}
                                onClick={() =>
                                  toggleMessageReaction(m.id, rx.emoji).then(
                                    () =>
                                      void qc.invalidateQueries({
                                        queryKey: ['chat', 'msgs', activeId],
                                      }),
                                  )
                                }
                              >
                                {rx.emoji} {rx.count}
                              </button>
                            ))}
                            <button
                              type="button"
                              className={styles.miniBtn}
                              onClick={() =>
                                toggleMessageReaction(m.id, '👍').then(
                                  () =>
                                    void qc.invalidateQueries({
                                      queryKey: ['chat', 'msgs', activeId],
                                    }),
                                )
                              }
                            >
                              +👍
                            </button>
                            <button
                              type="button"
                              className={styles.miniBtn}
                              onClick={() =>
                                toggleMessagePin(m.id).then(
                                  () => void qc.invalidateQueries({ queryKey: ['chat'] }),
                                )
                              }
                            >
                              Pin
                            </button>
                            <button
                              type="button"
                              className={styles.miniBtn}
                              onClick={() =>
                                toggleMessageSave(m.id).then(
                                  () => void qc.invalidateQueries({ queryKey: ['chat', 'saved'] }),
                                )
                              }
                            >
                              Save
                            </button>
                            {m.senderId === account.id && (
                              <button
                                type="button"
                                className={styles.miniBtn}
                                onClick={() =>
                                  deleteMessage(m.id).then(
                                    () =>
                                      void qc.invalidateQueries({
                                        queryKey: ['chat', 'msgs', activeId],
                                      }),
                                  )
                                }
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        )}
                      </article>
                    ))}
                    {typingUser && <p className={styles.muted}>{typingUser}</p>}
                  </div>

                  <form
                    className={styles.row}
                    onSubmit={(e: FormEvent) => {
                      e.preventDefault();
                      if (draft.trim()) sendMut.mutate();
                    }}
                  >
                    <input
                      className={styles.input}
                      style={{ flex: 1 }}
                      placeholder="Write a message…"
                      value={draft}
                      onChange={(e) => {
                        setDraft(e.target.value);
                        void emitTyping(activeId).catch(() => undefined);
                      }}
                    />
                    <label className={styles.miniBtn} style={{ cursor: 'pointer' }}>
                      Attach
                      <input type="file" hidden onChange={handleFile} />
                    </label>
                    <Button type="submit" disabled={sendMut.isPending || !draft.trim()}>
                      Send
                    </Button>
                  </form>
                </>
              )}
            </main>

            {/* Column 3: Context-Aware Panel */}
            <aside className={styles.pane}>
              <h3>Context & Details</h3>
              {detail.data?.context && (
                <div className={styles.box}>
                  <span className={styles.badge}>{detail.data.context.module}</span>
                  <strong>{detail.data.context.title}</strong>
                  {detail.data.context.status && (
                    <p className={styles.muted}>Status: {detail.data.context.status}</p>
                  )}
                  {detail.data.context.url && (
                    <Link to={detail.data.context.url} className={styles.miniBtn}>
                      Open Source Record
                    </Link>
                  )}
                </div>
              )}

              {detail.data && (
                <div className={styles.box}>
                  <strong>Members ({detail.data.members.length})</strong>
                  {detail.data.members.map((m) => (
                    <div key={m.userId} className={styles.row}>
                      <span>{m.displayName}</span>
                      <span className={styles.badge}>{m.memberRole}</span>
                      {m.badges.map((b) => (
                        <span key={b} className={styles.badge}>
                          {b}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {detail.data?.kind === 'WORKROOM' && (
                <div className={styles.box}>
                  <strong>Workroom Tasks</strong>
                  {detail.data.tasks.map((t) => (
                    <div key={t.id} className={styles.row}>
                      <span>{t.title}</span>
                      <button
                        type="button"
                        className={styles.miniBtn}
                        onClick={() =>
                          updateWorkroomTask(
                            t.id,
                            t.status === 'COMPLETED' ? 'OPEN' : 'COMPLETED',
                          ).then(
                            () =>
                              void qc.invalidateQueries({ queryKey: ['chat', 'conv', activeId] }),
                          )
                        }
                      >
                        {t.status}
                      </button>
                    </div>
                  ))}
                  <div className={styles.row}>
                    <input
                      className={styles.input}
                      placeholder="New task"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                    />
                    <button
                      type="button"
                      className={styles.miniBtn}
                      onClick={() => {
                        if (!newTaskTitle.trim()) return;
                        createWorkroomTask(activeId, newTaskTitle).then(() => {
                          setNewTaskTitle('');
                          void qc.invalidateQueries({ queryKey: ['chat', 'conv', activeId] });
                        });
                      }}
                    >
                      Add
                    </button>
                  </div>
                </div>
              )}

              {detail.data?.polls.map((p) => (
                <div key={p.id} className={styles.box}>
                  <strong>Poll: {p.question}</strong>
                  {p.options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      className={styles.miniBtn}
                      onClick={() =>
                        votePoll(p.id, idx).then((r) =>
                          setNotice(`Vote recorded (${r.totalVotes} total).`),
                        )
                      }
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ))}

              {activeId && (
                <div className={styles.box}>
                  <strong>Action Messages</strong>
                  {detail.data?.actions.map((a) => (
                    <div key={a.id} className={styles.row}>
                      <span>
                        {a.title} ({a.status})
                      </span>
                      {a.status === 'PENDING' && (
                        <button
                          type="button"
                          className={styles.miniBtn}
                          onClick={() =>
                            respondActionMessage(a.id, 'ACCEPTED').then(
                              () =>
                                void qc.invalidateQueries({ queryKey: ['chat', 'conv', activeId] }),
                            )
                          }
                        >
                          Accept
                        </button>
                      )}
                    </div>
                  ))}
                  <div className={styles.row}>
                    <input
                      className={styles.input}
                      placeholder="Send approval/task…"
                      value={newActionTitle}
                      onChange={(e) => setNewActionTitle(e.target.value)}
                    />
                    <button
                      type="button"
                      className={styles.miniBtn}
                      onClick={() => {
                        if (!newActionTitle.trim()) return;
                        createActionMessage(activeId, {
                          actionType: 'APPROVAL',
                          title: newActionTitle,
                        }).then(() => {
                          setNewActionTitle('');
                          void qc.invalidateQueries({ queryKey: ['chat'] });
                        });
                      }}
                    >
                      Send
                    </button>
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}

        {tab === 'channels' && <ChatChannelsPanel onOpen={openThread} />}
        {tab === 'meetings' && <ChatMeetingsAndCallsPanel />}
        {tab === 'vault' && <ChatVaultPanel onOpen={openThread} />}
        {tab === 'saved' && <ChatSavedAndSearchPanel onOpen={openThread} />}
        {tab === 'settings' && <ChatSettingsPanel />}
        {tab === 'admin' && isMod && <ChatAdminModerationPanel />}
      </div>
    </div>
  );
}
