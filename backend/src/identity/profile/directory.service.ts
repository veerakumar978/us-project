import { Inject, Injectable } from '@nestjs/common';
import { APP_CONFIG, type AppConfig, DATABASE, type Database } from '../../platform/index.js';
import { isUsable } from '../access/usable-account.js';

export interface PublicPersonSummary {
  id: string;
  displayName: string;
  headline: string | null;
  city: string | null;
  state: string | null;
  roles: { code: string; name: string }[];
  skills: { id: number; name: string }[];
  interests: { id: number; name: string }[];
  demoAccount: boolean;
}

/**
 * Shared public-profile lookup exposed through identity/index.ts for other modules.
 * Never returns email, credential hashes, account status, or internal profile version.
 */
@Injectable()
export class PublicProfileDirectory {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async summariesByIds(userIds: readonly string[]): Promise<Map<string, PublicPersonSummary>> {
    const unique = [...new Set(userIds)];
    const map = new Map<string, PublicPersonSummary>();
    if (unique.length === 0) return map;

    const rows = await this.database
      .selectFrom('identity.users as u')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'u.id')
      .select([
        'u.id',
        'u.status',
        'u.is_demo',
        'u.verification_method',
        'p.display_name',
        'p.headline',
        'p.city',
        'p.state',
      ])
      .where('u.id', 'in', unique)
      .where('u.status', '=', 'ACTIVE')
      .execute();

    const usable = rows.filter((row) => isUsable(this.config, row));
    const usableIds = usable.map((row) => row.id);
    if (usableIds.length === 0) return map;

    const [roleRows, skillRows, interestRows] = await Promise.all([
      this.database
        .selectFrom('identity.user_role as ur')
        .innerJoin('identity.role as r', 'r.code', 'ur.role_code')
        .select(['ur.user_id', 'r.code', 'r.name'])
        .where('ur.user_id', 'in', usableIds)
        .orderBy('r.name')
        .execute(),
      this.database
        .selectFrom('identity.user_skill as us')
        .innerJoin('identity.skill as s', 's.id', 'us.skill_id')
        .select(['us.user_id', 's.id', 's.name'])
        .where('us.user_id', 'in', usableIds)
        .orderBy('s.name')
        .execute(),
      this.database
        .selectFrom('identity.user_interest as ui')
        .innerJoin('identity.interest as i', 'i.id', 'ui.interest_id')
        .select(['ui.user_id', 'i.id', 'i.name'])
        .where('ui.user_id', 'in', usableIds)
        .orderBy('i.name')
        .execute(),
    ]);

    for (const row of usable) {
      map.set(row.id, {
        id: row.id,
        displayName: row.display_name,
        headline: row.headline,
        city: row.city,
        state: row.state,
        roles: roleRows
          .filter((r) => r.user_id === row.id)
          .map(({ code, name }) => ({ code, name })),
        skills: skillRows.filter((s) => s.user_id === row.id).map(({ id, name }) => ({ id, name })),
        interests: interestRows
          .filter((i) => i.user_id === row.id)
          .map(({ id, name }) => ({ id, name })),
        demoAccount: row.is_demo,
      });
    }
    return map;
  }

  async searchActive(options: {
    q?: string;
    skillId?: number;
    excludeIds?: readonly string[];
    limit: number;
    offset: number;
  }): Promise<PublicPersonSummary[]> {
    let query = this.database
      .selectFrom('identity.users as u')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'u.id')
      .select(['u.id', 'u.status', 'u.is_demo', 'u.verification_method'])
      .where('u.status', '=', 'ACTIVE');

    if (options.excludeIds && options.excludeIds.length > 0) {
      query = query.where('u.id', 'not in', [...options.excludeIds]);
    }
    if (options.q?.trim()) {
      const pattern = `%${options.q.trim().replaceAll('%', '\\%').replaceAll('_', '\\_')}%`;
      query = query.where((eb) =>
        eb.or([eb('p.display_name', 'ilike', pattern), eb('p.headline', 'ilike', pattern)]),
      );
    }
    if (options.skillId) {
      const targetSkill = options.skillId;
      query = query.where((eb) =>
        eb.exists(
          eb
            .selectFrom('identity.user_skill as us')
            .select('us.user_id')
            .whereRef('us.user_id', '=', 'u.id')
            .where('us.skill_id', '=', targetSkill),
        ),
      );
    }
    const rows = await query
      .orderBy('p.display_name', 'asc')
      .limit(options.limit)
      .offset(options.offset)
      .execute();
    const usableIds = rows.filter((row) => isUsable(this.config, row)).map((row) => row.id);
    const map = await this.summariesByIds(usableIds);
    return usableIds.map((id) => map.get(id)).filter((p): p is PublicPersonSummary => Boolean(p));
  }
}
