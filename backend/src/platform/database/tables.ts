import type { ColumnType, Generated } from 'kysely';
import type { AccountStatus } from '../security/access.js';

type CreatedAt = ColumnType<Date, never, never>;

/** Describes the database tables to TypeScript. Keep it in step with backend/migrations. */
export interface DatabaseTables {
  'identity.users': {
    id: Generated<string>;
    email: string;
    status: Generated<AccountStatus>;
    is_demo: Generated<boolean>;
    verification_method: 'SIMULATED' | 'PROVIDER' | null;
    created_at: CreatedAt;
    verified_at: Date | null;
  };
  'identity.credential': {
    user_id: string;
    password_hash: string;
    updated_at: Generated<Date>;
  };
  'identity.verification_code': {
    user_id: string;
    code_hash: string;
    attempts: Generated<number>;
    expires_at: Date;
  };
  'identity.user_profile': {
    user_id: string;
    display_name: string;
    headline: string | null;
    summary: string | null;
    city: string | null;
    state: string | null;
    version: Generated<number>;
    updated_at: Generated<Date>;
  };
  'identity.role': { code: string; name: string; self_service: boolean };
  'identity.user_role': {
    user_id: string;
    role_code: string;
    source: 'REGISTRATION' | 'SELF_SERVICE' | 'DEMO';
    assigned_at: CreatedAt;
  };
  'identity.skill': { id: Generated<number>; name: string };
  'identity.interest': { id: Generated<number>; name: string };
  'identity.user_skill': { user_id: string; skill_id: number };
  'identity.user_interest': { user_id: string; interest_id: number };
  'identity.user_preference': {
    user_id: string;
    workspace: Generated<string>;
    onboarding_step: Generated<number>;
  };
  'platform.rate_limit_attempt': {
    id: Generated<string>;
    key_hash: string;
    occurred_at: Generated<Date>;
  };
  'platform.audit_event': {
    id: Generated<string>;
    occurred_at: CreatedAt;
    actor_id: string | null;
    action: string;
    detail: string | null;
    trace_id: string | null;
  };
}
