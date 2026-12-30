import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Search, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { Button } from '../../../design-system/Button';
import { ButtonLink } from '../../../design-system/ButtonLink';
import { Message } from '../../../design-system/Message';
import { freelanceApi } from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import { FreelancerCard, ProjectCard, ServiceCard } from '../components/SharedPieces';
import styles from '../freelance.module.css';

export function MarketplaceHomePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');

  const categories = useQuery({
    queryKey: ['freelance', 'categories'],
    queryFn: freelanceApi.categories,
  });
  const freelancers = useQuery({
    queryKey: ['freelance', 'freelancers'],
    queryFn: () => freelanceApi.freelancers(),
  });
  const services = useQuery({
    queryKey: ['freelance', 'services'],
    queryFn: () => freelanceApi.services(),
  });
  const projects = useQuery({
    queryKey: ['freelance', 'projects'],
    queryFn: () => freelanceApi.projects(),
  });

  async function toggleSave(itemType: 'FREELANCER' | 'SERVICE' | 'PROJECT', targetId: string) {
    await freelanceApi.toggleSaved(itemType, targetId);
    void queryClient.invalidateQueries({ queryKey: ['freelance'] });
  }

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    navigate(
      query.trim()
        ? `/freelancing/services?q=${encodeURIComponent(query.trim())}`
        : '/freelancing/services',
    );
  }

  const failed = categories.isError || freelancers.isError || services.isError || projects.isError;

  return (
    <FreelanceShell
      title="Marketplace"
      subtitle="Fixed-price services and proposal-based projects powered by one shared Nova5 identity."
      primaryAction={
        <ButtonLink to="/freelancing/dashboard" variant="secondary">
          Open workspace
        </ButtonLink>
      }
      wide
    >
      <section className={styles.hero} aria-label="Find talent and services">
        <h2 className={styles.heroTitle}>Find the Right Talent. Get Your Work Done.</h2>
        <p className={styles.heroLead}>
          Discover skilled freelancers, compare transparent U Price Cards, or post a project and
          review proposals.
        </p>
        <form onSubmit={onSearch} className={styles.searchBar}>
          <div className={styles.searchInputWrap}>
            <Search size={17} className={styles.searchIcon} aria-hidden="true" />
            <input
              className={`${styles.input} ${styles.inputWithIcon}`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search services like React, UI/UX, or brand identity…"
              aria-label="Search marketplace services"
            />
          </div>
          <Button type="submit">Search services</Button>
          <ButtonLink to="/freelancing/freelancers" variant="secondary">
            Browse freelancers
          </ButtonLink>
        </form>
      </section>

      {failed && (
        <Message tone="error" title="Could not load part of the marketplace">
          Please refresh or try again in a moment.
        </Message>
      )}

      {categories.data && categories.data.items.length > 0 && (
        <section className={styles.stack} aria-labelledby="cat-heading">
          <div className={styles.sectionHead}>
            <h2 id="cat-heading">Popular categories</h2>
            <Link to="/freelancing/services" className={styles.sectionLink}>
              All services <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <div className={styles.row}>
            {categories.data.items.slice(0, 8).map((c) => (
              <Link
                key={c.id}
                to={`/freelancing/services?categoryId=${c.id}`}
                className={styles.categoryChip}
              >
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className={styles.stack} aria-labelledby="feat-services">
        <div className={styles.sectionHead}>
          <h2 id="feat-services">Popular services</h2>
          <Link to="/freelancing/services" className={styles.sectionLink}>
            Explore all <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        <div className={styles.grid}>
          {(services.data?.items ?? []).slice(0, 4).map((item) => (
            <ServiceCard
              key={item.id}
              item={item}
              onToggleSave={(id) => void toggleSave('SERVICE', id)}
            />
          ))}
        </div>
      </section>

      <section className={styles.stack} aria-labelledby="feat-freelancers">
        <div className={styles.sectionHead}>
          <h2 id="feat-freelancers">Featured freelancers</h2>
          <Link to="/freelancing/freelancers" className={styles.sectionLink}>
            Find freelancers <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        <div className={styles.grid}>
          {(freelancers.data?.items ?? []).slice(0, 4).map((item) => (
            <FreelancerCard
              key={item.id}
              item={item}
              onToggleSave={(id) => void toggleSave('FREELANCER', id)}
            />
          ))}
        </div>
      </section>

      <section className={styles.stack} aria-labelledby="latest-projects">
        <div className={styles.sectionHead}>
          <h2 id="latest-projects">Latest open projects</h2>
          <Link to="/freelancing/projects" className={styles.sectionLink}>
            Find projects <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        <div className={styles.grid}>
          {(projects.data?.items ?? []).slice(0, 4).map((item) => (
            <ProjectCard
              key={item.id}
              item={item}
              onToggleSave={(id) => void toggleSave('PROJECT', id)}
            />
          ))}
        </div>
      </section>

      <section className={styles.card} aria-labelledby="trust-heading">
        <div className={styles.row}>
          <ShieldCheck size={20} color="#1765e8" aria-hidden="true" />
          <h2 id="trust-heading">Honest POC boundaries</h2>
        </div>
        <p className={styles.muted}>
          Demo accounts, projects, and services are labeled clearly. Payments are simulated only (no
          money is moved), and verification badges are displayed strictly when backed by completed
          reviews.
        </p>
      </section>
    </FreelanceShell>
  );
}
