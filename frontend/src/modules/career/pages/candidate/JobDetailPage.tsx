import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Button } from '../../../../design-system/Button';
import { ButtonLink } from '../../../../design-system/ButtonLink';
import { Message } from '../../../../design-system/Message';
import { Skeleton } from '../../../../design-system/Skeleton';
import {
  applyToJob,
  getCareerDna,
  getJobDetail,
  getJobMatch,
  saveJob,
  submitModerationReport,
  unsaveJob,
} from '../../../../shared/api/career';
import { CareerShell } from '../../components/CareerShell';
import { formatDate, formatLocation, formatSalary, labelize } from '../../components/careerFormat';
import { careerStyles as ui, SectionCard, StatusBadge } from '../../components/CareerUi';

export function JobDetailPage() {
  const { jobId = '' } = useParams();
  const qc = useQueryClient();
  const [coverNote, setCoverNote] = useState('');
  const [selectedEvidence, setSelectedEvidence] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportDesc, setReportDesc] = useState('');
  const [reportReason, setReportReason] = useState('MISLEADING_INFO');
  const [reportMsg, setReportMsg] = useState('');

  const job = useQuery({
    queryKey: ['career', 'job', jobId],
    queryFn: () => getJobDetail(jobId),
    enabled: Boolean(jobId),
  });
  const match = useQuery({
    queryKey: ['career', 'match', jobId],
    queryFn: () => getJobMatch(jobId),
    enabled: Boolean(jobId),
  });
  const dna = useQuery({ queryKey: ['career', 'dna'], queryFn: getCareerDna });

  const saveMut = useMutation({
    mutationFn: async () => {
      if (job.data?.saved) await unsaveJob(jobId);
      else await saveJob(jobId);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'job', jobId] }),
  });

  const applyMut = useMutation({
    mutationFn: () =>
      applyToJob(jobId, {
        coverNote,
        skillEvidenceIds: selectedEvidence,
        projectEvidenceIds: selectedProjects,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['career', 'job', jobId] });
      void qc.invalidateQueries({ queryKey: ['career', 'applications'] });
      void qc.invalidateQueries({ queryKey: ['career', 'dashboard'] });
    },
  });

  const reportMut = useMutation({
    mutationFn: () =>
      submitModerationReport({
        targetType: 'JOB',
        targetId: jobId,
        reasonCode: reportReason,
        description: reportDesc,
      }),
    onSuccess: () => {
      setReportMsg('Report submitted to Platform Administration for review.');
      setReportDesc('');
      setReportOpen(false);
    },
  });

  const d = job.data;
  const allEvidence = (dna.data?.skills ?? []).flatMap((s) =>
    s.evidence.map((ev) => ({ ...ev, skillName: s.name })),
  );

  return (
    <CareerShell
      workspace="candidate"
      title={d ? d.title : 'Job Details'}
      subtitle={
        d
          ? `${d.employer.name} · ${formatLocation(d.location.city, d.location.state, d.workArrangement)}`
          : undefined
      }
      action={
        <ButtonLink to="/jobs/explore" variant="secondary">
          Back to Explore
        </ButtonLink>
      }
    >
      {job.isPending && <Skeleton height="16rem" rounded />}
      {job.isError && (
        <Message tone="error" title="Job unavailable">
          <p>{job.error.message}</p>
        </Message>
      )}

      {d && (
        <>
          <div className={ui.splitGrid}>
            <SectionCard
              title="Opportunity Overview"
              action={
                <div className={ui.row}>
                  {d.isDemo && <StatusBadge status="DEMO" label="Demo" tone="demo" />}
                  <Button variant="secondary" onClick={() => saveMut.mutate()}>
                    {d.saved ? 'Saved (Remove)' : 'Save'}
                  </Button>
                </div>
              }
            >
              <div className={ui.row}>
                <StatusBadge status="TYPE" label={labelize(d.employmentType)} tone="neutral" />
                <StatusBadge status="LEVEL" label={labelize(d.experienceLevel)} tone="neutral" />
                <StatusBadge status="OPP" label={labelize(d.opportunityType)} tone="info" />
                <strong>{formatSalary(d.salary)}</strong>
              </div>
              <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{d.description}</p>
              {d.responsibilities && (
                <div>
                  <h3 style={{ margin: '0.5rem 0 0.25rem' }}>Responsibilities</h3>
                  <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{d.responsibilities}</p>
                </div>
              )}
              {d.qualifications && (
                <div>
                  <h3 style={{ margin: '0.5rem 0 0.25rem' }}>Qualifications</h3>
                  <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{d.qualifications}</p>
                </div>
              )}
              {d.applicationInstructions && (
                <div>
                  <h3 style={{ margin: '0.5rem 0 0.25rem' }}>Application instructions</h3>
                  <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{d.applicationInstructions}</p>
                </div>
              )}
              {d.externalDestinationUrl && (
                <p className={ui.disclaimer}>
                  Formal contract / external destination:{' '}
                  <a href={d.externalDestinationUrl} target="_blank" rel="noopener noreferrer">
                    {d.externalDestinationUrl}
                  </a>
                </p>
              )}
            </SectionCard>

            <SectionCard
              title="Opportunity Trust"
              subtitle="Transparent verification facts — never a hidden numerical trust score"
            >
              <ul className={ui.listStack}>
                <li className={ui.row} style={{ justifyContent: 'space-between' }}>
                  <span>Job details status</span>
                  <StatusBadge status={d.trust.jobVerificationStatus} />
                </li>
                <li className={ui.row} style={{ justifyContent: 'space-between' }}>
                  <span>Employer identity</span>
                  <StatusBadge status={d.trust.employerIdentityStatus} />
                </li>
                <li className={ui.row} style={{ justifyContent: 'space-between' }}>
                  <span>Recruiter identity</span>
                  <StatusBadge status={d.trust.recruiterIdentityStatus} />
                </li>
                <li className={ui.row} style={{ justifyContent: 'space-between' }}>
                  <span>Posted</span>
                  <span>{formatDate(d.publishedAt)}</span>
                </li>
                <li className={ui.row} style={{ justifyContent: 'space-between' }}>
                  <span>Last employer confirmation</span>
                  <span>{formatDate(d.trust.lastEmployerConfirmation)}</span>
                </li>
                <li className={ui.row} style={{ justifyContent: 'space-between' }}>
                  <span>Openings</span>
                  <span>{d.openings}</span>
                </li>
                {d.employer.websiteUrl && (
                  <li className={ui.row} style={{ justifyContent: 'space-between' }}>
                    <span>Company website</span>
                    <a href={d.employer.websiteUrl} target="_blank" rel="noopener noreferrer">
                      Visit website
                    </a>
                  </li>
                )}
              </ul>
              <div className={ui.row}>
                <ButtonLink
                  to={`/chat?context=JOB&id=${encodeURIComponent(d.id)}&title=${encodeURIComponent(d.title)}${d.recruiterId ? `&peer=${encodeURIComponent(d.recruiterId)}` : ''}`}
                >
                  Message recruiter in U Chat
                </ButtonLink>
                <Button variant="secondary" onClick={() => setReportOpen((v) => !v)}>
                  Report listing
                </Button>
              </div>
              {reportMsg && (
                <Message tone="success" title="Report received">
                  <p>{reportMsg}</p>
                </Message>
              )}
              {reportOpen && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    reportMut.mutate();
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}
                >
                  <label className={ui.field}>
                    Reason
                    <select
                      className={ui.select}
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                    >
                      <option value="MISLEADING_INFO">Misleading information</option>
                      <option value="SCAM_SUSPECTED">Suspected scam</option>
                      <option value="DUPLICATE_SPAM">Duplicate / spam</option>
                      <option value="UNVERIFIED_CLAIM">Unverified claim</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </label>
                  <label className={ui.field}>
                    Details (min 10 chars)
                    <textarea
                      className={ui.textarea}
                      required
                      minLength={10}
                      value={reportDesc}
                      onChange={(e) => setReportDesc(e.target.value)}
                    />
                  </label>
                  {reportMut.isError && <p className={ui.muted}>{reportMut.error.message}</p>}
                  <Button type="submit" disabled={reportMut.isPending}>
                    Submit report
                  </Button>
                </form>
              )}
            </SectionCard>
          </div>

          {match.data && (
            <SectionCard
              title="Proof-to-Job Explanation"
              subtitle={`Engine: ${match.data.ruleVersion}`}
            >
              <p className={ui.disclaimer}>{match.data.disclaimer}</p>
              <div className={ui.statGrid}>
                <StatCardRow label="Supported" value={match.data.summary.supported} />
                <StatCardRow
                  label="Partially Supported"
                  value={match.data.summary.partiallySupported}
                />
                <StatCardRow label="Self-reported" value={match.data.summary.selfReported} />
                <StatCardRow
                  label="Missing / No Evidence"
                  value={match.data.summary.missing + match.data.summary.noEvidence}
                />
              </div>
              <div className={ui.tableWrap}>
                <table className={ui.table}>
                  <thead>
                    <tr>
                      <th>Requirement</th>
                      <th>Type</th>
                      <th>Support Status</th>
                      <th>Explanation</th>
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          )}

          <SectionCard title="Apply to this Position">
            {d.application ? (
              <Message
                tone="success"
                title={`Application submitted (${d.application.referenceCode})`}
              >
                <p>
                  Current status: <strong>{labelize(d.application.status)}</strong>.{' '}
                  <Link to={`/jobs/applications/${d.application.id}`}>
                    Track in Application Command Center
                  </Link>
                </p>
              </Message>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  applyMut.mutate();
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
              >
                <label className={ui.field}>
                  Cover note (optional)
                  <textarea
                    className={ui.textarea}
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder="Highlight relevant experience or evidence..."
                  />
                </label>

                {allEvidence.length > 0 && (
                  <fieldset
                    style={{
                      border: '1px solid rgba(18,35,61,0.14)',
                      borderRadius: 12,
                      padding: '0.85rem',
                    }}
                  >
                    <legend style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                      Share supporting skill evidence (snapshot saved with application)
                    </legend>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {allEvidence.map((ev) => (
                        <label key={ev.id} className={ui.row}>
                          <input
                            type="checkbox"
                            checked={selectedEvidence.includes(ev.id)}
                            onChange={(e) =>
                              setSelectedEvidence((prev) =>
                                e.target.checked
                                  ? [...prev, ev.id]
                                  : prev.filter((id) => id !== ev.id),
                              )
                            }
                          />
                          <span>
                            <strong>{ev.skillName}:</strong> {ev.title} ({labelize(ev.reviewStatus)}
                            )
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}

                {(dna.data?.projects ?? []).length > 0 && (
                  <fieldset
                    style={{
                      border: '1px solid rgba(18,35,61,0.14)',
                      borderRadius: 12,
                      padding: '0.85rem',
                    }}
                  >
                    <legend style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                      Share completed projects
                    </legend>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {(dna.data?.projects ?? []).map((p) => (
                        <label key={p.id} className={ui.row}>
                          <input
                            type="checkbox"
                            checked={selectedProjects.includes(p.id)}
                            onChange={(e) =>
                              setSelectedProjects((prev) =>
                                e.target.checked
                                  ? [...prev, p.id]
                                  : prev.filter((id) => id !== p.id),
                              )
                            }
                          />
                          <span>{p.title}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}

                {applyMut.isError && (
                  <Message tone="error" title="Could not submit application">
                    <p>{applyMut.error.message}</p>
                  </Message>
                )}
                <div className={ui.row}>
                  <Button type="submit" disabled={applyMut.isPending}>
                    {applyMut.isPending ? 'Submitting…' : 'Submit Application'}
                  </Button>
                  <Link to="/jobs/career-dna" className={ui.muted}>
                    Update Career DNA before applying
                  </Link>
                </div>
              </form>
            )}
          </SectionCard>
        </>
      )}
    </CareerShell>
  );
}

function StatCardRow({ label, value }: { label: string; value: number }) {
  return (
    <div className={ui.statCard}>
      <span className={ui.statLabel}>{label}</span>
      <strong className={ui.statValue}>{value}</strong>
    </div>
  );
}
