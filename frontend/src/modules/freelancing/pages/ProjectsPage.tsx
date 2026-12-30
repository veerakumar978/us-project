import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PlusCircle, Search, FolderKanban } from 'lucide-react';
import { ButtonLink } from '../../../design-system/ButtonLink';
import { EmptyState } from '../../../design-system/EmptyState';
import { Message } from '../../../design-system/Message';
import { useAccount } from '../../identity';
import { freelanceApi } from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import { ProjectCard } from '../components/SharedPieces';
import styles from '../freelance.module.css';

export function ProjectsPage() {
  const account = useAccount();
  const queryClient = useQueryClient();
  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [workMode, setWorkMode] = useState('');
  const isClient = account.roles.some((r) => r.code === 'CLIENT');

  const categories = useQuery({
    queryKey: ['freelance', 'categories'],
    queryFn: freelanceApi.categories,
  });
  const projects = useQuery({
    queryKey: ['freelance', 'projects', { q, categoryId, workMode }],
    queryFn: () =>
      freelanceApi.projects({
        q: q || undefined,
        categoryId: categoryId ? Number(categoryId) : undefined,
        workMode: workMode || undefined,
      }),
  });

  async function toggleSave(id: string) {
    await freelanceApi.toggleSaved('PROJECT', id);
    void queryClient.invalidateQueries({ queryKey: ['freelance'] });
  }

  return (
    <FreelanceShell
      title="Find Projects"
      subtitle="Browse open client briefs and submit focused proposals."
      breadcrumbs={[{ label: 'U Freelancing', to: '/freelancing' }, { label: 'Find Projects' }]}
      primaryAction={
        isClient ? (
          <ButtonLink to="/freelancing/projects/new">
            <PlusCircle size={16} aria-hidden="true" /> Post a project
          </ButtonLink>
        ) : undefined
      }
    >
      <div className={styles.card}>
        <div className={styles.filterRow}>
          <div className={styles.searchInputWrap}>
            <Search size={17} className={styles.searchIcon} aria-hidden="true" />
            <input
              className={`${styles.input} ${styles.inputWithIcon}`}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search projects by title or scope…"
              aria-label="Search projects"
            />
          </div>
          <select
            className={`${styles.select} ${styles.filterSelect}`}
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {(categories.data?.items ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            className={`${styles.select} ${styles.filterSelect}`}
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value)}
            aria-label="Filter by work mode"
          >
            <option value="">Any mode</option>
            <option value="REMOTE">Remote</option>
            <option value="HYBRID">Hybrid</option>
            <option value="ONSITE">Onsite</option>
          </select>
        </div>
      </div>

      {projects.isError && <Message tone="error" title="Could not load projects" />}

      {projects.data && projects.data.items.length === 0 ? (
        <EmptyState
          icon={<FolderKanban size={24} aria-hidden="true" />}
          title="No open projects match your filters"
          description="Check back soon or adjust your search criteria."
        />
      ) : (
        <div className={styles.grid}>
          {(projects.data?.items ?? []).map((item) => (
            <ProjectCard key={item.id} item={item} onToggleSave={(id) => void toggleSave(id)} />
          ))}
        </div>
      )}
    </FreelanceShell>
  );
}
