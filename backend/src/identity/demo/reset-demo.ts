import pg from 'pg';
import { ownerConnection } from '../../platform/index.js';
import { hashPassword } from '../auth/passwords.js';
import { DEMO_PEOPLE } from './demo-people.js';

/**
 * Creates the demo people again as they were at the start. Other accounts are not touched.
 * Run by a person with the owner account, never by the application or a migration.
 */
export async function resetDemoPeople(database: string, password: string): Promise<number> {
  if (password.length < 12) throw new Error('DEMO_PASSWORD needs 12 characters or more.');
  const client = new pg.Client(ownerConnection(database));
  await client.connect();
  try {
    await client.query('begin');
    await client.query(
      `delete from platform.session where sess->>'userId' in
         (select id::text from identity.users where is_demo)`,
    );
    await client.query('delete from identity.users where is_demo');
    for (const person of DEMO_PEOPLE) {
      await client.query(
        `insert into identity.users
           (id, email, status, is_demo, verification_method, verified_at)
         values ($1, $2, 'ACTIVE', true, 'SIMULATED', now())`,
        [person.id, person.email],
      );
      // Each has a separate salt, so the stored values differ although the password is shared.
      await client.query(
        'insert into identity.credential (user_id, password_hash) values ($1, $2)',
        [person.id, await hashPassword(password)],
      );
      await client.query(
        `insert into identity.user_profile (user_id, display_name, headline, summary, city, state)
         values ($1, $2, $3, $4, $5, $6)`,
        [person.id, person.displayName, person.headline, person.summary, person.city, person.state],
      );
      await client.query(
        `insert into identity.user_role (user_id, role_code, source)
         select $1, unnest($2::text[]), 'DEMO'`,
        [person.id, ['PROFESSIONAL', ...person.roles]],
      );
      await client.query(
        'insert into identity.user_preference (user_id, onboarding_step) values ($1, 4)',
        [person.id],
      );
      const skills = await client.query(
        `insert into identity.user_skill (user_id, skill_id)
         select $1, id from identity.skill where name = any($2)`,
        [person.id, person.skills],
      );
      const interests = await client.query(
        `insert into identity.user_interest (user_id, interest_id)
         select $1, id from identity.interest where name = any($2)`,
        [person.id, person.interests],
      );
      if (
        skills.rowCount !== person.skills.length ||
        interests.rowCount !== person.interests.length
      ) {
        throw new Error(`Unknown skill or interest for ${person.displayName}.`);
      }
    }
    await client.query('commit');
    return DEMO_PEOPLE.length;
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    await client.end();
  }
}
