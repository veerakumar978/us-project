import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '../../../design-system/Button';
import { Message } from '../../../design-system/Message';
import {
  deleteCollaboration,
  deleteSavedItem,
  expressInterest,
  getCollaboration,
  respondInterest,
  saveItem,
  updateCollaboration,
} from '../../../shared/api/connect';
import { ConnectShell } from '../components/ConnectShell';
import ui from '../connect.module.css';

export function CollabDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [message, setMessage] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const detail = useQuery({
    queryKey: ['connect', 'collaboration', id],
    queryFn: () => getCollaboration(id),
  });

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['connect', 'collaboration', id] });
    void client.invalidateQueries({ queryKey: ['connect', 'collaborations'] });
    void client.invalidateQueries({ queryKey: ['connect', 'saved'] });
  };

  const apply = useMutation({
    mutationFn: () => expressInterest(id, message.trim()),
    onSuccess: () => {
      setMessage('');
      setErr(null);
      refresh();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : 'Could not send interest.'),
  });
  const respond = useMutation({
    mutationFn: ({
      interestId,
      status,
    }: {
      interestId: string;
      status: 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN';
    }) => respondInterest(id, interestId, status),
    onSuccess: refresh,
  });
  const toggleStatus = useMutation({
    mutationFn: () =>
      updateCollaboration(id, { status: detail.data?.status === 'OPEN' ? 'CLOSED' : 'OPEN' }),
    onSuccess: refresh,
  });
  const save = useMutation({
    mutationFn: async () => {
      if (detail.data?.savedItemId) await deleteSavedItem(detail.data.savedItemId);
      else {
        await saveItem({
          itemType: 'COLLABORATION',
          targetId: id,
          title: detail.data?.title ?? 'Collaboration',
        });
      }
    },
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: () => deleteCollaboration(id),
    onSuccess: () => void navigate('/connect/collaboration'),
  });

  return (
    <ConnectShell
      title={detail.data?.title ?? 'Collaboration'}
      breadcrumbs={[
        { label: 'Collaboration', to: '/connect/collaboration' },
        { label: detail.data?.title ?? 'Details' },
      ]}
      primaryAction={
        detail.data && (
          <div className={ui.row}>
            <Button variant="secondary" onClick={() => save.mutate()}>
              <Bookmark
                size={15}
                fill={detail.data.savedItemId ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              {detail.data.savedItemId ? 'Saved' : 'Save'}
            </Button>
            {detail.data.isOwner && (
              <>
                <Button variant="secondary" onClick={() => toggleStatus.mutate()}>
                  {detail.data.status === 'OPEN' ? 'Close request' : 'Reopen'}
                </Button>
                <button
                  type="button"
                  className={ui.dangerBtn}
                  onClick={() => remove.mutate()}
                  aria-label="Delete collaboration"
                >
                  <Trash2 size={14} aria-hidden="true" /> Delete
                </button>
              </>
            )}
          </div>
        )
      }
    >
      {detail.isError && <Message tone="error" title="Collaboration request not found" />}

      {detail.data && (
        <div className={ui.stack}>
          <section className={ui.card}>
            <div className={ui.row}>
              <span className={`${ui.pill} ${ui.pillTeal}`}>{detail.data.category}</span>
              <span className={`${ui.pill} ${detail.data.status === 'OPEN' ? ui.pillSuccess : ''}`}>
                {detail.data.status}
              </span>
              <span className={ui.muted}>{detail.data.availabilityNote}</span>
            </div>
            <p>{detail.data.description}</p>
            <div className={ui.row}>
              {detail.data.skills.map((s) => (
                <span key={s.id} className={ui.pill}>
                  {s.name}
                </span>
              ))}
            </div>
            {detail.data.owner && (
              <p className={ui.muted}>
                Posted by{' '}
                <Link to={`/people/${detail.data.owner.id}`}>{detail.data.owner.displayName}</Link>
              </p>
            )}
          </section>

          {!detail.data.isOwner && detail.data.status === 'OPEN' && (
            <form
              className={ui.formPanel}
              onSubmit={(e) => {
                e.preventDefault();
                if (!message.trim()) {
                  setErr('Write a short message introducing how you can collaborate.');
                  return;
                }
                apply.mutate();
              }}
            >
              <h2>Express interest</h2>
              <p className={ui.muted}>Only the collaboration owner sees your message.</p>
              <div className={ui.formGrid}>
                <label>
                  Short note
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    maxLength={600}
                    placeholder="Share relevant experience and availability…"
                  />
                </label>
              </div>
              {err && <Message tone="error" title={err} />}
              <div>
                <Button type="submit" busy={apply.isPending}>
                  {detail.data.myInterestStatus === 'PENDING'
                    ? 'Update interest'
                    : 'Express interest'}
                </Button>
              </div>
            </form>
          )}

          <section className={ui.card}>
            <h2>
              {detail.data.isOwner
                ? `Interested people (${detail.data.interests.length})`
                : 'Your status'}
            </h2>
            {detail.data.interests.length === 0 && (
              <p className={ui.muted}>No interest requests yet.</p>
            )}
            {detail.data.interests.map((item) => (
              <div key={item.id} className={ui.personRow}>
                <div className={ui.personCopy}>
                  <strong>{item.person?.displayName ?? 'Member'}</strong>
                  <span>{item.message}</span>
                  <span className={ui.pill}>{item.status}</span>
                </div>
                <div className={ui.row}>
                  {detail.data.isOwner && item.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        className={ui.linkBtn}
                        onClick={() => respond.mutate({ interestId: item.id, status: 'ACCEPTED' })}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className={ui.dangerBtn}
                        onClick={() => respond.mutate({ interestId: item.id, status: 'DECLINED' })}
                      >
                        Decline
                      </button>
                    </>
                  )}
                  {!detail.data.isOwner && item.status === 'PENDING' && (
                    <button
                      type="button"
                      className={ui.dangerBtn}
                      onClick={() => respond.mutate({ interestId: item.id, status: 'WITHDRAWN' })}
                    >
                      Withdraw
                    </button>
                  )}
                </div>
              </div>
            ))}
          </section>
        </div>
      )}
    </ConnectShell>
  );
}
