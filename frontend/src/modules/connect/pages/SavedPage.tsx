import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../../design-system/Button';
import { EmptyState } from '../../../design-system/EmptyState';
import { Message } from '../../../design-system/Message';
import {
  deleteSavedItem,
  getSavedItems,
  type SavedItem,
  type SavedItemType,
  saveItem,
} from '../../../shared/api/connect';
import { ConnectShell } from '../components/ConnectShell';
import ui from '../connect.module.css';

const FILTERS: [SavedItemType | 'ALL', string][] = [
  ['ALL', 'All'],
  ['POST', 'Posts'],
  ['CHALLENGE', 'Challenges'],
  ['COLLABORATION', 'Collaboration'],
  ['RESOURCE', 'Resources'],
  ['EXTERNAL_LINK', 'Links'],
];

export function SavedPage() {
  const client = useQueryClient();
  const [filter, setFilter] = useState<SavedItemType | 'ALL'>('ALL');
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const saved = useQuery({
    queryKey: ['connect', 'saved', filter],
    queryFn: () => getSavedItems(filter === 'ALL' ? undefined : filter),
  });

  const refresh = () => void client.invalidateQueries({ queryKey: ['connect', 'saved'] });
  const remove = useMutation({ mutationFn: deleteSavedItem, onSuccess: refresh });
  const create = useMutation({
    mutationFn: () =>
      saveItem({
        itemType: 'EXTERNAL_LINK',
        title: title.trim(),
        externalUrl: url.trim(),
        note: note.trim() || null,
      }),
    onSuccess: () => {
      setTitle('');
      setUrl('');
      setNote('');
      setErr(null);
      setAdding(false);
      refresh();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : 'Could not save link.'),
  });

  const linkOf = (item: SavedItem) => {
    if (item.itemType === 'POST' && item.targetId) return `/connect/posts/${item.targetId}`;
    if (item.itemType === 'CHALLENGE' && item.targetId)
      return `/connect/challenges/${item.targetId}`;
    if (item.itemType === 'COLLABORATION' && item.targetId) {
      return `/connect/collaboration/${item.targetId}`;
    }
    return null;
  };

  return (
    <ConnectShell
      title="Saved"
      subtitle="One calm place for posts, challenges, collaborations, and useful links."
      primaryAction={
        <Button onClick={() => setAdding((v) => !v)}>
          <Plus size={16} aria-hidden="true" />
          Add link
        </Button>
      }
    >
      {adding && (
        <form
          className={ui.formPanel}
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim() || !url.trim().startsWith('https://')) {
              setErr('Enter a title and a valid https:// URL.');
              return;
            }
            create.mutate();
          }}
        >
          <h2>Save an external link</h2>
          <div className={ui.formGrid}>
            <label>
              Title
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} />
            </label>
            <label>
              URL (https://)
              <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} />
            </label>
            <label>
              Note (optional)
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} />
            </label>
          </div>
          {err && <Message tone="error" title={err} />}
          <div className={ui.row}>
            <Button type="submit" busy={create.isPending}>
              Save link
            </Button>
            <Button variant="secondary" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className={ui.tabs} role="tablist" aria-label="Saved categories">
        {FILTERS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={filter === id}
            className={`${ui.tab} ${filter === id ? ui.tabActive : ''}`}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {saved.data && saved.data.items.length === 0 && (
        <EmptyState
          title="Nothing saved here yet"
          description="Save posts from the Home Feed, bookmark challenges, or add useful links above."
        />
      )}

      <div className={ui.stack}>
        {saved.data?.items.map((item) => {
          const internal = linkOf(item);
          return (
            <div key={item.id} className={ui.personRow}>
              <div className={ui.personCopy}>
                <div className={ui.row}>
                  <span className={`${ui.pill} ${ui.pillTeal}`}>
                    {item.itemType.replace('_', ' ')}
                  </span>
                </div>
                {internal ? (
                  <Link to={internal} className={ui.cardTitle}>
                    {item.title}
                  </Link>
                ) : (
                  <strong>{item.title}</strong>
                )}
                {item.note && <span>{item.note}</span>}
              </div>
              <div className={ui.row}>
                {item.externalUrl && (
                  <a
                    href={item.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={ui.linkBtn}
                  >
                    Open <ExternalLink size={13} aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  className={ui.dangerBtn}
                  aria-label="Remove saved item"
                  onClick={() => remove.mutate(item.id)}
                >
                  <Trash2 size={14} aria-hidden="true" /> Remove
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ConnectShell>
  );
}
