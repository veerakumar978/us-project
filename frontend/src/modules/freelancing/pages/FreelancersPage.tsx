import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Users } from 'lucide-react';
import { EmptyState } from '../../../design-system/EmptyState';
import { Message } from '../../../design-system/Message';
import { freelanceApi } from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import { FreelancerCard } from '../components/SharedPieces';
import styles from '../freelance.module.css';

export function FreelancersPage() {
  const queryClient = useQueryClient();
  const [q, setQ] = useState('');
  const [availability, setAvailability] = useState('');

  const list = useQuery({
    queryKey: ['freelance', 'freelancers', { q, availability }],
    queryFn: () =>
      freelanceApi.freelancers({ q: q || undefined, availability: availability || undefined }),
  });

  async function toggleSave(id: string) {
    await freelanceApi.toggleSaved('FREELANCER', id);
    void queryClient.invalidateQueries({ queryKey: ['freelance'] });
  }

  return (
    <FreelanceShell
      title="Find Freelancers"
      subtitle="Search by name, headline, or skill and filter by live U Available status."
      breadcrumbs={[{ label: 'U Freelancing', to: '/freelancing' }, { label: 'Find Freelancers' }]}
    >
      <div className={styles.card}>
        <div className={styles.filterRow}>
          <div className={styles.searchInputWrap}>
            <Search size={17} className={styles.searchIcon} aria-hidden="true" />
            <input
              className={`${styles.input} ${styles.inputWithIcon}`}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, skill, or headline…"
              aria-label="Search freelancers"
            />
          </div>
          <select
            className={`${styles.select} ${styles.filterSelect}`}
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            aria-label="Filter by availability"
          >
            <option value="">All availability</option>
            <option value="AVAILABLE">Available</option>
            <option value="BUSY">Busy</option>
            <option value="UNAVAILABLE">Unavailable</option>
          </select>
        </div>
      </div>

      {list.isError && <Message tone="error" title="Could not load freelancers" />}

      {list.data && list.data.items.length === 0 ? (
        <EmptyState
          icon={<Users size={24} aria-hidden="true" />}
          title="No matching freelancers"
          description="Try clearing your search or choosing a broader availability filter."
        />
      ) : (
        <div className={styles.grid}>
          {(list.data?.items ?? []).map((item) => (
            <FreelancerCard key={item.id} item={item} onToggleSave={(id) => void toggleSave(id)} />
          ))}
        </div>
      )}
    </FreelanceShell>
  );
}
