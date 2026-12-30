import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { EmptyState } from '../../../../design-system/EmptyState';
import { Message } from '../../../../design-system/Message';
import { Skeleton } from '../../../../design-system/Skeleton';
import { getJobMatch, searchJobs } from '../../../../shared/api/career';
import { CareerShell } from '../../components/CareerShell';
import { labelize } from '../../components/careerFormat';
import { careerStyles as ui, SectionCard, StatCard, StatusBadge } from '../../components/CareerUi';

export function ProofToJobPage() {
  const [selectedJobId, setSelectedJobId] = useState('');
  const jobs = useQuery({
    queryKey: ['career', 'jobs', 'all-for-match'],
    queryFn: () => searchJobs({ pageSize: '30' }),
  });

  const activeJobId = selectedJobId || jobs.data?.items[0]?.id || '';
  const match = useQuery({
    queryKey: ['career', 'match', activeJobId],
    queryFn: () => getJobMatch(activeJobId),
    enabled: Boolean(activeJobId),
  });

  return (
    <CareerShell
      workspace="candidate"
      title="Proof-to-Job Matching"
      subtitle="Explainable, rules-based comparison between job requirements and your Career DNA evidence."
    >
      <SectionCard title="Select a Role to Evaluate">
        {jobs.isPending && <Skeleton height="3rem" rounded />}
        {jobs.data && jobs.data.items.length === 0 && (
          <EmptyState
            title="No published jobs available"
            description="Once employers publish roles, evaluate your proof alignment here."
          />
        )}
        {jobs.data && jobs.data.items.length > 0 && (
          <div className={ui.row}>
            <select
              className={ui.select}
              aria-label="Choose a job"
              value={activeJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
            >
              {jobs.data.items.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} — {j.employer.name}
                </option>
              ))}
            </select>
            {activeJobId && (
              <Link to={`/jobs/explore/${activeJobId}`}>Open Job Details & Apply</Link>
            )}
          </div>
        )}
      </SectionCard>

      {match.isError && (
        <Message tone="error" title="Could not evaluate match">
          <p>{match.error.message}</p>
        </Message>
      )}

      {match.data && (
        <SectionCard
          title={`Evidence Breakdown: ${match.data.jobTitle}`}
          subtitle={`Engine version: ${match.data.ruleVersion}`}
        >
          <p className={ui.disclaimer}>{match.data.disclaimer}</p>
          <div className={ui.statGrid}>
            <StatCard label="Supported" value={match.data.summary.supported} />
            <StatCard label="Partially Supported" value={match.data.summary.partiallySupported} />
            <StatCard label="Self-Reported" value={match.data.summary.selfReported} />
            <StatCard label="No Evidence" value={match.data.summary.noEvidence} />
            <StatCard label="Missing" value={match.data.summary.missing} />
          </div>

          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Requirement</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Explanation</th>
                  <th>Linked Proof</th>
                </tr>
              </thead>
              <tbody>
                {match.data.requirements.map((r, i) => (
                  <tr key={`${r.label}-${i}`}>
                    <td>
                      <strong>{r.label}</strong>
                    </td>
                    <td>{labelize(r.requirementType)}</td>
                    <td>
                      <StatusBadge status={r.supportLevel} />
                    </td>
                    <td>{r.explanation}</td>
                    <td>
                      {r.evidenceRefs.length === 0 ? (
                        <span className={ui.muted}>None</span>
                      ) : (
                        <ul className={ui.listStack}>
                          {r.evidenceRefs.map((ref, idx) => (
                            <li key={idx}>
                              {ref.evidenceUrl ? (
                                <a href={ref.evidenceUrl} target="_blank" rel="noopener noreferrer">
                                  {ref.title}
                                </a>
                              ) : (
                                ref.title
                              )}{' '}
                              <StatusBadge status={ref.status} />
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}
    </CareerShell>
  );
}
