import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../../../design-system/Button';
import { Message } from '../../../../design-system/Message';
import { Skeleton } from '../../../../design-system/Skeleton';
import {
  addCareerSkill,
  addCertification,
  addEducation,
  addExperience,
  addGoal,
  addProject,
  addSkillEvidence,
  deleteCareerSkill,
  deleteCertification,
  deleteEducation,
  deleteExperience,
  deleteGoal,
  deleteProject,
  deleteSkillEvidence,
  getCareerDna,
  previewCareerDna,
  submitEvidenceForReview,
  updateCareerProfile,
  updateVisibility,
} from '../../../../shared/api/career';
import { getSkills } from '../../../../shared/api/identity';
import { CareerShell } from '../../components/CareerShell';
import { labelize } from '../../components/careerFormat';
import {
  careerStyles as ui,
  ProgressMeter,
  SectionCard,
  StatusBadge,
} from '../../components/CareerUi';

type Tab = 'overview' | 'skills' | 'history' | 'goals' | 'visibility' | 'preview';

export function CareerDnaPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>('overview');
  const [previewAudience, setPreviewAudience] = useState<
    'DISCOVERABLE_EMPLOYERS' | 'EMPLOYER_INVITED'
  >('EMPLOYER_INVITED');
  const [notice, setNotice] = useState('');

  const dna = useQuery({ queryKey: ['career', 'dna'], queryFn: getCareerDna });
  const skillsRef = useQuery({ queryKey: ['reference', 'skills'], queryFn: getSkills });
  const preview = useQuery({
    queryKey: ['career', 'dna-preview', previewAudience],
    queryFn: () => previewCareerDna(previewAudience),
    enabled: tab === 'preview',
  });

  const refresh = (msg?: string) => {
    void qc.invalidateQueries({ queryKey: ['career', 'dna'] });
    void qc.invalidateQueries({ queryKey: ['career', 'dashboard'] });
    if (msg) setNotice(msg);
  };

  // Profile extension state
  const [cp, setCp] = useState({
    targetRole: '',
    yearsExperience: '',
    careerGoalSummary: '',
    availabilityStatus: 'OPEN_TO_OPPORTUNITIES',
    preferredArrangement: 'REMOTE',
    portfolioUrl: '',
    githubUrl: '',
    linkedinUrl: '',
    resumeUrl: '',
  });
  const cpMut = useMutation({
    mutationFn: () =>
      updateCareerProfile({
        targetRole: cp.targetRole || dna.data?.careerProfile.targetRole || '',
        yearsExperience: cp.yearsExperience
          ? Number(cp.yearsExperience)
          : dna.data?.careerProfile.yearsExperience,
        careerGoalSummary: cp.careerGoalSummary || dna.data?.careerProfile.careerGoalSummary || '',
        availabilityStatus: cp.availabilityStatus,
        preferredArrangement: cp.preferredArrangement,
        portfolioUrl: cp.portfolioUrl || dna.data?.careerProfile.portfolioUrl || '',
        githubUrl: cp.githubUrl || dna.data?.careerProfile.githubUrl || '',
        linkedinUrl: cp.linkedinUrl || dna.data?.careerProfile.linkedinUrl || '',
        resumeUrl: cp.resumeUrl || dna.data?.careerProfile.resumeUrl || '',
      }),
    onSuccess: () => refresh('Career profile saved to database.'),
  });

  // Skills & evidence state
  const [newSkillId, setNewSkillId] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState('INTERMEDIATE');
  const [evSkillId, setEvSkillId] = useState('');
  const [evTitle, setEvTitle] = useState('');
  const [evUrl, setEvUrl] = useState('');
  const [evType, setEvType] = useState('PROJECT');
  const [evNote, setEvNote] = useState('');

  const addSkillMut = useMutation({
    mutationFn: () =>
      addCareerSkill({ skillId: Number(newSkillId), proficiencyLevel: newSkillLevel }),
    onSuccess: () => {
      setNewSkillId('');
      refresh('Skill added as Self-reported.');
    },
  });
  const delSkillMut = useMutation({
    mutationFn: deleteCareerSkill,
    onSuccess: () => refresh('Skill removed.'),
  });
  const addEvMut = useMutation({
    mutationFn: () =>
      addSkillEvidence(evSkillId, {
        title: evTitle,
        evidenceType: evType,
        evidenceUrl: evUrl,
        contributionNote: evNote,
      }),
    onSuccess: () => {
      setEvTitle('');
      setEvUrl('');
      setEvNote('');
      setEvSkillId('');
      refresh('Evidence linked. Status set to Evidence Linked (never auto-verified).');
    },
  });
  const delEvMut = useMutation({
    mutationFn: deleteSkillEvidence,
    onSuccess: () => refresh('Evidence removed.'),
  });
  const submitRevMut = useMutation({
    mutationFn: submitEvidenceForReview,
    onSuccess: () => refresh('Evidence submitted for administrator review.'),
  });

  // Projects state
  const [proj, setProj] = useState({
    title: '',
    summary: '',
    contribution: '',
    liveUrl: '',
    repoUrl: '',
  });
  const addProjMut = useMutation({
    mutationFn: () => addProject(proj),
    onSuccess: () => {
      setProj({ title: '', summary: '', contribution: '', liveUrl: '', repoUrl: '' });
      refresh('Project saved.');
    },
  });
  const delProjMut = useMutation({
    mutationFn: deleteProject,
    onSuccess: () => refresh('Project removed.'),
  });

  // Education, Experience, Cert, Goal state
  const [edu, setEdu] = useState({ institution: '', degree: '', fieldOfStudy: '', startDate: '' });
  const [exp, setExp] = useState({ company: '', roleTitle: '', startDate: '', description: '' });
  const [cert, setCert] = useState({ name: '', issuer: '', credentialUrl: '' });
  const [goal, setGoal] = useState({ title: '', targetRoleTitle: '', horizonMonths: '24' });

  const addEduMut = useMutation({
    mutationFn: () => addEducation(edu),
    onSuccess: () => {
      setEdu({ institution: '', degree: '', fieldOfStudy: '', startDate: '' });
      refresh('Education added.');
    },
  });
  const addExpMut = useMutation({
    mutationFn: () => addExperience(exp),
    onSuccess: () => {
      setExp({ company: '', roleTitle: '', startDate: '', description: '' });
      refresh('Experience added.');
    },
  });
  const addCertMut = useMutation({
    mutationFn: () => addCertification(cert),
    onSuccess: () => {
      setCert({ name: '', issuer: '', credentialUrl: '' });
      refresh('Certification saved.');
    },
  });
  const addGoalMut = useMutation({
    mutationFn: () =>
      addGoal({
        title: goal.title,
        targetRoleTitle: goal.targetRoleTitle,
        horizonMonths: goal.horizonMonths ? Number(goal.horizonMonths) : null,
      }),
    onSuccess: () => {
      setGoal({ title: '', targetRoleTitle: '', horizonMonths: '24' });
      refresh('Career goal added.');
    },
  });
  const visMut = useMutation({
    mutationFn: (patch: Record<string, string>) => updateVisibility(patch),
    onSuccess: () => refresh('Visibility setting updated.'),
  });

  const d = dna.data;

  return (
    <CareerShell
      workspace="candidate"
      title="Career DNA"
      subtitle="Evidence-based professional identity extending your shared platform profile."
      action={
        <div className={ui.row}>
          {(['overview', 'skills', 'history', 'goals', 'visibility', 'preview'] as Tab[]).map(
            (t) => (
              <Button
                key={t}
                variant={tab === t ? 'primary' : 'secondary'}
                onClick={() => setTab(t)}
              >
                {labelize(t)}
              </Button>
            ),
          )}
        </div>
      }
    >
      {notice && (
        <Message tone="success" title="Saved">
          <p>{notice}</p>
        </Message>
      )}
      {dna.isPending && <Skeleton height="16rem" rounded />}
      {dna.isError && (
        <Message tone="error" title="Could not load Career DNA">
          <p>{dna.error.message}</p>
        </Message>
      )}

      {d && tab === 'overview' && (
        <SectionCard
          title={`Profile Overview (${d.completion.percent}% complete)`}
          subtitle={`Shared identity: ${d.identity.displayName} · Edit name/headline in My Profile`}
          action={<Link to="/profile/edit">Edit shared identity</Link>}
        >
          <ProgressMeter value={d.completion.percent} label="Career DNA completion" />
          <p className={ui.disclaimer}>
            All file/resume links are validated HTTPS URLs in this POC. Adding a link sets status to{' '}
            <strong>Evidence linked</strong> — skills are never marked Verified automatically.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              cpMut.mutate();
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            <div className={ui.formGrid}>
              <label className={ui.field}>
                Target role
                <input
                  className={ui.input}
                  defaultValue={d.careerProfile.targetRole ?? ''}
                  onChange={(e) => setCp((p) => ({ ...p, targetRole: e.target.value }))}
                  placeholder="e.g. Senior Full Stack Developer"
                />
              </label>
              <label className={ui.field}>
                Years of experience
                <input
                  type="number"
                  min="0"
                  max="60"
                  className={ui.input}
                  defaultValue={d.careerProfile.yearsExperience ?? ''}
                  onChange={(e) => setCp((p) => ({ ...p, yearsExperience: e.target.value }))}
                />
              </label>
              <label className={ui.field}>
                Availability
                <select
                  className={ui.select}
                  defaultValue={d.careerProfile.availabilityStatus}
                  onChange={(e) => setCp((p) => ({ ...p, availabilityStatus: e.target.value }))}
                >
                  <option value="ACTIVELY_LOOKING">Actively looking</option>
                  <option value="OPEN_TO_OPPORTUNITIES">Open to opportunities</option>
                  <option value="NOT_LOOKING">Not looking</option>
                </select>
              </label>
              <label className={ui.field}>
                Preferred work arrangement
                <select
                  className={ui.select}
                  defaultValue={d.careerProfile.preferredArrangement ?? 'REMOTE'}
                  onChange={(e) => setCp((p) => ({ ...p, preferredArrangement: e.target.value }))}
                >
                  <option value="REMOTE">Remote</option>
                  <option value="HYBRID">Hybrid</option>
                  <option value="ONSITE">On-site</option>
                  <option value="ANY">Any</option>
                </select>
              </label>
              <label className={ui.field}>
                Portfolio URL (https://)
                <input
                  type="url"
                  className={ui.input}
                  defaultValue={d.careerProfile.portfolioUrl ?? ''}
                  onChange={(e) => setCp((p) => ({ ...p, portfolioUrl: e.target.value }))}
                />
              </label>
              <label className={ui.field}>
                GitHub URL (https://)
                <input
                  type="url"
                  className={ui.input}
                  defaultValue={d.careerProfile.githubUrl ?? ''}
                  onChange={(e) => setCp((p) => ({ ...p, githubUrl: e.target.value }))}
                />
              </label>
              <label className={ui.field}>
                LinkedIn URL (https://)
                <input
                  type="url"
                  className={ui.input}
                  defaultValue={d.careerProfile.linkedinUrl ?? ''}
                  onChange={(e) => setCp((p) => ({ ...p, linkedinUrl: e.target.value }))}
                />
              </label>
              <label className={ui.field}>
                Resume Link (https://)
                <input
                  type="url"
                  className={ui.input}
                  defaultValue={d.careerProfile.resumeUrl ?? ''}
                  onChange={(e) => setCp((p) => ({ ...p, resumeUrl: e.target.value }))}
                />
              </label>
            </div>
            <label className={ui.field}>
              Career goal summary
              <textarea
                className={ui.textarea}
                defaultValue={d.careerProfile.careerGoalSummary ?? ''}
                onChange={(e) => setCp((p) => ({ ...p, careerGoalSummary: e.target.value }))}
              />
            </label>
            {cpMut.isError && <p className={ui.muted}>{cpMut.error.message}</p>}
            <Button type="submit" disabled={cpMut.isPending}>
              Save Career Profile
            </Button>
          </form>
        </SectionCard>
      )}

      {d && tab === 'skills' && (
        <>
          <SectionCard title="Skills & Evidence">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newSkillId) addSkillMut.mutate();
              }}
              className={ui.row}
            >
              <select
                className={ui.select}
                aria-label="Choose skill"
                value={newSkillId}
                onChange={(e) => setNewSkillId(e.target.value)}
                required
              >
                <option value="">Select skill from shared catalog…</option>
                {(skillsRef.data ?? []).map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                className={ui.select}
                aria-label="Proficiency level"
                value={newSkillLevel}
                onChange={(e) => setNewSkillLevel(e.target.value)}
              >
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
                <option value="EXPERT">Expert</option>
              </select>
              <Button type="submit" disabled={addSkillMut.isPending}>
                Add Skill
              </Button>
            </form>
            {addSkillMut.isError && <p className={ui.muted}>{addSkillMut.error.message}</p>}

            <ul className={ui.listStack}>
              {d.skills.map((s) => (
                <li key={s.id} className={ui.itemBox}>
                  <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                    <div className={ui.row}>
                      <strong>{s.name}</strong>
                      <StatusBadge status={s.evidenceStatus} />
                      <StatusBadge
                        status="LVL"
                        label={labelize(s.proficiencyLevel)}
                        tone="neutral"
                      />
                    </div>
                    <div className={ui.row}>
                      <Button variant="secondary" onClick={() => setEvSkillId(s.id)}>
                        + Link Evidence
                      </Button>
                      <Button variant="secondary" onClick={() => delSkillMut.mutate(s.id)}>
                        Remove
                      </Button>
                    </div>
                  </div>
                  {s.evidence.length > 0 && (
                    <ul className={ui.listStack} style={{ marginTop: '0.4rem' }}>
                      {s.evidence.map((ev) => (
                        <li key={ev.id} className={ui.itemBox}>
                          <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                            <span>
                              <strong>{ev.title}</strong> ({labelize(ev.evidenceType)})
                            </span>
                            <StatusBadge status={ev.reviewStatus} />
                          </div>
                          {ev.evidenceUrl && (
                            <a href={ev.evidenceUrl} target="_blank" rel="noopener noreferrer">
                              {ev.evidenceUrl}
                            </a>
                          )}
                          {ev.contributionNote && <p className={ui.muted}>{ev.contributionNote}</p>}
                          {ev.reviewNotes && (
                            <p className={ui.muted}>Reviewer note: {ev.reviewNotes}</p>
                          )}
                          <div className={ui.row}>
                            {ev.reviewStatus === 'EVIDENCE_LINKED' && (
                              <Button
                                variant="secondary"
                                onClick={() => submitRevMut.mutate(ev.id)}
                              >
                                Submit for Review
                              </Button>
                            )}
                            <Button variant="secondary" onClick={() => delEvMut.mutate(ev.id)}>
                              Delete Evidence
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  {evSkillId === s.id && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        addEvMut.mutate();
                      }}
                      className={ui.formGrid}
                      style={{ marginTop: '0.6rem' }}
                    >
                      <input
                        className={ui.input}
                        required
                        placeholder="Evidence title"
                        value={evTitle}
                        onChange={(e) => setEvTitle(e.target.value)}
                      />
                      <select
                        className={ui.select}
                        value={evType}
                        onChange={(e) => setEvType(e.target.value)}
                      >
                        <option value="PROJECT">Project</option>
                        <option value="GITHUB_REPO">GitHub Repo</option>
                        <option value="LIVE_DEMO">Live Demo</option>
                        <option value="PORTFOLIO">Portfolio</option>
                        <option value="WORK_SAMPLE">Work Sample</option>
                      </select>
                      <input
                        className={ui.input}
                        type="url"
                        placeholder="https://..."
                        value={evUrl}
                        onChange={(e) => setEvUrl(e.target.value)}
                      />
                      <input
                        className={ui.input}
                        placeholder="Your contribution"
                        value={evNote}
                        onChange={(e) => setEvNote(e.target.value)}
                      />
                      <div className={ui.row}>
                        <Button type="submit">Save Evidence</Button>
                        <Button variant="secondary" onClick={() => setEvSkillId('')}>
                          Cancel
                        </Button>
                      </div>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard title="Completed Projects">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addProjMut.mutate();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}
            >
              <div className={ui.formGrid}>
                <input
                  className={ui.input}
                  required
                  placeholder="Project title"
                  value={proj.title}
                  onChange={(e) => setProj((p) => ({ ...p, title: e.target.value }))}
                />
                <input
                  className={ui.input}
                  type="url"
                  placeholder="GitHub / Repo URL (optional)"
                  value={proj.repoUrl}
                  onChange={(e) => setProj((p) => ({ ...p, repoUrl: e.target.value }))}
                />
                <input
                  className={ui.input}
                  type="url"
                  placeholder="Live demo URL (optional)"
                  value={proj.liveUrl}
                  onChange={(e) => setProj((p) => ({ ...p, liveUrl: e.target.value }))}
                />
              </div>
              <textarea
                className={ui.textarea}
                required
                placeholder="Project summary & your contribution..."
                value={proj.summary}
                onChange={(e) => setProj((p) => ({ ...p, summary: e.target.value }))}
              />
              <Button type="submit">Add Project</Button>
            </form>
            <ul className={ui.listStack}>
              {d.projects.map((p) => (
                <li key={p.id} className={ui.itemBox}>
                  <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                    <strong>{p.title}</strong>
                    <Button variant="secondary" onClick={() => delProjMut.mutate(p.id)}>
                      Remove
                    </Button>
                  </div>
                  <p className={ui.muted}>{p.summary}</p>
                </li>
              ))}
            </ul>
          </SectionCard>
        </>
      )}

      {d && tab === 'history' && (
        <div className={ui.splitGrid}>
          <SectionCard title="Experience">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addExpMut.mutate();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}
            >
              <input
                className={ui.input}
                required
                placeholder="Company"
                value={exp.company}
                onChange={(e) => setExp((x) => ({ ...x, company: e.target.value }))}
              />
              <input
                className={ui.input}
                required
                placeholder="Role title"
                value={exp.roleTitle}
                onChange={(e) => setExp((x) => ({ ...x, roleTitle: e.target.value }))}
              />
              <input
                className={ui.input}
                type="date"
                required
                value={exp.startDate}
                onChange={(e) => setExp((x) => ({ ...x, startDate: e.target.value }))}
              />
              <textarea
                className={ui.textarea}
                placeholder="Impact & responsibilities"
                value={exp.description}
                onChange={(e) => setExp((x) => ({ ...x, description: e.target.value }))}
              />
              <Button type="submit">Add Experience</Button>
            </form>
            <ul className={ui.listStack}>
              {d.experience.map((item) => (
                <li key={item.id} className={ui.itemBox}>
                  <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                    <strong>
                      {item.roleTitle} · {item.company}
                    </strong>
                    <Button
                      variant="secondary"
                      onClick={() =>
                        deleteExperience(item.id).then(() => refresh('Experience removed.'))
                      }
                    >
                      Remove
                    </Button>
                  </div>
                  <p className={ui.muted}>
                    {item.startDate} – {item.endDate ?? 'Present'}
                  </p>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard title="Education & Certifications">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addEduMut.mutate();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}
            >
              <input
                className={ui.input}
                required
                placeholder="Institution"
                value={edu.institution}
                onChange={(e) => setEdu((x) => ({ ...x, institution: e.target.value }))}
              />
              <input
                className={ui.input}
                required
                placeholder="Degree"
                value={edu.degree}
                onChange={(e) => setEdu((x) => ({ ...x, degree: e.target.value }))}
              />
              <input
                className={ui.input}
                type="date"
                required
                value={edu.startDate}
                onChange={(e) => setEdu((x) => ({ ...x, startDate: e.target.value }))}
              />
              <Button type="submit">Add Education</Button>
            </form>
            <ul className={ui.listStack}>
              {d.education.map((item) => (
                <li key={item.id} className={ui.itemBox}>
                  <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                    <strong>
                      {item.degree} · {item.institution}
                    </strong>
                    <Button
                      variant="secondary"
                      onClick={() =>
                        deleteEducation(item.id).then(() => refresh('Education removed.'))
                      }
                    >
                      Remove
                    </Button>
                  </div>
                  <p className={ui.muted}>{item.startDate}</p>
                </li>
              ))}
            </ul>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                addCertMut.mutate();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '1rem' }}
            >
              <input
                className={ui.input}
                required
                placeholder="Certification name"
                value={cert.name}
                onChange={(e) => setCert((x) => ({ ...x, name: e.target.value }))}
              />
              <input
                className={ui.input}
                required
                placeholder="Issuer"
                value={cert.issuer}
                onChange={(e) => setCert((x) => ({ ...x, issuer: e.target.value }))}
              />
              <input
                className={ui.input}
                type="url"
                placeholder="Credential URL (optional)"
                value={cert.credentialUrl}
                onChange={(e) => setCert((x) => ({ ...x, credentialUrl: e.target.value }))}
              />
              <Button type="submit">Add Certification</Button>
            </form>
            <ul className={ui.listStack}>
              {d.certifications.map((item) => (
                <li key={item.id} className={ui.itemBox}>
                  <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                    <strong>
                      {item.name} · {item.issuer}
                    </strong>
                    <div className={ui.row}>
                      <StatusBadge status={item.verificationStatus} />
                      <Button
                        variant="secondary"
                        onClick={() =>
                          deleteCertification(item.id).then(() => refresh('Certification removed.'))
                        }
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>
      )}

      {d && tab === 'goals' && (
        <SectionCard title="Career Goals">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addGoalMut.mutate();
            }}
            className={ui.formGrid}
          >
            <input
              className={ui.input}
              required
              placeholder="Goal title (e.g. Become Senior Full Stack Dev)"
              value={goal.title}
              onChange={(e) => setGoal((g) => ({ ...g, title: e.target.value }))}
            />
            <input
              className={ui.input}
              required
              placeholder="Target role"
              value={goal.targetRoleTitle}
              onChange={(e) => setGoal((g) => ({ ...g, targetRoleTitle: e.target.value }))}
            />
            <input
              className={ui.input}
              type="number"
              min="1"
              max="120"
              placeholder="Horizon (months)"
              value={goal.horizonMonths}
              onChange={(e) => setGoal((g) => ({ ...g, horizonMonths: e.target.value }))}
            />
            <Button type="submit">Add Goal</Button>
          </form>
          <ul className={ui.listStack}>
            {d.goals.map((g) => (
              <li key={g.id} className={ui.itemBox}>
                <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                  <strong>{g.title}</strong>
                  <div className={ui.row}>
                    <StatusBadge status={g.status} />
                    <Button
                      variant="secondary"
                      onClick={() => deleteGoal(g.id).then(() => refresh('Goal removed.'))}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
                <p className={ui.muted}>
                  Target: {g.targetRoleTitle} · Horizon: {g.horizonMonths ?? '—'} months
                </p>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      {d && tab === 'visibility' && (
        <SectionCard
          title="Field-Level Visibility Controls"
          subtitle="Control who can view each section of your Career DNA"
        >
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Section</th>
                  <th>Who can see this</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(d.visibility).map(([key, value]) => (
                  <tr key={key}>
                    <td>
                      <strong>{labelize(key.replace('Visibility', ''))}</strong>
                    </td>
                    <td>
                      <select
                        className={ui.select}
                        aria-label={`Visibility for ${key}`}
                        value={value}
                        onChange={(e) => visMut.mutate({ [key]: e.target.value })}
                      >
                        <option value="PRIVATE">Private (only me)</option>
                        <option value="EMPLOYER_INVITED">Invited / Applied employers</option>
                        <option value="DISCOVERABLE_EMPLOYERS">Discoverable employers</option>
                        <option value="SIGNED_IN_USERS">Signed-in users</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {d && tab === 'preview' && (
        <SectionCard
          title="Employer-Visible Profile Preview"
          subtitle="Generated on the backend using your actual visibility rules"
          action={
            <select
              className={ui.select}
              value={previewAudience}
              onChange={(e) =>
                setPreviewAudience(e.target.value as 'DISCOVERABLE_EMPLOYERS' | 'EMPLOYER_INVITED')
              }
            >
              <option value="EMPLOYER_INVITED">As employer I invited / applied to</option>
              <option value="DISCOVERABLE_EMPLOYERS">As employer discovering talent</option>
            </select>
          }
        >
          {preview.data && (
            <div className={ui.itemBox}>
              <strong>{preview.data.displayName}</strong>
              <p className={ui.muted}>{preview.data.headline || 'No headline'}</p>
              <p className={ui.muted}>
                Summary: {preview.data.summary ?? 'Hidden by your visibility settings'}
              </p>
              <p className={ui.muted}>
                Skills visible: {preview.data.skills ? preview.data.skills.length : 'Hidden'} ·
                Projects visible: {preview.data.projects ? preview.data.projects.length : 'Hidden'}{' '}
                · Experience visible:{' '}
                {preview.data.experience ? preview.data.experience.length : 'Hidden'} · Education
                visible: {preview.data.education ? preview.data.education.length : 'Hidden'}
              </p>
            </div>
          )}
        </SectionCard>
      )}
    </CareerShell>
  );
}
