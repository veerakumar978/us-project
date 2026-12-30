import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Sparkles } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { EmptyState } from '../../../design-system/EmptyState';
import { Message } from '../../../design-system/Message';
import { freelanceApi } from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import { ServiceCard } from '../components/SharedPieces';
import styles from '../freelance.module.css';

export function ServicesPage() {
  const [params] = useSearchParams();
  const queryClient = useQueryClient();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [categoryId, setCategoryId] = useState(params.get('categoryId') ?? '');

  const categories = useQuery({
    queryKey: ['freelance', 'categories'],
    queryFn: freelanceApi.categories,
  });
  const services = useQuery({
    queryKey: ['freelance', 'services', { q, categoryId }],
    queryFn: () =>
      freelanceApi.services({
        q: q || undefined,
        categoryId: categoryId ? Number(categoryId) : undefined,
      }),
  });

  async function toggleSave(id: string) {
    await freelanceApi.toggleSaved('SERVICE', id);
    void queryClient.invalidateQueries({ queryKey: ['freelance'] });
  }

  return (
    <FreelanceShell
      title="Explore Services"
      subtitle="Browse fixed-price services with transparent Basic, Standard, and Premium U Price Cards."
      breadcrumbs={[{ label: 'U Freelancing', to: '/freelancing' }, { label: 'Explore Services' }]}
    >
      <div className={styles.card}>
        <div className={styles.filterRow}>
          <div className={styles.searchInputWrap}>
            <Search size={17} className={styles.searchIcon} aria-hidden="true" />
            <input
              className={`${styles.input} ${styles.inputWithIcon}`}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search services by title or keyword…"
              aria-label="Search services"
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
        </div>
      </div>

      {services.isError && <Message tone="error" title="Could not load services" />}

      {services.data && services.data.items.length === 0 ? (
        <EmptyState
          icon={<Sparkles size={24} aria-hidden="true" />}
          title="No services match your filters"
          description="Try another keyword or browse all categories."
        />
      ) : (
        <div className={styles.grid}>
          {(services.data?.items ?? []).map((item) => (
            <ServiceCard key={item.id} item={item} onToggleSave={(id) => void toggleSave(id)} />
          ))}
        </div>
      )}
    </FreelanceShell>
  );
}
