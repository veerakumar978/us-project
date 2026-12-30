import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ExternalLink,
  Plus,
  Rocket,
  ShieldCheck,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../../design-system/Button';
import { ButtonLink } from '../../../design-system/ButtonLink';
import { EmptyState } from '../../../design-system/EmptyState';
import { Message } from '../../../design-system/Message';
import { SimulatedLabel, TagList } from '../../../design-system/Tag';
import {
  addEducation,
  addExperience,
  addPortfolioLink,
  createProject,
  createSkillProof,
  deleteEducation,
  deleteExperience,
  deletePortfolioLink,
  deleteProject,
  deleteSkillProof,
  getCareerData,
  getCompletedChallenges,
  getFeed,
  getPersonSummary,
  getSkillProofs,
  getUserProjects,
  type ProjectStatus,
} from '../../../shared/api/connect';
import { useAccount } from '../../identity';
import { ownProfileQuery } from '../../identity/session/session';
import { ConnectShell } from '../components/ConnectShell';
import { PostCard } from '../components/PostCard';
import ui from '../connect.module.css';
import { initialsOf, PROJECT_STATUS_LABELS } from '../utils';

type ProfileTab = 'overview' | 'skillproof' | 'projects' | 'posts' | 'challenges';

export function ConnectProfilePage() {
  const account = useAccount();
  const client = useQueryClient();
  const [tab, setTab] = useState<ProfileTab>('overview');

  const profile = useQuery(ownProfileQuery);
  const summary = useQuery({
    queryKey: ['connect', 'summary', account.id],
    queryFn: () => getPersonSummary(account.id),
  });
  const career = useQuery({
    queryKey: ['identity', 'career', account.id],
    queryFn: () => getCareerData(account.id),
  });
  const proofs = useQuery({
    queryKey: ['connect', 'proofs', account.id],
    queryFn: () => getSkillProofs(account.id),
  });
  const projects = useQuery({
    queryKey: ['connect', 'projects', account.id],
    queryFn: () => getUserProjects(account.id),
  });
  const posts = useQuery({
    queryKey: ['connect', 'my-posts', account.id],
    queryFn: () => getFeed({ tab: 'latest', authorId: account.id, limit: 20 }),
    enabled: tab === 'posts',
  });
  const completed = useQuery({
    queryKey: ['connect', 'completed', account.id],
    queryFn: () => getCompletedChallenges(account.id),
    enabled: tab === 'challenges',
  });

  // Add forms state
  const [addingProof, setAddingProof] = useState(false);
  const [pSkill, setPSkill] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pTitle, setPTitle] = useState('');
  const [pGithub, setPGithub] = useState('');
  const [pPortfolio, setPPortfolio] = useState('');

  const [addingProj, setAddingProj] = useState(false);
  const [prTitle, setPrTitle] = useState('');
  const [prDesc, setPrDesc] = useState('');
  const [prCategory, setPrCategory] = useState('Engineering');
  const [prStatus, setPrStatus] = useState<ProjectStatus>('BUILDING');
  const [prUrl, setPrUrl] = useState('');

  const [expTitle, setExpTitle] = useState('');
  const [expOrg, setExpOrg] = useState('');
  const [expPeriod, setExpPeriod] = useState('');
  const [eduInst, setEduInst] = useState('');
  const [eduCred, setEduCred] = useState('');
  const [eduPeriod, setEduPeriod] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['connect'] });
    void client.invalidateQueries({ queryKey: ['identity', 'career'] });
  };

  const addProofMut = useMutation({
    mutationFn: () =>
      createSkillProof({
        skillName: pSkill.trim(),
        description: pDesc.trim(),
        projectTitle: pTitle.trim() || null,
        githubUrl: pGithub.trim() || null,
        portfolioUrl: pPortfolio.trim() || null,
      }),
    onSuccess: () => {
      setPSkill('');
      setPDesc('');
      setPTitle('');
      setPGithub('');
      setPPortfolio('');
      setAddingProof(false);
      setErr(null);
      refresh();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : 'Could not add SkillProof.'),
  });
  const delProofMut = useMutation({ mutationFn: deleteSkillProof, onSuccess: refresh });

  const addProjMut = useMutation({
    mutationFn: () =>
      createProject({
        title: prTitle.trim(),
        description: prDesc.trim(),
        category: prCategory,
        status: prStatus,
        externalUrl: prUrl.trim() || null,
      }),
    onSuccess: () => {
      setPrTitle('');
      setPrDesc('');
      setPrUrl('');
      setAddingProj(false);
      setErr(null);
      refresh();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : 'Could not add project.'),
  });
  const delProjMut = useMutation({ mutationFn: deleteProject, onSuccess: refresh });

  const addExpMut = useMutation({
    mutationFn: () =>
      addExperience({
        title: expTitle.trim(),
        organization: expOrg.trim(),
        periodLabel: expPeriod.trim(),
      }),
    onSuccess: () => {
      setExpTitle('');
      setExpOrg('');
      setExpPeriod('');
      refresh();
    },
  });
  const delExpMut = useMutation({ mutationFn: deleteExperience, onSuccess: refresh });

  const addEduMut = useMutation({
    mutationFn: () =>
      addEducation({
        institution: eduInst.trim(),
        credential: eduCred.trim(),
        periodLabel: eduPeriod.trim(),
      }),
    onSuccess: () => {
      setEduInst('');
      setEduCred('');
      setEduPeriod('');
      refresh();
    },
  });
  const delEduMut = useMutation({ mutationFn: deleteEducation, onSuccess: refresh });

  const addLinkMut = useMutation({
    mutationFn: () => addPortfolioLink({ label: linkLabel.trim(), url: linkUrl.trim() }),
    onSuccess: () => {
      setLinkLabel('');
      setLinkUrl('');
      refresh();
    },
  });
  const delLinkMut = useMutation({ mutationFn: deletePortfolioLink, onSuccess: refresh });

  return (
    <ConnectShell
      title="My Profile"
      subtitle="Your shared platform profile enriched with SkillProof and Build in Public."
      primaryAction={<ButtonLink to="/profile/edit">Edit core profile</ButtonLink>}
    >
      {profile.data && (
        <section className={ui.card}>
          <div className={ui.personInfo}>
            <span className={`${ui.avatar} ${ui.avatarLg}`} aria-hidden="true">
              {initialsOf(profile.data.displayName)}
            </span>
            <div className={ui.personCopy}>
              <strong style={{ fontSize: '1.25rem' }}>{profile.data.displayName}</strong>
              <span>{profile.data.headline ?? 'Add a headline from Edit profile'}</span>
              <span className={ui.muted}>
                {[profile.data.city, profile.data.state].filter(Boolean).join(', ')}
                {summary.data &&
                  ` · ${summary.data.connectionsCount} connections · ${summary.data.followersCount} followers`}
              </span>
            </div>
          </div>
          {profile.data.demoAccount && (
            <SimulatedLabel>Demo account, invented person</SimulatedLabel>
          )}
        </section>
      )}

      <div className={ui.tabs} role="tablist" aria-label="Profile sections">
        {(
          [
            ['overview', 'Overview'],
            ['skillproof', 'SkillProof'],
            ['projects', 'Build in Public'],
            ['posts', 'Posts'],
            ['challenges', 'Challenges'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`${ui.tab} ${tab === id ? ui.tabActive : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {err && <Message tone="error" title={err} />}

      {tab === 'overview' && profile.data && (
        <div className={ui.stack}>
          {profile.data.summary && (
            <section className={ui.card}>
              <h2>About</h2>
              <p>{profile.data.summary}</p>
            </section>
          )}
          <section className={ui.card}>
            <h2>Skills & Interests</h2>
            {profile.data.skills.length > 0 && (
              <TagList label="Skills" items={profile.data.skills.map((s) => s.name)} />
            )}
            {profile.data.interests.length > 0 && (
              <TagList label="Interests" items={profile.data.interests.map((i) => i.name)} />
            )}
          </section>

          <section className={ui.card}>
            <h2>Experience</h2>
            {career.data?.experience.map((exp) => (
              <div key={exp.id} className={ui.personRow}>
                <div className={ui.personCopy}>
                  <strong>{exp.title}</strong>
                  <span>
                    {exp.organization} · {exp.periodLabel}
                  </span>
                </div>
                <button
                  type="button"
                  className={ui.dangerBtn}
                  onClick={() => delExpMut.mutate(exp.id)}
                  aria-label="Remove experience"
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
            <form
              className={ui.searchBar}
              onSubmit={(e) => {
                e.preventDefault();
                if (!expTitle.trim() || !expOrg.trim() || !expPeriod.trim()) return;
                addExpMut.mutate();
              }}
            >
              <input
                className={ui.searchInput}
                placeholder="Role title"
                aria-label="Role title"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
              />
              <input
                className={ui.searchInput}
                placeholder="Organization"
                aria-label="Organization"
                value={expOrg}
                onChange={(e) => setExpOrg(e.target.value)}
              />
              <input
                className={ui.searchInput}
                placeholder="Period (e.g. 2023–Present)"
                aria-label="Experience period"
                value={expPeriod}
                onChange={(e) => setExpPeriod(e.target.value)}
              />
              <Button type="submit" variant="secondary">
                Add
              </Button>
            </form>
          </section>

          <section className={ui.card}>
            <h2>Education</h2>
            {career.data?.education.map((edu) => (
              <div key={edu.id} className={ui.personRow}>
                <div className={ui.personCopy}>
                  <strong>{edu.credential}</strong>
                  <span>
                    {edu.institution} · {edu.periodLabel}
                  </span>
                </div>
                <button
                  type="button"
                  className={ui.dangerBtn}
                  onClick={() => delEduMut.mutate(edu.id)}
                  aria-label="Remove education"
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
            <form
              className={ui.searchBar}
              onSubmit={(e) => {
                e.preventDefault();
                if (!eduInst.trim() || !eduCred.trim() || !eduPeriod.trim()) return;
                addEduMut.mutate();
              }}
            >
              <input
                className={ui.searchInput}
                placeholder="Institution"
                aria-label="Institution"
                value={eduInst}
                onChange={(e) => setEduInst(e.target.value)}
              />
              <input
                className={ui.searchInput}
                placeholder="Degree or credential"
                aria-label="Credential"
                value={eduCred}
                onChange={(e) => setEduCred(e.target.value)}
              />
              <input
                className={ui.searchInput}
                placeholder="Period"
                aria-label="Education period"
                value={eduPeriod}
                onChange={(e) => setEduPeriod(e.target.value)}
              />
              <Button type="submit" variant="secondary">
                Add
              </Button>
            </form>
          </section>

          <section className={ui.card}>
            <h2>Portfolio links</h2>
            {career.data?.links.map((lk) => (
              <div key={lk.id} className={ui.personRow}>
                <a href={lk.url} target="_blank" rel="noopener noreferrer" className={ui.linkBtn}>
                  {lk.label} <ExternalLink size={13} aria-hidden="true" />
                </a>
                <button
                  type="button"
                  className={ui.dangerBtn}
                  onClick={() => delLinkMut.mutate(lk.id)}
                  aria-label="Remove link"
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
            <form
              className={ui.searchBar}
              onSubmit={(e) => {
                e.preventDefault();
                if (!linkLabel.trim() || !linkUrl.trim().startsWith('https://')) return;
                addLinkMut.mutate();
              }}
            >
              <input
                className={ui.searchInput}
                placeholder="Label (e.g. Portfolio)"
                aria-label="Link label"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
              />
              <input
                className={ui.searchInput}
                type="url"
                placeholder="https://…"
                aria-label="Portfolio URL"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
              />
              <Button type="submit" variant="secondary">
                Add
              </Button>
            </form>
          </section>
        </div>
      )}

      {tab === 'skillproof' && (
        <div className={ui.stack}>
          <div className={ui.between}>
            <p className={ui.muted}>
              External links mark an entry as <strong>Evidence linked</strong> — never automatically
              verified.
            </p>
            <Button onClick={() => setAddingProof((v) => !v)}>
              <Plus size={15} aria-hidden="true" /> Add SkillProof
            </Button>
          </div>
          {addingProof && (
            <form
              className={ui.formPanel}
              onSubmit={(e) => {
                e.preventDefault();
                if (!pSkill.trim() || !pDesc.trim()) {
                  setErr('Enter a skill name and description.');
                  return;
                }
                addProofMut.mutate();
              }}
            >
              <div className={ui.formGrid}>
                <label>
                  Skill name
                  <input
                    value={pSkill}
                    onChange={(e) => setPSkill(e.target.value)}
                    maxLength={80}
                  />
                </label>
                <label>
                  Description
                  <textarea
                    value={pDesc}
                    onChange={(e) => setPDesc(e.target.value)}
                    maxLength={1000}
                  />
                </label>
                <label>
                  Related project (optional)
                  <input
                    value={pTitle}
                    onChange={(e) => setPTitle(e.target.value)}
                    maxLength={120}
                  />
                </label>
                <label>
                  GitHub URL (optional, https://)
                  <input type="url" value={pGithub} onChange={(e) => setPGithub(e.target.value)} />
                </label>
                <label>
                  Portfolio / live URL (optional, https://)
                  <input
                    type="url"
                    value={pPortfolio}
                    onChange={(e) => setPPortfolio(e.target.value)}
                  />
                </label>
              </div>
              <div className={ui.row}>
                <Button type="submit" busy={addProofMut.isPending}>
                  Save SkillProof
                </Button>
                <Button variant="secondary" onClick={() => setAddingProof(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
          {proofs.data && proofs.data.items.length === 0 && (
            <EmptyState
              title="No SkillProof entries yet"
              description="Attach projects, GitHub links, or demos to back up your skills."
            />
          )}
          <div className={ui.grid}>
            {proofs.data?.items.map((item) => (
              <article key={item.id} className={ui.card}>
                <div className={ui.cardHead}>
                  <span
                    className={`${ui.pill} ${item.status === 'EVIDENCE_LINKED' ? ui.pillTeal : ''}`}
                  >
                    <ShieldCheck size={13} aria-hidden="true" />
                    {item.status === 'EVIDENCE_LINKED'
                      ? 'Evidence linked'
                      : item.status === 'REVIEWED'
                        ? 'Reviewed'
                        : 'Self-reported'}
                  </span>
                  <button
                    type="button"
                    className={ui.dangerBtn}
                    aria-label="Delete SkillProof"
                    onClick={() => delProofMut.mutate(item.id)}
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </div>
                <h3>{item.skillName}</h3>
                {item.projectTitle && <span className={ui.muted}>{item.projectTitle}</span>}
                <p className={ui.muted}>{item.description}</p>
                <div className={ui.row}>
                  {item.githubUrl && (
                    <a
                      href={item.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={ui.linkBtn}
                    >
                      GitHub <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  )}
                  {item.portfolioUrl && (
                    <a
                      href={item.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={ui.linkBtn}
                    >
                      Portfolio <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'projects' && (
        <div className={ui.stack}>
          <div className={ui.between}>
            <p className={ui.muted}>
              Share your work openly and attach updates from the Home Feed composer.
            </p>
            <Button onClick={() => setAddingProj((v) => !v)}>
              <Plus size={15} aria-hidden="true" /> New project
            </Button>
          </div>
          {addingProj && (
            <form
              className={ui.formPanel}
              onSubmit={(e) => {
                e.preventDefault();
                if (prTitle.trim().length < 2 || !prDesc.trim()) {
                  setErr('Enter a project title and description.');
                  return;
                }
                addProjMut.mutate();
              }}
            >
              <div className={ui.formGrid}>
                <label>
                  Project title
                  <input
                    value={prTitle}
                    onChange={(e) => setPrTitle(e.target.value)}
                    maxLength={120}
                  />
                </label>
                <label>
                  Description
                  <textarea
                    value={prDesc}
                    onChange={(e) => setPrDesc(e.target.value)}
                    maxLength={1500}
                  />
                </label>
                <label>
                  Category
                  <select value={prCategory} onChange={(e) => setPrCategory(e.target.value)}>
                    <option value="Engineering">Engineering</option>
                    <option value="Design">Design</option>
                    <option value="Education">Education</option>
                    <option value="Business">Business</option>
                  </select>
                </label>
                <label>
                  Status
                  <select
                    value={prStatus}
                    onChange={(e) => setPrStatus(e.target.value as ProjectStatus)}
                  >
                    <option value="IDEA">Idea</option>
                    <option value="BUILDING">Building</option>
                    <option value="LAUNCHED">Launched</option>
                    <option value="PAUSED">Paused</option>
                  </select>
                </label>
                <label>
                  Project URL (optional, https://)
                  <input type="url" value={prUrl} onChange={(e) => setPrUrl(e.target.value)} />
                </label>
              </div>
              <div className={ui.row}>
                <Button type="submit" busy={addProjMut.isPending}>
                  Create project
                </Button>
                <Button variant="secondary" onClick={() => setAddingProj(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
          {projects.data && projects.data.items.length === 0 && (
            <EmptyState
              title="No Build in Public projects yet"
              description="Create a project to group your progress updates over time."
            />
          )}
          <div className={ui.grid}>
            {projects.data?.items.map((proj) => (
              <article key={proj.id} className={ui.card}>
                <div className={`${ui.cover} ${ui[proj.coverTheme]}`} aria-hidden="true" />
                <div className={ui.cardHead}>
                  <span className={`${ui.pill} ${ui.pillTeal}`}>
                    <Rocket size={12} aria-hidden="true" /> {PROJECT_STATUS_LABELS[proj.status]}
                  </span>
                  <button
                    type="button"
                    className={ui.dangerBtn}
                    aria-label="Delete project"
                    onClick={() => delProjMut.mutate(proj.id)}
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </div>
                <h3>{proj.title}</h3>
                <p className={ui.muted}>{proj.description}</p>
                <span className={ui.muted}>{proj.updateCount ?? 0} feed updates</span>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'posts' && (
        <div className={ui.stack}>
          {posts.data && posts.data.items.length === 0 && (
            <EmptyState
              title="No published posts yet"
              description="Share an update from the Home Feed."
            />
          )}
          {posts.data?.items.map((p) => (
            <PostCard key={p.id} post={p} onChanged={refresh} />
          ))}
        </div>
      )}

      {tab === 'challenges' && (
        <div className={ui.stack}>
          {completed.data && completed.data.items.length === 0 && (
            <EmptyState
              title="No completed challenges yet"
              description="Submit a link to any practical challenge to showcase it here."
              action={
                <Link to="/connect/challenges" className={ui.linkBtn}>
                  <Trophy size={13} aria-hidden="true" /> Browse challenges
                </Link>
              }
            />
          )}
          {completed.data?.items.map((ch) => (
            <div key={ch.id} className={ui.personRow}>
              <div className={ui.personCopy}>
                <strong>{ch.title}</strong>
                <span>
                  {ch.category} · {ch.difficulty}
                </span>
              </div>
              <span className={`${ui.pill} ${ui.pillSuccess}`}>
                <CheckCircle2 size={13} aria-hidden="true" /> Completed
              </span>
            </div>
          ))}
        </div>
      )}
    </ConnectShell>
  );
}
