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
  'freelance.category': {
    id: Generated<number>;
    slug: string;
    name: string;
    description: Generated<string>;
    sort_order: Generated<number>;
    is_active: Generated<boolean>;
  };
  'freelance.freelancer_profile': {
    user_id: string;
    availability: Generated<'AVAILABLE' | 'BUSY' | 'UNAVAILABLE'>;
    available_from: string | null;
    hourly_rate_cents: number | null;
    starting_price_cents: number | null;
    currency: Generated<string>;
    experience_level: Generated<'ENTRY' | 'MID' | 'SENIOR'>;
    preferred_language: Generated<string>;
    updated_at: Generated<Date>;
  };
  'freelance.service': {
    id: Generated<string>;
    freelancer_id: string;
    category_id: number;
    title: string;
    subcategory: string | null;
    description: string;
    thumbnail_url: string | null;
    cover_theme: Generated<'teal' | 'navy' | 'sky' | 'emerald' | 'indigo'>;
    status: Generated<'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED'>;
    is_demo: Generated<boolean>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'freelance.service_package': {
    id: Generated<string>;
    service_id: string;
    tier: 'BASIC' | 'STANDARD' | 'PREMIUM';
    name: string;
    price_cents: number;
    currency: Generated<string>;
    description: string;
    deliverables: Generated<string[]>;
    delivery_days: number;
    revisions: Generated<number>;
    extras: Generated<string[]>;
  };
  'freelance.project': {
    id: Generated<string>;
    client_id: string;
    category_id: number;
    title: string;
    description: string;
    budget_type: Generated<'FIXED' | 'RANGE' | 'NEGOTIABLE'>;
    budget_min_cents: number | null;
    budget_max_cents: number | null;
    currency: Generated<string>;
    deadline: string | null;
    experience_level: Generated<'ENTRY' | 'MID' | 'SENIOR'>;
    work_mode: Generated<'REMOTE' | 'ONSITE' | 'HYBRID'>;
    location_note: string | null;
    visibility: Generated<'PUBLIC' | 'INVITE_ONLY'>;
    status: Generated<
      | 'DRAFT'
      | 'OPEN'
      | 'REVIEWING'
      | 'IN_DISCUSSION'
      | 'HIRED'
      | 'IN_PROGRESS'
      | 'COMPLETED'
      | 'CANCELLED'
      | 'CLOSED'
    >;
    is_demo: Generated<boolean>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'freelance.project_skill': { project_id: string; skill_id: number };
  'freelance.proposal': {
    id: Generated<string>;
    project_id: string;
    freelancer_id: string;
    cover_message: string;
    proposed_price_cents: number;
    currency: Generated<string>;
    delivery_days: number;
    clarification_questions: string | null;
    status: Generated<'SUBMITTED' | 'SHORTLISTED' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN'>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'freelance.hiring_request': {
    id: Generated<string>;
    client_id: string;
    freelancer_id: string;
    service_id: string | null;
    package_id: string | null;
    source_engagement_id: string | null;
    requirements: string;
    proposed_price_cents: number;
    currency: Generated<string>;
    delivery_days: number;
    notes: string | null;
    status: Generated<'PENDING' | 'ACCEPTED' | 'REJECTED' | 'REVISION_REQUESTED' | 'CANCELLED'>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'freelance.saved_item': {
    id: Generated<string>;
    user_id: string;
    item_type: 'FREELANCER' | 'PROJECT' | 'SERVICE';
    target_id: string;
    created_at: CreatedAt;
  };
  'freelance.portfolio_item': {
    id: Generated<string>;
    freelancer_id: string;
    category_id: number | null;
    title: string;
    description: string;
    tools: Generated<string[]>;
    cover_theme: Generated<'teal' | 'navy' | 'sky' | 'emerald' | 'indigo'>;
    cover_url: string | null;
    live_url: string | null;
    duration_label: string | null;
    role_label: string | null;
    client_ref: string | null;
    created_at: CreatedAt;
  };
  'freelance.quotation': {
    id: Generated<string>;
    client_id: string;
    freelancer_id: string;
    service_id: string | null;
    revision_no: Generated<number>;
    request_notes: string;
    budget_hint_cents: number | null;
    expected_deadline: string | null;
    title: string | null;
    scope: string | null;
    total_cents: number | null;
    currency: Generated<string>;
    delivery_days: number | null;
    revisions: number | null;
    conditions: string | null;
    expires_at: string | null;
    status: Generated<
      'REQUESTED' | 'SENT' | 'CHANGES_REQUESTED' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED'
    >;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'freelance.engagement': {
    id: Generated<string>;
    source_type: 'PROPOSAL' | 'HIRING_REQUEST' | 'QUOTATION';
    source_id: string;
    project_id: string | null;
    client_id: string;
    freelancer_id: string;
    title: string;
    scope: Generated<string>;
    agreed_amount_cents: number;
    currency: Generated<string>;
    start_date: Generated<string>;
    due_date: string | null;
    stage: Generated<
      'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED' | 'REVISION_REQUESTED' | 'APPROVED' | 'COMPLETED'
    >;
    payment_status: Generated<'SIMULATED_NOT_PAID'>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'freelance.deliverable': {
    id: Generated<string>;
    engagement_id: string;
    submitted_by: string;
    title: string;
    notes: Generated<string>;
    external_url: string | null;
    status: Generated<'SUBMITTED' | 'REVISION_REQUESTED' | 'APPROVED'>;
    reviewer_note: string | null;
    created_at: CreatedAt;
    reviewed_at: Date | null;
  };
  'freelance.review': {
    id: Generated<string>;
    engagement_id: string;
    reviewer_id: string;
    reviewee_id: string;
    comm_rating: number;
    quality_rating: number;
    delivery_rating: number;
    prof_rating: number;
    overall_rating: number;
    comment: string | null;
    created_at: CreatedAt;
  };
  'freelance.verification_badge': {
    id: Generated<string>;
    user_id: string;
    badge_type: 'IDENTITY' | 'CONTACT' | 'PORTFOLIO';
    status: Generated<'PENDING' | 'APPROVED' | 'REJECTED'>;
    note: string | null;
    reviewed_at: Date | null;
    created_at: CreatedAt;
  };
  'freelance.report': {
    id: Generated<string>;
    reporter_id: string;
    target_type: 'SERVICE' | 'PROJECT' | 'REVIEW' | 'PROFILE';
    target_id: string;
    reason: 'SPAM' | 'MISLEADING' | 'INAPPROPRIATE' | 'FRAUD' | 'OTHER';
    details: string | null;
    status: Generated<'OPEN'>;
    created_at: CreatedAt;
  };
}
