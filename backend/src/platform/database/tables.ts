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
  'identity.user_experience': {
    id: Generated<string>;
    user_id: string;
    title: string;
    organization: string;
    period_label: string;
    summary: string | null;
    created_at: CreatedAt;
  };
  'identity.user_education': {
    id: Generated<string>;
    user_id: string;
    institution: string;
    credential: string;
    period_label: string;
    created_at: CreatedAt;
  };
  'identity.user_portfolio_link': {
    id: Generated<string>;
    user_id: string;
    label: string;
    url: string;
    created_at: CreatedAt;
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
  'connect.project_progress': {
    id: Generated<string>;
    owner_id: string;
    title: string;
    description: string;
    category: string;
    status: Generated<'IDEA' | 'BUILDING' | 'LAUNCHED' | 'PAUSED'>;
    external_url: string | null;
    cover_theme: Generated<'teal' | 'navy' | 'sky' | 'emerald' | 'indigo'>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'connect.circle': {
    id: Generated<string>;
    slug: string;
    name: string;
    description: string;
    category: string;
    owner_id: string | null;
    created_at: CreatedAt;
  };
  'connect.circle_membership': {
    circle_id: string;
    user_id: string;
    member_role: Generated<'MEMBER' | 'MODERATOR' | 'OWNER'>;
    joined_at: CreatedAt;
  };
  'connect.post': {
    id: Generated<string>;
    author_id: string;
    circle_id: string | null;
    post_type: Generated<'UPDATE' | 'HELP_REQUEST' | 'BUILD_UPDATE' | 'RESOURCE_SHARE' | 'REPOST'>;
    body: string;
    link_url: string | null;
    link_title: string | null;
    link_host_type: 'YOUTUBE' | 'GITHUB' | 'ARTICLE' | 'OTHER' | null;
    resource_id: string | null;
    project_id: string | null;
    shared_post_id: string | null;
    help_status: 'OPEN' | 'RESOLVED' | null;
    accepted_comment_id: string | null;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'connect.comment': {
    id: Generated<string>;
    post_id: string;
    author_id: string;
    body: string;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'connect.reaction': {
    post_id: string;
    user_id: string;
    reaction_type: Generated<'LIKE' | 'INSIGHTFUL' | 'HELPFUL' | 'CELEBRATE'>;
    created_at: CreatedAt;
  };
  'connect.connection_request': {
    id: Generated<string>;
    sender_id: string;
    recipient_id: string;
    status: Generated<'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED'>;
    created_at: CreatedAt;
    responded_at: Date | null;
  };
  'connect.connection': {
    user_low_id: string;
    user_high_id: string;
    connected_at: CreatedAt;
  };
  'connect.follow': {
    follower_id: string;
    following_id: string;
    created_at: CreatedAt;
  };
  'connect.user_block': {
    blocker_id: string;
    blocked_id: string;
    created_at: CreatedAt;
  };
  'connect.content_report': {
    id: Generated<string>;
    reporter_id: string;
    target_type: 'POST' | 'COMMENT' | 'USER' | 'COLLABORATION' | 'SUBMISSION';
    target_id: string;
    reason: 'SPAM' | 'HARASSMENT' | 'MISINFORMATION' | 'INAPPROPRIATE' | 'OTHER';
    details: string | null;
    status: Generated<'OPEN'>;
    created_at: CreatedAt;
  };
  'connect.skill_proof': {
    id: Generated<string>;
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
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'connect.challenge': {
    id: Generated<string>;
    slug: string;
    title: string;
    description: string;
    category: string;
    difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
    instructions: string;
    is_demo: Generated<boolean>;
    created_at: CreatedAt;
  };
  'connect.challenge_participation': {
    challenge_id: string;
    user_id: string;
    status: Generated<'IN_PROGRESS' | 'COMPLETED'>;
    joined_at: CreatedAt;
    completed_at: Date | null;
  };
  'connect.challenge_submission': {
    id: Generated<string>;
    challenge_id: string;
    user_id: string;
    submission_url: string;
    description: string;
    created_at: CreatedAt;
  };
  'connect.challenge_feedback': {
    id: Generated<string>;
    submission_id: string;
    author_id: string;
    body: string;
    created_at: CreatedAt;
  };
  'connect.collaboration': {
    id: Generated<string>;
    owner_id: string;
    title: string;
    description: string;
    category: string;
    availability_note: string;
    status: Generated<'OPEN' | 'CLOSED'>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'connect.collaboration_skill': {
    collaboration_id: string;
    skill_id: number;
  };
  'connect.collaboration_interest': {
    id: Generated<string>;
    collaboration_id: string;
    user_id: string;
    message: string;
    status: Generated<'PENDING' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN'>;
    created_at: CreatedAt;
    responded_at: Date | null;
  };
  'connect.saved_item': {
    id: Generated<string>;
    user_id: string;
    item_type: 'POST' | 'CHALLENGE' | 'COLLABORATION' | 'RESOURCE' | 'EXTERNAL_LINK';
    target_id: string | null;
    external_url: string | null;
    title: string;
    note: string | null;
    created_at: CreatedAt;
  };
}
