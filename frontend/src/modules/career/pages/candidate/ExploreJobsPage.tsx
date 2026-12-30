import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../../../design-system/Button';
import { ButtonLink } from '../../../../design-system/ButtonLink';
import { EmptyState } from '../../../../design-system/EmptyState';
import { Message } from '../../../../design-system/Message';
import { Skeleton } from '../../../../design-system/Skeleton';
import { getCategories, saveJob, searchJobs, unsaveJob } from '../../../../shared/api/career';
import { CareerShell } from '../../components/CareerShell';
import { formatDate, formatLocation, formatSalary, labelize } from '../../components/careerFormat';
import { careerStyles as ui, SectionCard, StatusBadge } from '../../components/CareerUi';

export function ExploreJobsPage() {
  const qc = useQueryClient();
  const [filters, setFilters] = useState({
    q: '',
    company: '',
    location: '',
    categoryId: '',
    employmentType: '',
    workArrangement: '',
    experienceLevel: '',
    opportunityType: '',
    salaryMin: '',
    sort: 'newest',
    page: '1',
  });
  const [applied, setApplied] = useState(filters);

  const cats = useQuery({ queryKey: ['career', 'categories'], queryFn: getCategories });
  const jobs = useQuery({
    queryKey: ['career', 'jobs', applied],
    queryFn: () => searchJobs(applied),
  });

  const toggleSave = useMutation({
    mutationFn: async ({ jobId, saved }: { jobId: string; saved: boolean }) => {
      if (saved) await unsaveJob(jobId);
      else await saveJob(jobId);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['career', 'jobs'] });
      void qc.invalidateQueries({ queryKey: ['career', 'saved'] });
    },
  });

  const totalPages = jobs.data ? Math.max(1, Math.ceil(jobs.data.total / jobs.data.pageSize)) : 1;

  return (
    <CareerShell
      workspace="candidate"
      title="Explore Jobs & Opportunities"
      subtitle="Search roles, internships, apprenticeships, contracts and mentorships with transparent verification facts."
    >
      <SectionCard title="Search & Filter">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setApplied({ ...filters, page: '1' });
          }}
        >
          <div className={ui.formGrid}>
            <label className={ui.field}>
              Role, title or keyword
              <input
                className={ui.input}
                value={filters.q}
                onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
                placeholder="e.g. React, Full Stack, Data"
              />
            </label>
            <label className={ui.field}>
              Company
              <input
                className={ui.input}
                value={filters.company}
                onChange={(e) => setFilters((f) => ({ ...f, company: e.target.value }))}
                placeholder="e.g. Northlake"
              />
            </label>
            <label className={ui.field}>
              Location
              <input
                className={ui.input}
                value={filters.location}
                onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))}
                placeholder="City or state (e.g. MN)"
              />
            </label>
            <label className={ui.field}>
              Category
              <select
                className={ui.select}
                value={filters.categoryId}
                onChange={(e) => setFilters((f) => ({ ...f, categoryId: e.target.value }))}
              >
                <option value="">All categories</option>
                {(cats.data?.items ?? []).map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={ui.field}>
              Employment type
              <select
                className={ui.select}
                value={filters.employmentType}
                onChange={(e) => setFilters((f) => ({ ...f, employmentType: e.target.value }))}
              >
                <option value="">Any type</option>
                <option value="FULL_TIME">Full-time</option>
                <option value="PART_TIME">Part-time</option>
                <option value="INTERNSHIP">Internship</option>
                <option value="APPRENTICESHIP">Apprenticeship</option>
                <option value="CONTRACT">Contract</option>
              </select>
            </label>
            <label className={ui.field}>
              Work arrangement
              <select
                className={ui.select}
                value={filters.workArrangement}
                onChange={(e) => setFilters((f) => ({ ...f, workArrangement: e.target.value }))}
              >
                <option value="">Any arrangement</option>
                <option value="REMOTE">Remote</option>
                <option value="HYBRID">Hybrid</option>
                <option value="ONSITE">On-site</option>
              </select>
            </label>
            <label className={ui.field}>
              Experience level
              <select
                className={ui.select}
                value={filters.experienceLevel}
                onChange={(e) => setFilters((f) => ({ ...f, experienceLevel: e.target.value }))}
              >
                <option value="">Any level</option>
                <option value="ENTRY">Entry-level</option>
                <option value="MID">Mid-level</option>
                <option value="SENIOR">Senior</option>
                <option value="LEAD">Lead</option>
              </select>
            </label>
            <label className={ui.field}>
              Opportunity type
              <select
                className={ui.select}
                value={filters.opportunityType}
                onChange={(e) => setFilters((f) => ({ ...f, opportunityType: e.target.value }))}
              >
                <option value="">All opportunities</option>
                <option value="FULL_TIME">Full-time job</option>
                <option value="PART_TIME">Part-time</option>
                <option value="INTERNSHIP">Internship</option>
                <option value="APPRENTICESHIP">Apprenticeship</option>
                <option value="CONTRACT">Contract</option>
                <option value="FREELANCE_LINK">Freelance project link</option>
                <option value="MENTORSHIP">Mentorship</option>
                <option value="COLLABORATION">Project collaboration</option>
              </select>
            </label>
            <label className={ui.field}>
              Min disclosed salary (USD)
              <input
                type="number"
                min="0"
                className={ui.input}
                value={filters.salaryMin}
                onChange={(e) => setFilters((f) => ({ ...f, salaryMin: e.target.value }))}
                placeholder="e.g. 80000"
              />
            </label>
            <label className={ui.field}>
              Sort by
              <select
                className={ui.select}
                value={filters.sort}
                onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value }))}
              >
                <option value="newest">Newest first</option>
                <option value="salary_desc">Highest salary</option>
                <option value="deadline">Upcoming deadline</option>
              </select>
            </label>
          </div>

          <div className={ui.row} style={{ marginTop: '1rem' }}>
            <Button type="submit">Apply filters</Button>
            <Button
              variant="secondary"
              onClick={() => {
                const reset = {
                  q: '',
                  company: '',
                  location: '',
                  categoryId: '',
                  employmentType: '',
                  workArrangement: '',
                  experienceLevel: '',
                  opportunityType: '',
                  salaryMin: '',
                  sort: 'newest',
                  page: '1',
                };
                setFilters(reset);
                setApplied(reset);
              }}
            >
              Clear filters
            </Button>
          </div>
        </form>
      </SectionCard>

      {jobs.isPending && <Skeleton height="14rem" rounded />}
      {jobs.isError && (
        <Message tone="error" title="Could not load jobs">
          <p>{jobs.error.message}</p>
        </Message>
      )}

      {jobs.data && (
        <SectionCard
          title={`Results (${jobs.data.total})`}
          subtitle={`Page ${jobs.data.page} of ${totalPages}`}
        >
          {jobs.data.items.length === 0 ? (
            <EmptyState
              title="No matching opportunities"
              description="Try broadening your keywords, clearing filters, or checking back later."
            />
          ) : (
            <ul className={ui.listStack}>
              {jobs.data.items.map((job) => (
                <li key={job.id} className={ui.itemBox}>
                  <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                    <div>
                      <h3 style={{ margin: 0 }}>
                        <Link to={`/jobs/explore/${job.id}`}>{job.title}</Link>
                      </h3>
                      <p className={ui.muted}>
                        {job.employer.name} ·{' '}
                        {formatLocation(job.location.city, job.location.state, job.workArrangement)}
                      </p>
                    </div>
                    <div className={ui.row}>
                      {job.isDemo && <StatusBadge status="DEMO" label="Demo" tone="demo" />}
                      <StatusBadge status={job.verificationStatus} />
                      <StatusBadge status={job.employer.verificationStatus} />
                    </div>
                  </div>

                  <div className={ui.row}>
                    <StatusBadge
                      status="INFO"
                      label={labelize(job.employmentType)}
                      tone="neutral"
                    />
                    <StatusBadge
                      status="INFO"
                      label={labelize(job.experienceLevel)}
                      tone="neutral"
                    />
                    <StatusBadge status="INFO" label={labelize(job.opportunityType)} tone="info" />
                    <span className={ui.muted}>
                      <strong>{formatSalary(job.salary)}</strong>
                    </span>
                    {job.publishedAt && (
                      <span className={ui.muted}>Posted {formatDate(job.publishedAt)}</span>
                    )}
                    {job.applicationDeadline && (
                      <span className={ui.muted}>
                        Deadline {formatDate(job.applicationDeadline)}
                      </span>
                    )}
                  </div>

                  {job.skills.length > 0 && (
                    <div className={ui.row}>
                      {job.skills.map((s) => (
                        <StatusBadge
                          key={s.id}
                          status="SKILL"
                          label={`${s.name}${s.requirementType === 'PREFERRED' ? ' (pref)' : ''}`}
                          tone={s.requirementType === 'REQUIRED' ? 'info' : 'neutral'}
                        />
                      ))}
                    </div>
                  )}

                  <div
                    className={ui.row}
                    style={{ justifyContent: 'flex-end', marginTop: '0.25rem' }}
                  >
                    <Button
                      variant="secondary"
                      onClick={() => toggleSave.mutate({ jobId: job.id, saved: job.saved })}
                    >
                      {job.saved ? 'Saved (Remove)' : 'Save'}
                    </Button>
                    <ButtonLink to={`/jobs/explore/${job.id}`}>
                      {job.applied ? 'View Application' : 'View Details & Apply'}
                    </ButtonLink>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {totalPages > 1 && (
            <div className={ui.row} style={{ justifyContent: 'center' }}>
              <Button
                variant="secondary"
                disabled={jobs.data.page <= 1}
                onClick={() => setApplied((a) => ({ ...a, page: String(jobs.data.page - 1) }))}
              >
                Previous
              </Button>
              <span className={ui.muted}>
                Page {jobs.data.page} of {totalPages}
              </span>
              <Button
                variant="secondary"
                disabled={jobs.data.page >= totalPages}
                onClick={() => setApplied((a) => ({ ...a, page: String(jobs.data.page + 1) }))}
              >
                Next
              </Button>
            </div>
          )}
        </SectionCard>
      )}
    </CareerShell>
  );
}
