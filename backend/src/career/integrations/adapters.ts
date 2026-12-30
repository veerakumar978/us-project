import { Inject, Injectable } from '@nestjs/common';
import { DATABASE, type Database } from '../../platform/index.js';

export interface IntegrationStatus {
  module: 'U_CONNECT' | 'U_LEARN' | 'U_FREELANCING' | 'U_CHAT' | 'FILE_STORAGE';
  connected: boolean;
  mode: 'LIVE' | 'FALLBACK_CATALOG' | 'UNCONFIGURED';
  note: string;
}

export interface LearningResourceItem {
  id: string;
  skillId: number | null;
  skillName: string | null;
  title: string;
  provider: string;
  resourceType: string;
  level: string;
  url: string;
  description: string;
  sourceModule: 'U_LEARN' | 'FALLBACK_CATALOG';
  isFallbackCatalog: boolean;
}

/**
 * Clean cross-module integration boundary.
 * None of U Connect, U Learn, U Freelancing, U Chat, or cloud file storage are live yet;
 * these adapters report honest status and provide an explicit fallback learning catalog.
 */
@Injectable()
export class PlatformIntegrationsService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  getStatuses(): IntegrationStatus[] {
    return [
      {
        module: 'U_CONNECT',
        connected: false,
        mode: 'UNCONFIGURED',
        note: 'U Connect module is not built yet. SkillProof links are entered manually in Career DNA.',
      },
      {
        module: 'U_LEARN',
        connected: false,
        mode: 'FALLBACK_CATALOG',
        note: 'U Learn module is not built yet. Recommendations use the labelled fallback learning catalog.',
      },
      {
        module: 'U_FREELANCING',
        connected: false,
        mode: 'UNCONFIGURED',
        note: 'U Freelancing module is not built yet. Freelance links route to an external destination boundary.',
      },
      {
        module: 'U_CHAT',
        connected: false,
        mode: 'UNCONFIGURED',
        note: 'U Chat module is not built yet. Store communication references in your application record.',
      },
      {
        module: 'FILE_STORAGE',
        connected: false,
        mode: 'UNCONFIGURED',
        note: 'Cloud file storage is not configured in this POC. Use validated HTTPS links for documents and portfolios.',
      },
    ];
  }

  async listLearningResources(skillIds?: number[]): Promise<LearningResourceItem[]> {
    let query = this.database
      .selectFrom('career.learning_resource_catalog as c')
      .leftJoin('identity.skill as s', 's.id', 'c.skill_id')
      .select([
        'c.id',
        'c.skill_id',
        's.name as skill_name',
        'c.title',
        'c.provider',
        'c.resource_type',
        'c.level',
        'c.url',
        'c.description',
        'c.source_module',
        'c.is_fallback_catalog',
      ])
      .orderBy('c.title');
    if (skillIds && skillIds.length > 0) {
      query = query.where('c.skill_id', 'in', skillIds);
    }
    const rows = await query.execute();
    return rows.map((r) => ({
      id: r.id,
      skillId: r.skill_id,
      skillName: r.skill_name,
      title: r.title,
      provider: r.provider,
      resourceType: r.resource_type,
      level: r.level,
      url: r.url,
      description: r.description,
      sourceModule: r.source_module,
      isFallbackCatalog: r.is_fallback_catalog,
    }));
  }
}
