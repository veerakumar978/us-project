import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '../../../../design-system/Button';
import { ButtonLink } from '../../../../design-system/ButtonLink';
import { EmptyState } from '../../../../design-system/EmptyState';
import { Message } from '../../../../design-system/Message';
import { Skeleton } from '../../../../design-system/Skeleton';
import {
  addEmployerMember,
  createEmployer,
  createEmployerJob,
  getCategories,
  getEmployerDashboard,
  getEmployerDetail,
  getEmployerJob,
  getEmployerJobs,
  getEmployerMembers,
  removeEmployerMember,
  transitionEmployerJob,
  updateEmployer,
  updateEmployerJob,
} from '../../../../shared/api/career';
import { getSkills } from '../../../../shared/api/identity';
import { CareerShell } from '../../components/CareerShell';
import { formatDate, formatDateTime, labelize } from '../../components/careerFormat';
import { careerStyles as ui, SectionCard, StatCard, StatusBadge } from '../../components/CareerUi';
import { useActiveEmployer } from './useActiveEmployer';

export function EmployerOrgPicker({
  employers,
  activeId,
  onChange,
}: {
  employers: { id: string; name: string }[];
  activeId: string;
  onChange: (id: string) => void;
}) {
  if (employers.length <= 1) return null;
  return (
    <select
      className={ui.select}
      aria-label="Select organization"
      value={activeId}
      onChange={(e) => onChange(e.target.value)}
    >
      {employers.map((e) => (
        <option key={e.id} value={e.id}>
          {e.name}
        </option>
      ))}
    </select>
  );
}

export function EmployerDashboardPage() {
  const { query, employers, active, select } = useActiveEmployer();
  const dash = useQuery({
    queryKey: ['career', 'emp-dash', active?.id],
    queryFn: () => getEmployerDashboard(active!.id),
    enabled: Boolean(active?.id),
  });

  return (
    <CareerShell
      workspace="employer"
      title={active ? active.name : 'Employer Dashboard'}
      subtitle="Live recruitment overview, active postings, pipeline counts and upcoming interviews."
      action={
        <div className={ui.row}>
          {active && (
            <EmployerOrgPicker employers={employers} activeId={active.id} onChange={select} />
          )}
          <ButtonLink to="/employer/jobs/new">Post a Job</ButtonLink>
        </div>
      }
    >
      {query.isPending && <Skeleton height="10rem" rounded />}
      {query.isError && (
        <Message tone="error" title="Employer access required">
          <p>{query.error.message}</p>
        </Message>
      )}
      {!query.isPending && !active && !query.isError && (
        <EmptyState
          title="No employer profile yet"
          description="Create your company profile to start posting opportunities."
          action={<ButtonLink to="/employer/company">Create Company Profile</ButtonLink>}
        />
      )}
      {dash.data && (
        <>
          <div className={ui.statGrid}>
            <StatCard
              label="Active Jobs"
              value={dash.data.jobs.active}
              hint={`${dash.data.jobs.draft} draft · ${dash.data.jobs.closed} closed`}
            />
            <StatCard
              label="Applications Received"
              value={dash.data.applications.total}
              hint={`${dash.data.applications.needingReview} requiring review`}
            />
            <StatCard label="Shortlisted" value={dash.data.applications.shortlisted} />
            <StatCard
              label="Upcoming Interviews"
              value={dash.data.upcomingInterviews.length}
              hint={`${dash.data.applications.selected} selected`}
            />
          </div>

          <div className={ui.splitGrid}>
            <SectionCard
              title="Upcoming Interviews"
              action={<Link to="/employer/interviews">Manage interviews</Link>}
            >
              {dash.data.upcomingInterviews.length === 0 ? (
                <p className={ui.muted}>No upcoming interviews scheduled.</p>
              ) : (
                <ul className={ui.listStack}>
                  {dash.data.upcomingInterviews.map((i) => (
                    <li key={i.id} className={ui.itemBox}>
                      <strong>
                        {i.title} — {i.candidateName}
                      </strong>
                      <p className={ui.muted}>
                        {i.jobTitle} · {labelize(i.mode)} · {formatDateTime(i.startsAt, i.timezone)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard
              title="Recent Hiring Activity"
              action={<Link to="/employer/pipeline">Open pipeline</Link>}
            >
              {dash.data.recentActivity.length === 0 ? (
                <p className={ui.muted}>No application events yet.</p>
              ) : (
                <ul className={ui.listStack}>
                  {dash.data.recentActivity.map((ev) => (
                    <li key={ev.id} className={ui.row} style={{ justifyContent: 'space-between' }}>
                      <span>
                        <strong>{ev.referenceCode}</strong> · {ev.jobTitle}
                      </span>
                      <div className={ui.row}>
                        <StatusBadge status={ev.newStatus} />
                        <span className={ui.muted}>{formatDate(ev.occurredAt)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        </>
      )}
    </CareerShell>
  );
}

export function EmployerCompanyPage() {
  const qc = useQueryClient();
  const { employers, active, select } = useActiveEmployer();
  const detail = useQuery({
    queryKey: ['career', 'emp-detail', active?.id],
    queryFn: () => getEmployerDetail(active!.id),
    enabled: Boolean(active?.id),
  });
  const members = useQuery({
    queryKey: ['career', 'emp-members', active?.id],
    queryFn: () => getEmployerMembers(active!.id),
    enabled: Boolean(active?.id),
  });

  const [form, setForm] = useState({
    name: '',
    industry: '',
    websiteUrl: '',
    city: '',
    state: '',
    description: '',
  });
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('RECRUITER');
  const [msg, setMsg] = useState('');

  const createMut = useMutation({
    mutationFn: () => createEmployer(form),
    onSuccess: (created) => {
      void qc.invalidateQueries({ queryKey: ['career', 'employers'] });
      select(created.id);
      setMsg('Company profile created (Verification Pending).');
    },
  });

  const updateMut = useMutation({
    mutationFn: () =>
      updateEmployer(active!.id, {
        name: form.name || detail.data?.name,
        industry: form.industry || detail.data?.industry,
        websiteUrl: form.websiteUrl || detail.data?.websiteUrl,
        city: form.city || detail.data?.city,
        state: form.state || detail.data?.state,
        description: form.description || detail.data?.description,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['career', 'emp-detail', active?.id] });
      setMsg('Company profile updated.');
    },
  });

  const addMemberMut = useMutation({
    mutationFn: () => addEmployerMember(active!.id, { email: memberEmail, orgRole: memberRole }),
    onSuccess: () => {
      setMemberEmail('');
      void qc.invalidateQueries({ queryKey: ['career', 'emp-members', active?.id] });
    },
  });

  const removeMemberMut = useMutation({
    mutationFn: (memberId: string) => removeEmployerMember(active!.id, memberId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'emp-members', active?.id] }),
  });

  return (
    <CareerShell
      workspace="employer"
      title="Company Profile & Recruiter Team"
      subtitle="Manage organization details, verification status and authorized hiring team members."
      action={
        active ? (
          <EmployerOrgPicker employers={employers} activeId={active.id} onChange={select} />
        ) : undefined
      }
    >
      {msg && (
        <Message tone="success" title="Saved">
          <p>{msg}</p>
        </Message>
      )}
      <SectionCard
        title={active ? `Edit ${detail.data?.name ?? active.name}` : 'Create Employer Organization'}
        action={detail.data ? <StatusBadge status={detail.data.verificationStatus} /> : undefined}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (active) updateMut.mutate();
            else createMut.mutate();
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
        >
          <div className={ui.formGrid}>
            <label className={ui.field}>
              Company name
              <input
                className={ui.input}
                defaultValue={detail.data?.name ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required={!active}
              />
            </label>
            <label className={ui.field}>
              Industry
              <input
                className={ui.input}
                defaultValue={detail.data?.industry ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, industry: e.target.value }))}
              />
            </label>
            <label className={ui.field}>
              Website (https://)
              <input
                type="url"
                className={ui.input}
                defaultValue={detail.data?.websiteUrl ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, websiteUrl: e.target.value }))}
              />
            </label>
            <label className={ui.field}>
              City
              <input
                className={ui.input}
                defaultValue={detail.data?.city ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              />
            </label>
            <label className={ui.field}>
              State (2 letters)
              <input
                maxLength={2}
                className={ui.input}
                defaultValue={detail.data?.state ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, state: e.target.value.toUpperCase() }))}
              />
            </label>
          </div>
          <label className={ui.field}>
            Description
            <textarea
              className={ui.textarea}
              defaultValue={detail.data?.description ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </label>
          <Button type="submit">{active ? 'Save Company Details' : 'Create Organization'}</Button>
        </form>
      </SectionCard>

      {active && (
        <SectionCard title="Authorized Team Members">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addMemberMut.mutate();
            }}
            className={ui.row}
          >
            <input
              type="email"
              required
              className={ui.input}
              placeholder="Existing platform user email"
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
            />
            <select
              className={ui.select}
              value={memberRole}
              onChange={(e) => setMemberRole(e.target.value)}
            >
              <option value="RECRUITER">Recruiter</option>
              <option value="HIRING_MANAGER">Hiring Manager</option>
              <option value="INTERVIEWER">Interviewer</option>
              <option value="ADMIN">Admin</option>
            </select>
            <Button type="submit">Add Member</Button>
          </form>
          {addMemberMut.isError && <p className={ui.muted}>{addMemberMut.error.message}</p>}
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Org Role</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {(members.data?.items ?? []).map((m) => (
                  <tr key={m.id}>
                    <td>
                      <strong>{m.displayName}</strong>
                    </td>
                    <td>{m.email}</td>
                    <td>
                      <StatusBadge status="ROLE" label={labelize(m.orgRole)} tone="info" />
                    </td>
                    <td>
                      {m.orgRole !== 'OWNER' && (
                        <Button variant="secondary" onClick={() => removeMemberMut.mutate(m.id)}>
                          Remove
                        </Button>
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

export function EmployerJobsPage() {
  const qc = useQueryClient();
  const { employers, active, select } = useActiveEmployer();
  const jobs = useQuery({
    queryKey: ['career', 'emp-jobs', active?.id],
    queryFn: () => getEmployerJobs(active!.id),
    enabled: Boolean(active?.id),
  });

  const transitionMut = useMutation({
    mutationFn: ({ jobId, status }: { jobId: string; status: string }) =>
      transitionEmployerJob(active!.id, jobId, status, `Transitioned to ${status}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'emp-jobs', active?.id] }),
  });

  return (
    <CareerShell
      workspace="employer"
      title="Manage Job Postings"
      action={
        <div className={ui.row}>
          {active && (
            <EmployerOrgPicker employers={employers} activeId={active.id} onChange={select} />
          )}
          <ButtonLink to="/employer/jobs/new">Post a Job</ButtonLink>
        </div>
      }
    >
      <SectionCard title={`Postings (${jobs.data?.items.length ?? 0})`}>
        {jobs.data && jobs.data.items.length === 0 && (
          <EmptyState
            title="No job postings yet"
            description="Create a draft or publish your first opportunity."
            action={<ButtonLink to="/employer/jobs/new">Post a Job</ButtonLink>}
          />
        )}
        {(jobs.data?.items ?? []).length > 0 && (
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Verification</th>
                  <th>Applicants</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.data!.items.map((j) => (
                  <tr key={j.id}>
                    <td>
                      <strong>{j.title}</strong>
                    </td>
                    <td>
                      <StatusBadge status={j.status} />
                    </td>
                    <td>
                      <StatusBadge status={j.verificationStatus} />
                    </td>
                    <td>{j.applicationCount}</td>
                    <td>
                      <div className={ui.row}>
                        <Link to={`/employer/jobs/${j.id}/edit`}>Edit</Link>
                        {j.status === 'DRAFT' && (
                          <Button
                            variant="secondary"
                            onClick={() =>
                              transitionMut.mutate({ jobId: j.id, status: 'PUBLISHED' })
                            }
                          >
                            Publish
                          </Button>
                        )}
                        {j.status === 'PUBLISHED' && (
                          <Button
                            variant="secondary"
                            onClick={() => transitionMut.mutate({ jobId: j.id, status: 'CLOSED' })}
                          >
                            Close
                          </Button>
                        )}
                        {j.status === 'CLOSED' && (
                          <Button
                            variant="secondary"
                            onClick={() =>
                              transitionMut.mutate({ jobId: j.id, status: 'PUBLISHED' })
                            }
                          >
                            Reopen
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </CareerShell>
  );
}

export function PostJobPage() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { active } = useActiveEmployer();

  const cats = useQuery({ queryKey: ['career', 'categories'], queryFn: getCategories });
  const skills = useQuery({ queryKey: ['reference', 'skills'], queryFn: getSkills });
  const existing = useQuery({
    queryKey: ['career', 'emp-job', active?.id, jobId],
    queryFn: () => getEmployerJob(active!.id, jobId!),
    enabled: Boolean(active?.id && jobId),
  });

  const [form, setForm] = useState({
    title: '',
    description: '',
    responsibilities: '',
    qualifications: '',
    categoryId: '',
    opportunityType: 'FULL_TIME',
    employmentType: 'FULL_TIME',
    workArrangement: 'REMOTE',
    experienceLevel: 'MID',
    salaryMin: '',
    salaryMax: '',
    salaryDisclosed: true,
    locationCity: '',
    locationState: '',
    openings: '1',
    requiredSkillIds: [] as number[],
  });

  const saveMut = useMutation({
    mutationFn: (publishNow: boolean) => {
      const payload = {
        title: form.title || existing.data?.title,
        description: form.description || existing.data?.description,
        responsibilities: form.responsibilities || existing.data?.responsibilities || '',
        qualifications: form.qualifications || existing.data?.qualifications || '',
        categoryId: form.categoryId ? Number(form.categoryId) : (existing.data?.categoryId ?? null),
        opportunityType: form.opportunityType,
        employmentType: form.employmentType,
        workArrangement: form.workArrangement,
        experienceLevel: form.experienceLevel,
        salaryMin: form.salaryMin ? Number(form.salaryMin) : null,
        salaryMax: form.salaryMax ? Number(form.salaryMax) : null,
        salaryDisclosed: form.salaryDisclosed,
        locationCity: form.locationCity || '',
        locationState: form.locationState || '',
        openings: Number(form.openings) || 1,
        requiredSkillIds: form.requiredSkillIds,
        ...(jobId ? {} : { publishNow }),
      };
      return jobId
        ? updateEmployerJob(active!.id, jobId, payload)
        : createEmployerJob(active!.id, payload);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['career', 'emp-jobs'] });
      void qc.invalidateQueries({ queryKey: ['career', 'jobs'] });
      void navigate('/employer/jobs');
    },
  });

  return (
    <CareerShell
      workspace="employer"
      title={jobId ? 'Edit Job Posting' : 'Post a Job'}
      subtitle="All fields are validated on the backend before saving or publishing."
    >
      <SectionCard title="Opportunity Details">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMut.mutate(false);
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          <div className={ui.formGrid}>
            <label className={ui.field}>
              Job title
              <input
                className={ui.input}
                required
                defaultValue={existing.data?.title ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </label>
            <label className={ui.field}>
              Category
              <select
                className={ui.select}
                value={form.categoryId}
                onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
              >
                <option value="">Select category…</option>
                {(cats.data?.items ?? []).map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={ui.field}>
              Opportunity type
              <select
                className={ui.select}
                value={form.opportunityType}
                onChange={(e) => setForm((f) => ({ ...f, opportunityType: e.target.value }))}
              >
                <option value="FULL_TIME">Full-time</option>
                <option value="PART_TIME">Part-time</option>
                <option value="INTERNSHIP">Internship</option>
                <option value="APPRENTICESHIP">Apprenticeship</option>
                <option value="CONTRACT">Contract</option>
                <option value="MENTORSHIP">Mentorship</option>
              </select>
            </label>
            <label className={ui.field}>
              Employment type
              <select
                className={ui.select}
                value={form.employmentType}
                onChange={(e) => setForm((f) => ({ ...f, employmentType: e.target.value }))}
              >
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
                value={form.workArrangement}
                onChange={(e) => setForm((f) => ({ ...f, workArrangement: e.target.value }))}
              >
                <option value="REMOTE">Remote</option>
                <option value="HYBRID">Hybrid</option>
                <option value="ONSITE">On-site</option>
              </select>
            </label>
            <label className={ui.field}>
              Experience level
              <select
                className={ui.select}
                value={form.experienceLevel}
                onChange={(e) => setForm((f) => ({ ...f, experienceLevel: e.target.value }))}
              >
                <option value="ENTRY">Entry</option>
                <option value="MID">Mid</option>
                <option value="SENIOR">Senior</option>
                <option value="LEAD">Lead</option>
              </select>
            </label>
            <label className={ui.field}>
              City
              <input
                className={ui.input}
                defaultValue={existing.data?.locationCity ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, locationCity: e.target.value }))}
              />
            </label>
            <label className={ui.field}>
              State (2 letters)
              <input
                maxLength={2}
                className={ui.input}
                defaultValue={existing.data?.locationState ?? ''}
                onChange={(e) =>
                  setForm((f) => ({ ...f, locationState: e.target.value.toUpperCase() }))
                }
              />
            </label>
            <label className={ui.field}>
              Salary Min (USD)
              <input
                type="number"
                min="0"
                className={ui.input}
                onChange={(e) => setForm((f) => ({ ...f, salaryMin: e.target.value }))}
              />
            </label>
            <label className={ui.field}>
              Salary Max (USD)
              <input
                type="number"
                min="0"
                className={ui.input}
                onChange={(e) => setForm((f) => ({ ...f, salaryMax: e.target.value }))}
              />
            </label>
          </div>

          <label className={ui.field}>
            Job description (min 20 characters)
            <textarea
              className={ui.textarea}
              required
              minLength={20}
              defaultValue={existing.data?.description ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </label>
          <label className={ui.field}>
            Responsibilities
            <textarea
              className={ui.textarea}
              defaultValue={existing.data?.responsibilities ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, responsibilities: e.target.value }))}
            />
          </label>
          <label className={ui.field}>
            Required qualifications
            <textarea
              className={ui.textarea}
              defaultValue={existing.data?.qualifications ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, qualifications: e.target.value }))}
            />
          </label>

          <fieldset
            style={{
              border: '1px solid rgba(18,35,61,0.14)',
              borderRadius: 12,
              padding: '0.85rem',
            }}
          >
            <legend style={{ fontWeight: 600, fontSize: '0.88rem' }}>
              Required Skills (powers Proof-to-Job matching)
            </legend>
            <div className={ui.row}>
              {(skills.data ?? []).slice(0, 24).map((s) => (
                <label key={s.id} className={ui.row} style={{ fontSize: '0.84rem' }}>
                  <input
                    type="checkbox"
                    checked={form.requiredSkillIds.includes(s.id)}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        requiredSkillIds: e.target.checked
                          ? [...f.requiredSkillIds, s.id]
                          : f.requiredSkillIds.filter((id) => id !== s.id),
                      }))
                    }
                  />
                  {s.name}
                </label>
              ))}
            </div>
          </fieldset>

          {saveMut.isError && (
            <Message tone="error" title="Could not save job">
              <p>{saveMut.error.message}</p>
            </Message>
          )}

          <div className={ui.row}>
            <Button type="submit" variant="secondary" disabled={!active || saveMut.isPending}>
              {jobId ? 'Save Changes' : 'Save Draft'}
            </Button>
            {!jobId && (
              <Button disabled={!active || saveMut.isPending} onClick={() => saveMut.mutate(true)}>
                Publish Now
              </Button>
            )}
          </div>
        </form>
      </SectionCard>
    </CareerShell>
  );
}
