import { Inject, Injectable } from '@nestjs/common';
import { PublicProfileDirectory } from '../identity/index.js';
import { AppError, DATABASE, type Database } from '../platform/index.js';

export type ProjectStatus = 'IDEA' | 'BUILDING' | 'LAUNCHED' | 'PAUSED';
export type CoverTheme = 'teal' | 'navy' | 'sky' | 'emerald' | 'indigo';

/** Signature differentiators: SkillProof & Build in Public. */
@Injectable()
export class ShowcaseService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(PublicProfileDirectory) private readonly directory: PublicProfileDirectory,
  ) {}

  /* ── SkillProof ── */
  async listSkillProofs(userId: string) {
    const rows = await this.database
      .selectFrom('connect.skill_proof')
      .selectAll()
      .where('user_id', '=', userId)
      .orderBy('updated_at', 'desc')
      .execute();
    return { items: rows.map(toSkillProofDto) };
  }

  async createSkillProof(
    actorId: string,
    input: {
      skillId?: number | null;
      skillName: string;
      description: string;
      projectTitle?: string | null;
      projectUrl?: string | null;
      githubUrl?: string | null;
      portfolioUrl?: string | null;
      demoVideoUrl?: string | null;
    },
  ) {
    const status = hasEvidence(input) ? 'EVIDENCE_LINKED' : 'SELF_REPORTED';
    const row = await this.database
      .insertInto('connect.skill_proof')
      .values({
        user_id: actorId,
        skill_id: input.skillId ?? null,
        skill_name: input.skillName,
        description: input.description,
        project_title: input.projectTitle || null,
        project_url: input.projectUrl || null,
        github_url: input.githubUrl || null,
        portfolio_url: input.portfolioUrl || null,
        demo_video_url: input.demoVideoUrl || null,
        status,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return toSkillProofDto(row);
  }

  async updateSkillProof(
    actorId: string,
    id: string,
    patch: {
      skillId?: number | null;
      skillName?: string;
      description?: string;
      projectTitle?: string | null;
      projectUrl?: string | null;
      githubUrl?: string | null;
      portfolioUrl?: string | null;
      demoVideoUrl?: string | null;
    },
  ) {
    const existing = await this.database
      .selectFrom('connect.skill_proof')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    if (!existing) throw AppError.notFound();
    if (existing.user_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'You can only edit your own SkillProof entries.');
    }
    const merged = {
      projectUrl: patch.projectUrl === undefined ? existing.project_url : patch.projectUrl,
      githubUrl: patch.githubUrl === undefined ? existing.github_url : patch.githubUrl,
      portfolioUrl: patch.portfolioUrl === undefined ? existing.portfolio_url : patch.portfolioUrl,
      demoVideoUrl: patch.demoVideoUrl === undefined ? existing.demo_video_url : patch.demoVideoUrl,
    };
    // Server always recomputes status; REVIEWED cannot be self-assigned.
    const nextStatus =
      existing.status === 'REVIEWED'
        ? 'REVIEWED'
        : hasEvidence(merged)
          ? 'EVIDENCE_LINKED'
          : 'SELF_REPORTED';

    const updated = await this.database
      .updateTable('connect.skill_proof')
      .set({
        ...(patch.skillId === undefined ? {} : { skill_id: patch.skillId }),
        ...(patch.skillName === undefined ? {} : { skill_name: patch.skillName }),
        ...(patch.description === undefined ? {} : { description: patch.description }),
        ...(patch.projectTitle === undefined ? {} : { project_title: patch.projectTitle || null }),
        project_url: merged.projectUrl || null,
        github_url: merged.githubUrl || null,
        portfolio_url: merged.portfolioUrl || null,
        demo_video_url: merged.demoVideoUrl || null,
        status: nextStatus,
        updated_at: new Date(),
      })
      .where('id', '=', id)
      .returningAll()
      .executeTakeFirstOrThrow();
    return toSkillProofDto(updated);
  }

  async deleteSkillProof(actorId: string, id: string) {
    const existing = await this.database
      .selectFrom('connect.skill_proof')
      .select(['id', 'user_id'])
      .where('id', '=', id)
      .executeTakeFirst();
    if (!existing) throw AppError.notFound();
    if (existing.user_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'You can only delete your own SkillProof entries.');
    }
    await this.database.deleteFrom('connect.skill_proof').where('id', '=', id).execute();
  }

  /* ── Build in Public Projects ── */
  async listProjects(userId: string) {
    const rows = await this.database
      .selectFrom('connect.project_progress')
      .selectAll()
      .where('owner_id', '=', userId)
      .orderBy('updated_at', 'desc')
      .execute();
    const ids = rows.map((r) => r.id);
    const updates =
      ids.length > 0
        ? await this.database
            .selectFrom('connect.post')
            .select(['project_id'])
            .where('project_id', 'in', ids)
            .execute()
        : [];
    return {
      items: rows.map((row) => ({
        ...toProjectDto(row),
        updateCount: updates.filter((u) => u.project_id === row.id).length,
      })),
    };
  }

  async getProject(actorId: string, id: string) {
    const row = await this.database
      .selectFrom('connect.project_progress')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    const [owners, posts] = await Promise.all([
      this.directory.summariesByIds([row.owner_id]),
      this.database
        .selectFrom('connect.post')
        .select(['id', 'body', 'link_url', 'link_title', 'created_at'])
        .where('project_id', '=', id)
        .orderBy('created_at', 'desc')
        .execute(),
    ]);
    return {
      ...toProjectDto(row),
      owner: owners.get(row.owner_id) ?? null,
      canEdit: row.owner_id === actorId,
      updates: posts.map((p) => ({
        id: p.id,
        body: p.body,
        linkUrl: p.link_url,
        linkTitle: p.link_title,
        createdAt: p.created_at.toISOString(),
      })),
    };
  }

  async createProject(
    actorId: string,
    input: {
      title: string;
      description: string;
      category: string;
      status: ProjectStatus;
      externalUrl?: string | null;
      coverTheme?: CoverTheme;
    },
  ) {
    const row = await this.database
      .insertInto('connect.project_progress')
      .values({
        owner_id: actorId,
        title: input.title,
        description: input.description,
        category: input.category,
        status: input.status,
        external_url: input.externalUrl || null,
        cover_theme: input.coverTheme ?? 'teal',
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return { ...toProjectDto(row), updateCount: 0 };
  }

  async updateProject(
    actorId: string,
    id: string,
    patch: {
      title?: string;
      description?: string;
      category?: string;
      status?: ProjectStatus;
      externalUrl?: string | null;
      coverTheme?: CoverTheme;
    },
  ) {
    const existing = await this.database
      .selectFrom('connect.project_progress')
      .select(['id', 'owner_id'])
      .where('id', '=', id)
      .executeTakeFirst();
    if (!existing) throw AppError.notFound();
    if (existing.owner_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'You can only edit your own projects.');
    }
    const updated = await this.database
      .updateTable('connect.project_progress')
      .set({
        ...(patch.title === undefined ? {} : { title: patch.title }),
        ...(patch.description === undefined ? {} : { description: patch.description }),
        ...(patch.category === undefined ? {} : { category: patch.category }),
        ...(patch.status === undefined ? {} : { status: patch.status }),
        ...(patch.externalUrl === undefined ? {} : { external_url: patch.externalUrl || null }),
        ...(patch.coverTheme === undefined ? {} : { cover_theme: patch.coverTheme }),
        updated_at: new Date(),
      })
      .where('id', '=', id)
      .returningAll()
      .executeTakeFirstOrThrow();
    return toProjectDto(updated);
  }

  async deleteProject(actorId: string, id: string) {
    const existing = await this.database
      .selectFrom('connect.project_progress')
      .select(['id', 'owner_id'])
      .where('id', '=', id)
      .executeTakeFirst();
    if (!existing) throw AppError.notFound();
    if (existing.owner_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'You can only delete your own projects.');
    }
    await this.database.deleteFrom('connect.project_progress').where('id', '=', id).execute();
  }
}

const hasEvidence = (links: {
  projectUrl?: string | null;
  githubUrl?: string | null;
  portfolioUrl?: string | null;
  demoVideoUrl?: string | null;
}) => Boolean(links.projectUrl || links.githubUrl || links.portfolioUrl || links.demoVideoUrl);

const toSkillProofDto = (row: {
  id: string;
  user_id: string;
  skill_id: number | null;
  skill_name: string;
  description: string;
  project_title: string | null;
  project_url: string | null;
  github_url: string | null;
  portfolio_url: string | null;
  demo_video_url: string | null;
  status: 'SELF_REPORTED' | 'EVIDENCE_LINKED' | 'REVIEWED';
  created_at: Date;
  updated_at: Date;
}) => ({
  id: row.id,
  userId: row.user_id,
  skillId: row.skill_id,
  skillName: row.skill_name,
  description: row.description,
  projectTitle: row.project_title,
  projectUrl: row.project_url,
  githubUrl: row.github_url,
  portfolioUrl: row.portfolio_url,
  demoVideoUrl: row.demo_video_url,
  status: row.status,
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
});

const toProjectDto = (row: {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  category: string;
  status: ProjectStatus;
  external_url: string | null;
  cover_theme: CoverTheme;
  created_at: Date;
  updated_at: Date;
}) => ({
  id: row.id,
  ownerId: row.owner_id,
  title: row.title,
  description: row.description,
  category: row.category,
  status: row.status,
  externalUrl: row.external_url,
  coverTheme: row.cover_theme,
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
});
