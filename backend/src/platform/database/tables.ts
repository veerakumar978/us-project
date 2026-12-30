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
  'identity.user_plan': {
    user_id: string;
    plan_type: 'UNIVERSAL' | 'INDIVIDUAL';
    allowed_modules: string[];
    price_cents: number;
    is_simulated: Generated<boolean>;
    created_at: CreatedAt;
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
  'platform.notification': {
    id: Generated<string>;
    user_id: string;
    module: Generated<'PLATFORM' | 'CONNECT' | 'FREELANCING' | 'LEARN' | 'CAREER' | 'CHAT'>;
    category: string;
    title: string;
    body: string;
    link_path: string | null;
    source_type: string | null;
    source_id: string | null;
    is_read: Generated<boolean>;
    read_at: Date | null;
    created_at: CreatedAt;
  };
  // --- U CAREER schema ---
  'career.employer': {
    id: Generated<string>;
    name: string;
    slug: string;
    description: string | null;
    website_url: string | null;
    logo_url: string | null;
    industry: string | null;
    company_size: '1_10' | '11_50' | '51_200' | '201_1000' | '1001_PLUS' | null;
    city: string | null;
    state: string | null;
    country: Generated<string>;
    verification_status: Generated<
      | 'VERIFICATION_PENDING'
      | 'EMPLOYER_REVIEWED'
      | 'VERIFIED'
      | 'REJECTED'
      | 'SUSPENDED'
      | 'REPORTED'
    >;
    is_demo: Generated<boolean>;
    created_by: string | null;
    version: Generated<number>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'career.employer_member': {
    id: Generated<string>;
    employer_id: string;
    user_id: string;
    org_role: 'OWNER' | 'ADMIN' | 'RECRUITER' | 'HIRING_MANAGER' | 'INTERVIEWER';
    status: Generated<'ACTIVE' | 'INVITED' | 'REMOVED'>;
    title: string | null;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'career.recruiter_profile': {
    user_id: string;
    employer_id: string | null;
    job_title: string | null;
    department: string | null;
    verification_status: Generated<
      'VERIFICATION_PENDING' | 'IDENTITY_VERIFIED' | 'EMPLOYER_CONFIRMED' | 'REJECTED' | 'SUSPENDED'
    >;
    updated_at: Generated<Date>;
  };
  'career.employer_verification': {
    employer_id: string;
    status: Generated<
      | 'VERIFICATION_PENDING'
      | 'EMPLOYER_REVIEWED'
      | 'VERIFIED'
      | 'REJECTED'
      | 'SUSPENDED'
      | 'REPORTED'
    >;
    domain_checked: Generated<boolean>;
    details_reviewed: Generated<boolean>;
    last_reviewed_by: string | null;
    last_reviewed_at: Date | null;
    notes: string | null;
  };
  'career.recruiter_verification': {
    user_id: string;
    status: Generated<
      'VERIFICATION_PENDING' | 'IDENTITY_VERIFIED' | 'EMPLOYER_CONFIRMED' | 'REJECTED' | 'SUSPENDED'
    >;
    identity_verified: Generated<boolean>;
    employer_confirmed: Generated<boolean>;
    last_reviewed_by: string | null;
    last_reviewed_at: Date | null;
    notes: string | null;
  };
  'career.job_category': {
    id: Generated<number>;
    slug: string;
    name: string;
  };
  'career.job': {
    id: Generated<string>;
    employer_id: string;
    created_by: string | null;
    category_id: number | null;
    title: string;
    description: string;
    responsibilities: string | null;
    qualifications: string | null;
    opportunity_type: Generated<
      | 'FULL_TIME'
      | 'PART_TIME'
      | 'INTERNSHIP'
      | 'APPRENTICESHIP'
      | 'CONTRACT'
      | 'FREELANCE_LINK'
      | 'MENTORSHIP'
      | 'COLLABORATION'
    >;
    employment_type: Generated<
      'FULL_TIME' | 'PART_TIME' | 'INTERNSHIP' | 'APPRENTICESHIP' | 'CONTRACT'
    >;
    work_arrangement: Generated<'REMOTE' | 'HYBRID' | 'ONSITE'>;
    experience_level: Generated<'ENTRY' | 'MID' | 'SENIOR' | 'LEAD' | 'EXECUTIVE'>;
    min_years_exp: number | null;
    max_years_exp: number | null;
    salary_min: number | null;
    salary_max: number | null;
    salary_currency: Generated<string>;
    salary_period: Generated<'YEAR' | 'HOUR' | 'MONTH' | 'PROJECT'>;
    salary_disclosed: Generated<boolean>;
    location_city: string | null;
    location_state: string | null;
    location_country: Generated<string>;
    openings: Generated<number>;
    application_deadline: Date | null;
    application_instructions: string | null;
    external_destination_url: string | null;
    status: Generated<'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED' | 'SUSPENDED'>;
    verification_status: Generated<
      'VERIFICATION_PENDING' | 'DETAILS_CONFIRMED' | 'REPORTED' | 'SUSPENDED'
    >;
    is_demo: Generated<boolean>;
    last_confirmed_at: Date | null;
    published_at: Date | null;
    closed_at: Date | null;
    version: Generated<number>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'career.job_skill': {
    job_id: string;
    skill_id: number;
    requirement_type: Generated<'REQUIRED' | 'PREFERRED'>;
  };
  'career.job_requirement': {
    id: Generated<string>;
    job_id: string;
    label: string;
    requirement_type: Generated<'REQUIRED' | 'PREFERRED'>;
    skill_id: number | null;
    sort_order: Generated<number>;
  };
  'career.job_verification': {
    job_id: string;
    status: Generated<'VERIFICATION_PENDING' | 'DETAILS_CONFIRMED' | 'REPORTED' | 'SUSPENDED'>;
    employer_identity_status: Generated<string>;
    recruiter_identity_status: Generated<string>;
    last_confirmed_at: Date | null;
    last_reviewed_by: string | null;
    last_reviewed_at: Date | null;
    review_notes: string | null;
  };
  'career.job_status_history': {
    id: Generated<string>;
    job_id: string;
    previous_status: string | null;
    new_status: string;
    actor_id: string | null;
    reason: string | null;
    occurred_at: CreatedAt;
  };
  'career.career_profile': {
    user_id: string;
    target_role: string | null;
    years_experience: number | null;
    career_goal_summary: string | null;
    availability_status: Generated<'ACTIVELY_LOOKING' | 'OPEN_TO_OPPORTUNITIES' | 'NOT_LOOKING'>;
    preferred_arrangement: 'REMOTE' | 'HYBRID' | 'ONSITE' | 'ANY' | null;
    desired_locations: Generated<string[]>;
    portfolio_url: string | null;
    linkedin_url: string | null;
    github_url: string | null;
    resume_url: string | null;
    version: Generated<number>;
    updated_at: Generated<Date>;
  };
  'career.profile_visibility': {
    user_id: string;
    summary_visibility: Generated<VisibilityScope>;
    education_visibility: Generated<VisibilityScope>;
    experience_visibility: Generated<VisibilityScope>;
    skills_visibility: Generated<VisibilityScope>;
    evidence_visibility: Generated<VisibilityScope>;
    certifications_visibility: Generated<VisibilityScope>;
    goals_visibility: Generated<VisibilityScope>;
    location_visibility: Generated<VisibilityScope>;
    resume_visibility: Generated<VisibilityScope>;
    updated_at: Generated<Date>;
  };
  'career.education': {
    id: Generated<string>;
    user_id: string;
    institution: string;
    degree: string;
    field_of_study: string | null;
    start_date: Date | string;
    end_date: Date | string | null;
    is_current: Generated<boolean>;
    description: string | null;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'career.experience': {
    id: Generated<string>;
    user_id: string;
    company: string;
    role_title: string;
    employment_type:
      'FULL_TIME' | 'PART_TIME' | 'INTERNSHIP' | 'APPRENTICESHIP' | 'CONTRACT' | 'FREELANCE' | null;
    location: string | null;
    start_date: Date | string;
    end_date: Date | string | null;
    is_current: Generated<boolean>;
    description: string | null;
    source_module: Generated<'U_CAREER' | 'U_FREELANCING'>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'career.candidate_skill': {
    id: Generated<string>;
    user_id: string;
    skill_id: number;
    proficiency_level: Generated<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'>;
    years_experience: number | string | null;
    evidence_status: Generated<
      'SELF_REPORTED' | 'EVIDENCE_LINKED' | 'SUBMITTED_FOR_REVIEW' | 'REVIEWED' | 'VERIFIED'
    >;
    is_primary: Generated<boolean>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'career.project_evidence': {
    id: Generated<string>;
    user_id: string;
    title: string;
    summary: string;
    contribution: string | null;
    repo_url: string | null;
    live_url: string | null;
    portfolio_url: string | null;
    source_module: Generated<'U_CAREER' | 'U_CONNECT' | 'U_FREELANCING'>;
    external_ref_id: string | null;
    completed_at: Date | string | null;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'career.skill_evidence': {
    id: Generated<string>;
    user_id: string;
    candidate_skill_id: string;
    project_evidence_id: string | null;
    evidence_type: Generated<
      | 'PROJECT'
      | 'PORTFOLIO'
      | 'GITHUB_REPO'
      | 'LIVE_DEMO'
      | 'CERTIFICATION'
      | 'WORK_SAMPLE'
      | 'SKILL_PROOF_LINK'
    >;
    title: string;
    evidence_url: string | null;
    contribution_note: string | null;
    review_status: Generated<
      'EVIDENCE_LINKED' | 'SUBMITTED_FOR_REVIEW' | 'REVIEWED' | 'VERIFIED' | 'REJECTED'
    >;
    reviewed_by: string | null;
    reviewed_at: Date | null;
    review_notes: string | null;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'career.certification': {
    id: Generated<string>;
    user_id: string;
    name: string;
    issuer: string;
    issue_date: Date | string | null;
    expiry_date: Date | string | null;
    credential_id: string | null;
    credential_url: string | null;
    verification_status: Generated<'SELF_REPORTED' | 'EVIDENCE_LINKED' | 'VERIFIED'>;
    created_at: CreatedAt;
  };
  'career.career_goal': {
    id: Generated<string>;
    user_id: string;
    title: string;
    target_role_title: string;
    horizon_months: number | null;
    priority: Generated<'PRIMARY' | 'SECONDARY' | 'EXPLORATORY'>;
    status: Generated<'ACTIVE' | 'PAUSED' | 'ACHIEVED' | 'ARCHIVED'>;
    notes: string | null;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'career.saved_opportunity': {
    id: Generated<string>;
    user_id: string;
    job_id: string;
    note: string | null;
    saved_at: CreatedAt;
  };
  'career.match_evaluation': {
    id: Generated<string>;
    job_id: string;
    candidate_id: string;
    rule_version: Generated<string>;
    summary_counts: Record<string, number>;
    evaluated_at: CreatedAt;
  };
  'career.match_requirement_result': {
    id: Generated<string>;
    evaluation_id: string;
    skill_id: number | null;
    job_requirement_id: string | null;
    requirement_label: string;
    requirement_type: 'REQUIRED' | 'PREFERRED';
    support_level:
      'SUPPORTED' | 'PARTIALLY_SUPPORTED' | 'SELF_REPORTED' | 'NO_EVIDENCE' | 'MISSING';
    explanation: string;
  };
  'career.match_evidence_reference': {
    id: Generated<string>;
    match_requirement_result_id: string;
    skill_evidence_id: string | null;
    project_evidence_id: string | null;
    title_snapshot: string;
    evidence_url_snapshot: string | null;
    status_at_eval: string;
  };
  'career.job_application': {
    id: Generated<string>;
    reference_code: string;
    job_id: string;
    candidate_id: string;
    status: Generated<
      | 'SUBMITTED'
      | 'UNDER_REVIEW'
      | 'SHORTLISTED'
      | 'ASSESSMENT'
      | 'INTERVIEW'
      | 'SELECTED'
      | 'REJECTED'
      | 'WITHDRAWN'
    >;
    cover_note: string | null;
    recruiter_contact_ref: string | null;
    profile_snapshot: Record<string, unknown>;
    match_evaluation_id: string | null;
    submitted_at: CreatedAt;
    updated_at: Generated<Date>;
    withdrawn_at: Date | null;
  };
  'career.application_evidence': {
    id: Generated<string>;
    application_id: string;
    skill_evidence_id: string | null;
    project_evidence_id: string | null;
    evidence_snapshot: Record<string, unknown>;
  };
  'career.application_status_history': {
    id: Generated<string>;
    application_id: string;
    previous_status: string | null;
    new_status: string;
    actor_id: string | null;
    actor_scope: 'CANDIDATE' | 'EMPLOYER' | 'ADMIN' | 'SYSTEM';
    reason: string | null;
    visible_to_candidate: Generated<boolean>;
    occurred_at: CreatedAt;
  };
  'career.application_note': {
    id: Generated<string>;
    application_id: string;
    author_id: string;
    scope: 'CANDIDATE_PRIVATE' | 'EMPLOYER_INTERNAL';
    body: string;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'career.application_reminder': {
    id: Generated<string>;
    application_id: string;
    user_id: string;
    remind_at: Date;
    note: string;
    completed_at: Date | null;
    created_at: CreatedAt;
  };
  'career.candidate_discoverability': {
    user_id: string;
    is_discoverable: Generated<boolean>;
    consent_recorded_at: Date | null;
    consent_version: string | null;
    allowed_fields: Generated<Record<string, boolean>>;
    updated_at: Generated<Date>;
  };
  'career.candidate_discovery_preference': {
    user_id: string;
    target_roles: Generated<string[]>;
    preferred_arrangements: Generated<string[]>;
    preferred_locations: Generated<string[]>;
    opportunity_types: Generated<string[]>;
    updated_at: Generated<Date>;
  };
  'career.employer_invitation': {
    id: Generated<string>;
    employer_id: string;
    sender_id: string | null;
    candidate_id: string;
    job_id: string | null;
    message: string;
    status: Generated<'PENDING' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN' | 'EXPIRED'>;
    candidate_response_note: string | null;
    responded_at: Date | null;
    expires_at: Generated<Date>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'career.invitation_status_history': {
    id: Generated<string>;
    invitation_id: string;
    previous_status: string | null;
    new_status: string;
    actor_id: string | null;
    reason: string | null;
    occurred_at: CreatedAt;
  };
  'career.assessment': {
    id: Generated<string>;
    employer_id: string;
    job_id: string | null;
    created_by: string | null;
    title: string;
    instructions: string;
    submission_type: Generated<'TEXT' | 'LINK' | 'TEXT_OR_LINK'>;
    estimated_minutes: number | null;
    accessibility_notes: string | null;
    status: Generated<'ACTIVE' | 'ARCHIVED'>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'career.assessment_assignment': {
    id: Generated<string>;
    assessment_id: string;
    application_id: string;
    assigned_by: string | null;
    deadline_at: Date;
    status: Generated<'ASSIGNED' | 'SUBMITTED' | 'REVIEWED' | 'CANCELLED'>;
    assigned_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'career.assessment_submission': {
    id: Generated<string>;
    assignment_id: string;
    candidate_id: string;
    response_text: string | null;
    artifact_url: string | null;
    submitted_at: Generated<Date>;
  };
  'career.assessment_review': {
    id: Generated<string>;
    submission_id: string;
    reviewer_id: string | null;
    outcome_label: 'STRONG_FIT' | 'MEETS_EXPECTATIONS' | 'NEEDS_DISCUSSION' | 'INSUFFICIENT';
    feedback_text: string;
    internal_notes: string | null;
    reviewed_at: Generated<Date>;
  };
  'career.interview': {
    id: Generated<string>;
    application_id: string;
    employer_id: string;
    scheduled_by: string | null;
    title: string;
    interview_mode: Generated<'VIDEO' | 'PHONE' | 'IN_PERSON' | 'PANEL'>;
    starts_at: Date;
    ends_at: Date;
    timezone: Generated<string>;
    location_or_link: string | null;
    instructions: string | null;
    status: Generated<'SCHEDULED' | 'RESCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW'>;
    cancellation_reason: string | null;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'career.interview_participant': {
    id: Generated<string>;
    interview_id: string;
    user_id: string;
    participant_role: 'CANDIDATE' | 'INTERVIEWER' | 'OBSERVER';
    response_status: Generated<'PENDING' | 'CONFIRMED' | 'DECLINED'>;
  };
  'career.interview_feedback': {
    id: Generated<string>;
    interview_id: string;
    author_id: string | null;
    recommendation: 'ADVANCE' | 'HOLD' | 'DO_NOT_ADVANCE';
    strengths: string | null;
    concerns: string | null;
    notes: string | null;
    submitted_at: Generated<Date>;
  };
  'career.talent_pool': {
    id: Generated<string>;
    employer_id: string;
    name: string;
    description: string | null;
    created_by: string | null;
    created_at: CreatedAt;
  };
  'career.talent_pool_candidate': {
    id: Generated<string>;
    pool_id: string;
    candidate_id: string;
    added_by: string | null;
    tags: Generated<string[]>;
    availability_note: string | null;
    added_at: CreatedAt;
  };
  'career.talent_pool_note': {
    id: Generated<string>;
    pool_candidate_id: string;
    author_id: string | null;
    body: string;
    created_at: CreatedAt;
  };
  'career.role_blueprint': {
    id: Generated<string>;
    code: string;
    title: string;
    category: string;
    seniority: 'ENTRY' | 'MID' | 'SENIOR' | 'LEAD';
    summary: string;
    next_roles: Generated<string[]>;
    suggested_projects: Generated<string[]>;
    is_illustrative: Generated<boolean>;
  };
  'career.role_skill_requirement': {
    id: Generated<string>;
    role_blueprint_id: string;
    skill_id: number;
    importance: Generated<'CORE' | 'RECOMMENDED' | 'OPTIONAL'>;
    target_level: Generated<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'>;
    rationale: string;
  };
  'career.career_roadmap': {
    id: Generated<string>;
    user_id: string;
    career_goal_id: string | null;
    role_blueprint_id: string | null;
    target_role_title: string;
    horizon_months: Generated<number>;
    generated_by: Generated<'RULES_ENGINE' | 'USER'>;
    status: Generated<'ACTIVE' | 'COMPLETED' | 'ARCHIVED'>;
    notes: string | null;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'career.learning_resource_catalog': {
    id: Generated<string>;
    skill_id: number | null;
    title: string;
    provider: string;
    resource_type: 'COURSE' | 'ARTICLE' | 'VIDEO' | 'PROJECT_GUIDE' | 'DOCUMENTATION';
    level: Generated<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'>;
    url: string;
    description: string;
    is_fallback_catalog: Generated<boolean>;
    source_module: Generated<'U_LEARN' | 'FALLBACK_CATALOG'>;
  };
  'career.career_roadmap_step': {
    id: Generated<string>;
    roadmap_id: string;
    skill_id: number | null;
    learning_resource_id: string | null;
    step_order: number;
    title: string;
    description: string;
    rationale: string;
    step_type: 'LEARN' | 'BUILD_PROJECT' | 'ADD_EVIDENCE' | 'APPLY' | 'PREPARE';
    status: Generated<'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED'>;
    completed_at: Date | null;
  };
  'career.skill_gap_assessment': {
    id: Generated<string>;
    user_id: string;
    role_blueprint_id: string | null;
    job_id: string | null;
    summary: Record<string, unknown>;
    created_at: CreatedAt;
  };
  'career.learning_recommendation': {
    id: Generated<string>;
    user_id: string;
    skill_id: number | null;
    resource_id: string;
    source_module: Generated<'U_LEARN' | 'FALLBACK_CATALOG'>;
    reason: string;
    status: Generated<'SUGGESTED' | 'SAVED' | 'IN_PROGRESS' | 'COMPLETED' | 'DISMISSED'>;
    updated_at: Generated<Date>;
  };
  'career.interview_question': {
    id: Generated<string>;
    role_blueprint_id: string | null;
    skill_id: number | null;
    category: 'TECHNICAL' | 'BEHAVIOURAL' | 'COMMUNICATION';
    difficulty: Generated<'ENTRY' | 'MID' | 'SENIOR'>;
    prompt: string;
    guidance_notes: string;
    learning_url: string | null;
    is_demo_seed: Generated<boolean>;
  };
  'career.interview_practice_entry': {
    id: Generated<string>;
    user_id: string;
    question_id: string;
    saved: Generated<boolean>;
    self_rating: number | null;
    response_notes: string | null;
    practice_count: Generated<number>;
    last_practiced_at: Date | null;
    updated_at: Generated<Date>;
  };
  'career.career_scenario': {
    id: Generated<string>;
    user_id: string;
    title: string;
    notes: string | null;
    created_at: CreatedAt;
  };
  'career.career_scenario_comparison': {
    id: Generated<string>;
    scenario_id: string;
    role_blueprint_id: string;
    skill_overlap_summary: Record<string, unknown>;
  };
  'career.moderation_report': {
    id: Generated<string>;
    reporter_id: string | null;
    target_type: 'JOB' | 'EMPLOYER' | 'RECRUITER' | 'CANDIDATE_EVIDENCE' | 'OTHER';
    target_id: string;
    reason_code:
      | 'MISLEADING_INFO'
      | 'SCAM_SUSPECTED'
      | 'DUPLICATE_SPAM'
      | 'HARASSMENT_ABUSE'
      | 'INAPPROPRIATE_CONTENT'
      | 'UNVERIFIED_CLAIM'
      | 'OTHER';
    description: string;
    status: Generated<'OPEN' | 'IN_REVIEW' | 'ACTION_TAKEN' | 'DISMISSED'>;
    assigned_admin_id: string | null;
    resolution_notes: string | null;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
    resolved_at: Date | null;
  };
  'career.verification_review': {
    id: Generated<string>;
    subject_type: 'EMPLOYER' | 'RECRUITER' | 'JOB' | 'SKILL_EVIDENCE';
    subject_id: string;
    reviewer_id: string | null;
    previous_status: string | null;
    new_status: string;
    checklist: Generated<Record<string, boolean>>;
    review_notes: string | null;
    reviewed_at: CreatedAt;
  };
  // --- U LEARN schema (Phase 1 core, strictly zero-AI) ---
  'learn.organisation': {
    id: Generated<string>;
    name: string;
    slug: string;
    org_type: Generated<'SCHOOL' | 'COLLEGE' | 'UNIVERSITY' | 'TRAINING_INSTITUTE' | 'CORPORATE'>;
    description: string | null;
    website_url: string | null;
    country: Generated<string>;
    verification_status: Generated<'VERIFICATION_PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED'>;
    is_demo: Generated<boolean>;
    created_by: string | null;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
    deleted_at: Date | null;
  };
  'learn.organisation_member': {
    id: Generated<string>;
    organisation_id: string;
    user_id: string;
    org_role: 'ORG_ADMIN' | 'COORDINATOR' | 'INSTRUCTOR' | 'LEARNER';
    status: Generated<'ACTIVE' | 'REMOVED'>;
    created_at: CreatedAt;
  };
  'learn.instructor_profile': {
    user_id: string;
    bio: string | null;
    expertise_summary: string | null;
    qualifications: string | null;
    website_url: string | null;
    verification_status: Generated<'VERIFICATION_PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED'>;
    verified_by: string | null;
    verified_at: Date | null;
    verification_notes: string | null;
    updated_at: Generated<Date>;
  };
  'learn.course_category': {
    id: Generated<number>;
    parent_id: number | null;
    slug: string;
    name: string;
    description: string | null;
    sort_order: Generated<number>;
    is_active: Generated<boolean>;
  };
  'learn.course': {
    id: Generated<string>;
    instructor_id: string;
    organisation_id: string | null;
    category_id: number | null;
    slug: string;
    title: string;
    subtitle: string | null;
    description: string;
    language_code: Generated<'en' | 'te' | 'hi'>;
    difficulty: Generated<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'>;
    course_type: Generated<
      | 'VIDEO'
      | 'DOCUMENT'
      | 'TEXT'
      | 'RECORDED_CLASS'
      | 'INTERACTIVE'
      | 'EXTERNAL'
      | 'PRACTICAL'
      | 'PROJECT_BASED'
    >;
    estimated_minutes: Generated<number>;
    thumbnail_url: string | null;
    preview_url: string | null;
    learning_outcomes: Generated<string[]>;
    certificate_enabled: Generated<boolean>;
    price_cents: number | null;
    currency: Generated<string>;
    status: Generated<
      'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'PUBLISHED' | 'ARCHIVED'
    >;
    is_demo: Generated<boolean>;
    published_at: Date | null;
    version: Generated<number>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
    deleted_at: Date | null;
  };
  'learn.course_translation': {
    id: Generated<string>;
    course_id: string;
    language_code: 'en' | 'te' | 'hi';
    title: string;
    subtitle: string | null;
    description: string;
    learning_outcomes: Generated<string[]>;
    source: Generated<'HUMAN_AUTHORED'>;
  };
  'learn.course_skill': {
    course_id: string;
    skill_id: number;
  };
  'learn.course_prerequisite': {
    course_id: string;
    prerequisite_course_id: string;
  };
  'learn.course_module': {
    id: Generated<string>;
    course_id: string;
    title: string;
    description: string | null;
    sort_order: Generated<number>;
    created_at: CreatedAt;
  };
  'learn.lesson': {
    id: Generated<string>;
    module_id: string;
    title: string;
    lesson_type: Generated<
      'VIDEO' | 'DOCUMENT' | 'TEXT' | 'RECORDED_CLASS' | 'INTERACTIVE' | 'EXTERNAL' | 'PRACTICAL'
    >;
    content_text: string | null;
    media_url: string | null;
    transcript_text: string | null;
    subtitle_url: string | null;
    duration_minutes: Generated<number>;
    is_preview: Generated<boolean>;
    sort_order: Generated<number>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'learn.learning_resource': {
    id: Generated<string>;
    course_id: string | null;
    lesson_id: string | null;
    category_id: number | null;
    created_by: string | null;
    title: string;
    description: string;
    resource_type: Generated<
      'ARTICLE' | 'VIDEO' | 'BOOK' | 'DOCUMENTATION' | 'REPO' | 'SLIDES' | 'EXTERNAL_COURSE'
    >;
    difficulty: Generated<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'>;
    language_code: Generated<'en' | 'te' | 'hi'>;
    url: string;
    is_published: Generated<boolean>;
    is_demo: Generated<boolean>;
    created_at: CreatedAt;
  };
  'learn.saved_resource': {
    id: Generated<string>;
    user_id: string;
    target_type: 'COURSE' | 'RESOURCE' | 'PATH' | 'PROJECT';
    target_id: string;
    note: string | null;
    saved_at: CreatedAt;
  };
  'learn.course_enrolment': {
    id: Generated<string>;
    course_id: string;
    user_id: string;
    organisation_id: string | null;
    status: Generated<'ACTIVE' | 'COMPLETED' | 'DROPPED'>;
    enrolled_at: CreatedAt;
    completed_at: Date | null;
  };
  'learn.lesson_progress': {
    id: Generated<string>;
    enrolment_id: string;
    lesson_id: string;
    status: Generated<'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED'>;
    time_spent_seconds: Generated<number>;
    completed_at: Date | null;
    updated_at: Generated<Date>;
  };
  'learn.course_review': {
    id: Generated<string>;
    course_id: string;
    user_id: string;
    rating: number;
    comment: string | null;
    is_visible: Generated<boolean>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'learn.course_publishing_request': {
    id: Generated<string>;
    course_id: string;
    submitted_by: string | null;
    status: Generated<'PENDING' | 'APPROVED' | 'REJECTED'>;
    submission_notes: string | null;
    reviewer_id: string | null;
    review_notes: string | null;
    submitted_at: CreatedAt;
    reviewed_at: Date | null;
  };
  'learn.course_version': {
    id: Generated<string>;
    course_id: string;
    version_number: number;
    snapshot: Record<string, unknown>;
    created_by: string | null;
    created_at: CreatedAt;
  };
  // --- U LEARN Phase 2 & 3 tables (strictly zero-AI) ---
  'learn.learning_path': {
    id: Generated<string>;
    created_by: string | null;
    category_id: number | null;
    slug: string;
    title: string;
    description: string;
    path_type: Generated<
      | 'BEGINNER'
      | 'INTERMEDIATE'
      | 'ADVANCED'
      | 'SKILL'
      | 'ACADEMIC'
      | 'TECHNOLOGY'
      | 'BUSINESS'
      | 'COMMUNICATION'
    >;
    difficulty: Generated<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'>;
    language_code: Generated<'en' | 'te' | 'hi'>;
    learning_objectives: Generated<string[]>;
    estimated_hours: Generated<number>;
    completion_criteria: Generated<string>;
    status: Generated<'DRAFT' | 'PUBLISHED' | 'ARCHIVED'>;
    is_demo: Generated<boolean>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'learn.learning_path_stage': {
    id: Generated<string>;
    path_id: string;
    stage_order: number;
    title: string;
    description: string | null;
    stage_type: Generated<'COURSE' | 'PRACTICAL' | 'PROJECT' | 'ASSESSMENT'>;
    course_id: string | null;
    required_skill_id: number | null;
    is_required: Generated<boolean>;
    depends_on_stage_order: number | null;
  };
  'learn.learning_path_enrolment': {
    id: Generated<string>;
    path_id: string;
    user_id: string;
    status: Generated<'ACTIVE' | 'COMPLETED' | 'DROPPED'>;
    completed_stage_ids: Generated<string[]>;
    enrolled_at: CreatedAt;
    completed_at: Date | null;
  };
  'learn.project': {
    id: Generated<string>;
    created_by: string | null;
    category_id: number | null;
    course_id: string | null;
    slug: string;
    title: string;
    problem_statement: string;
    description: string;
    difficulty: Generated<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'>;
    language_code: Generated<'en' | 'te' | 'hi'>;
    required_skills: Generated<string[]>;
    objectives: Generated<string[]>;
    estimated_hours: Generated<number>;
    deadline_days: Generated<number>;
    status: Generated<'DRAFT' | 'PUBLISHED' | 'ARCHIVED'>;
    is_demo: Generated<boolean>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'learn.project_task': {
    id: Generated<string>;
    project_id: string;
    task_order: number;
    title: string;
    description: string | null;
  };
  'learn.project_milestone': {
    id: Generated<string>;
    project_id: string;
    milestone_order: number;
    title: string;
    deliverable_note: string | null;
    due_day: Generated<number>;
  };
  'learn.project_enrolment': {
    id: Generated<string>;
    project_id: string;
    user_id: string;
    status: Generated<
      'IN_PROGRESS' | 'SUBMITTED' | 'UNDER_REVIEW' | 'CHANGES_REQUESTED' | 'COMPLETED' | 'DROPPED'
    >;
    completed_task_ids: Generated<string[]>;
    is_public_showcase: Generated<boolean>;
    enrolled_at: CreatedAt;
    completed_at: Date | null;
  };
  'learn.project_submission': {
    id: Generated<string>;
    enrolment_id: string;
    milestone_id: string | null;
    submission_type: Generated<'MILESTONE' | 'FINAL'>;
    summary: string;
    repo_url: string | null;
    live_url: string | null;
    attachment_url: string | null;
    status: Generated<'SUBMITTED' | 'UNDER_REVIEW' | 'CHANGES_REQUESTED' | 'APPROVED'>;
    submitted_at: CreatedAt;
  };
  'learn.project_review': {
    id: Generated<string>;
    submission_id: string;
    reviewer_id: string;
    reviewer_role: Generated<'INSTRUCTOR' | 'MENTOR' | 'ADMIN'>;
    decision: 'APPROVED' | 'CHANGES_REQUESTED';
    score: number | null;
    feedback: string;
    reviewed_at: CreatedAt;
  };
  'learn.assessment': {
    id: Generated<string>;
    course_id: string | null;
    organisation_id: string | null;
    created_by: string | null;
    title: string;
    description: string;
    assessment_type: Generated<'QUIZ' | 'TIMED_EXAM' | 'MOCK_EXAM' | 'ASSIGNMENT' | 'PRACTICAL'>;
    difficulty: Generated<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'>;
    duration_minutes: Generated<number>;
    passing_score_percent: Generated<number>;
    negative_marking_percent: Generated<string>;
    attempt_limit: Generated<number>;
    shuffle_questions: Generated<boolean>;
    publish_results_immediately: Generated<boolean>;
    status: Generated<'DRAFT' | 'PUBLISHED' | 'ARCHIVED'>;
    is_demo: Generated<boolean>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'learn.question': {
    id: Generated<string>;
    assessment_id: string | null;
    created_by: string | null;
    category: Generated<string>;
    question_type:
      'MCQ' | 'MULTI_SELECT' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'LONG_ANSWER' | 'CODING_PROMPT';
    difficulty: Generated<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'>;
    prompt: string;
    explanation: string | null;
    marks: Generated<string>;
    sort_order: Generated<number>;
    created_at: CreatedAt;
  };
  'learn.question_option': {
    id: Generated<string>;
    question_id: string;
    option_text: string;
    is_correct: Generated<boolean>;
    sort_order: Generated<number>;
  };
  'learn.assessment_attempt': {
    id: Generated<string>;
    assessment_id: string;
    user_id: string;
    attempt_number: number;
    question_order: Generated<string[]>;
    status: Generated<'IN_PROGRESS' | 'SUBMITTED' | 'PENDING_MANUAL_REVIEW' | 'GRADED'>;
    started_at: CreatedAt;
    expires_at: Date | null;
    submitted_at: Date | null;
  };
  'learn.answer': {
    id: Generated<string>;
    attempt_id: string;
    question_id: string;
    selected_option_ids: Generated<string[]>;
    text_answer: string | null;
    is_correct: boolean | null;
    marks_awarded: string | null;
    reviewer_feedback: string | null;
    graded_by: string | null;
    graded_at: Date | null;
  };
  'learn.assessment_result': {
    attempt_id: string;
    total_marks: string;
    earned_marks: string;
    percentage: string;
    passed: boolean;
    published: Generated<boolean>;
    finalized_at: CreatedAt;
  };
  'learn.certificate_template': {
    id: Generated<string>;
    slug: string;
    name: string;
    issuing_authority: Generated<string>;
    disclaimer: Generated<string>;
    is_default: Generated<boolean>;
    created_at: CreatedAt;
  };
  'learn.certificate': {
    id: Generated<string>;
    certificate_code: string;
    user_id: string;
    template_id: string | null;
    certificate_type:
      'COURSE_COMPLETION' | 'ASSESSMENT_PASS' | 'PROJECT_COMPLETION' | 'PATH_COMPLETION';
    source_id: string;
    title: string;
    criteria_summary: string;
    issuing_organisation: Generated<string>;
    status: Generated<'ACTIVE' | 'REVOKED'>;
    revocation_reason: string | null;
    revoked_by: string | null;
    revoked_at: Date | null;
    issued_at: CreatedAt;
  };
  'learn.certificate_verification': {
    id: Generated<string>;
    certificate_code: string;
    certificate_id: string | null;
    outcome: 'VALID' | 'REVOKED' | 'NOT_FOUND';
    verified_at: CreatedAt;
  };
  'learn.achievement_badge': {
    id: Generated<string>;
    slug: string;
    name: string;
    description: string;
    icon_name: Generated<string>;
    criteria_rule: string;
  };
  'learn.user_achievement': {
    id: Generated<string>;
    user_id: string;
    badge_id: string;
    source_reference: string | null;
    awarded_at: CreatedAt;
  };
  'learn.mentor_profile': {
    user_id: string;
    headline: string;
    bio: string | null;
    expertise: Generated<string[]>;
    qualifications: string | null;
    experience_years: Generated<number>;
    languages: Generated<string[]>;
    session_modes: Generated<string[]>;
    verification_status: Generated<'VERIFICATION_PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED'>;
    verified_by: string | null;
    verified_at: Date | null;
    verification_notes: string | null;
    updated_at: Generated<Date>;
  };
  'learn.mentor_availability': {
    id: Generated<string>;
    mentor_id: string;
    starts_at: Date;
    ends_at: Date;
    session_mode: Generated<'ONLINE' | 'IN_PERSON'>;
    meeting_note: string | null;
    is_booked: Generated<boolean>;
  };
  'learn.mentor_booking': {
    id: Generated<string>;
    slot_id: string | null;
    mentor_id: string;
    learner_id: string;
    topic: string;
    learner_notes: string | null;
    scheduled_start: Date;
    scheduled_end: Date;
    session_mode: Generated<'ONLINE' | 'IN_PERSON'>;
    meeting_link: string | null;
    status: Generated<'REQUESTED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'DECLINED'>;
    mentor_notes: string | null;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'learn.mentor_feedback': {
    id: Generated<string>;
    booking_id: string;
    author_id: string;
    author_role: 'LEARNER' | 'MENTOR';
    rating: number;
    comment: string | null;
    created_at: CreatedAt;
  };
  'learn.study_note': {
    id: Generated<string>;
    user_id: string;
    course_id: string | null;
    topic: string;
    title: string;
    body: string;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'learn.revision_card': {
    id: Generated<string>;
    user_id: string;
    topic: Generated<string>;
    front_text: string;
    back_text: string;
    ease_factor: Generated<string>;
    interval_days: Generated<number>;
    repetitions: Generated<number>;
    due_at: Generated<Date>;
    last_reviewed_at: Date | null;
    last_quality: number | null;
    created_at: CreatedAt;
  };
  'learn.revision_streak': {
    user_id: string;
    current_streak_days: Generated<number>;
    longest_streak_days: Generated<number>;
    total_reviews: Generated<number>;
    last_study_date: string | null;
  };
  'learn.org_department': {
    id: Generated<string>;
    organisation_id: string;
    name: string;
    code: string | null;
    description: string | null;
    created_at: CreatedAt;
  };
  'learn.org_batch': {
    id: Generated<string>;
    organisation_id: string;
    department_id: string | null;
    name: string;
    instructor_id: string | null;
    start_date: string | null;
    end_date: string | null;
    status: Generated<'ACTIVE' | 'COMPLETED' | 'ARCHIVED'>;
    created_at: CreatedAt;
  };
  'learn.org_batch_member': {
    batch_id: string;
    user_id: string;
    joined_at: CreatedAt;
  };
  'learn.org_course_assignment': {
    id: Generated<string>;
    organisation_id: string;
    batch_id: string;
    course_id: string;
    assigned_by: string | null;
    due_date: string | null;
    assigned_at: CreatedAt;
  };
  'learn.career_bridge_setting': {
    user_id: string;
    share_courses: Generated<boolean>;
    share_projects: Generated<boolean>;
    share_assessments: Generated<boolean>;
    share_certificates: Generated<boolean>;
    share_badges: Generated<boolean>;
    public_portfolio_enabled: Generated<boolean>;
    updated_at: Generated<Date>;
  };
  'learn.lab_exercise': {
    id: Generated<string>;
    course_id: string | null;
    created_by: string | null;
    slug: string;
    title: string;
    language: 'HTML' | 'CSS' | 'JAVASCRIPT' | 'PYTHON' | 'SQL';
    difficulty: Generated<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'>;
    instructions: string;
    starter_code: Generated<string>;
    sample_input: string | null;
    expected_output: string | null;
    test_cases: Generated<Record<string, unknown>[]>;
    execution_mode: Generated<'BROWSER_SANDBOX' | 'CONTAINER_SANDBOX_REQUIRED'>;
    status: Generated<'DRAFT' | 'PUBLISHED' | 'ARCHIVED'>;
    is_demo: Generated<boolean>;
    created_at: CreatedAt;
  };
  'learn.lab_submission': {
    id: Generated<string>;
    exercise_id: string;
    user_id: string;
    code: string;
    status: Generated<'SAVED' | 'COMPLETED' | 'PENDING_SANDBOX'>;
    self_check_notes: string | null;
    submitted_at: CreatedAt;
  };
  'learn.lab_execution_record': {
    id: Generated<string>;
    submission_id: string | null;
    exercise_id: string;
    user_id: string;
    execution_mode: string;
    outcome: 'CLIENT_PREVIEWED' | 'SANDBOX_UNCONFIGURED' | 'BLOCKED';
    detail: string | null;
    created_at: CreatedAt;
  };
  'learn.live_session': {
    id: Generated<string>;
    host_id: string;
    course_id: string | null;
    title: string;
    description: string;
    session_type: Generated<'CLASS' | 'WEBINAR' | 'WORKSHOP' | 'DOUBT_CLEARING'>;
    language_code: Generated<'en' | 'te' | 'hi'>;
    starts_at: Date;
    ends_at: Date;
    capacity: Generated<number>;
    meeting_url: string | null;
    recording_url: string | null;
    materials_url: string | null;
    status: Generated<'SCHEDULED' | 'LIVE' | 'COMPLETED' | 'CANCELLED'>;
    is_demo: Generated<boolean>;
    created_at: CreatedAt;
  };
  'learn.session_registration': {
    id: Generated<string>;
    session_id: string;
    user_id: string;
    registered_at: CreatedAt;
  };
  'learn.session_attendance': {
    id: Generated<string>;
    session_id: string;
    user_id: string;
    status: Generated<'PRESENT' | 'ABSENT' | 'LATE'>;
    recorded_by: string | null;
    recorded_at: Generated<Date>;
  };
  'learn.community': {
    id: Generated<string>;
    slug: string;
    name: string;
    description: string;
    community_type: Generated<'SUBJECT' | 'COURSE' | 'STUDY_GROUP'>;
    course_id: string | null;
    category_id: number | null;
    created_by: string | null;
    is_active: Generated<boolean>;
    is_demo: Generated<boolean>;
    created_at: CreatedAt;
  };
  'learn.discussion': {
    id: Generated<string>;
    community_id: string;
    author_id: string;
    post_type: Generated<'DISCUSSION' | 'QUESTION' | 'ANNOUNCEMENT' | 'RESOURCE'>;
    title: string;
    body: string;
    resource_url: string | null;
    is_pinned: Generated<boolean>;
    is_hidden: Generated<boolean>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'learn.discussion_reply': {
    id: Generated<string>;
    discussion_id: string;
    author_id: string;
    body: string;
    is_instructor_answer: Generated<boolean>;
    is_hidden: Generated<boolean>;
    created_at: CreatedAt;
  };
  'learn.discussion_reaction': {
    discussion_id: string;
    user_id: string;
    reaction: Generated<'LIKE' | 'HELPFUL'>;
    created_at: CreatedAt;
  };
  'learn.community_report': {
    id: Generated<string>;
    reporter_id: string | null;
    target_type: 'DISCUSSION' | 'REPLY';
    target_id: string;
    reason: string;
    status: Generated<'OPEN' | 'REVIEWED' | 'HIDDEN' | 'DISMISSED'>;
    reviewed_by: string | null;
    resolution_notes: string | null;
    created_at: CreatedAt;
    reviewed_at: Date | null;
  };
  // --- U CHAT schema (isolated, strictly zero-AI) ---
  'chat.user_presence': {
    user_id: string;
    status: Generated<'ONLINE' | 'AWAY' | 'OFFLINE'>;
    last_seen_at: Generated<Date>;
    updated_at: Generated<Date>;
  };
  'chat.user_privacy_setting': {
    user_id: string;
    show_online: Generated<boolean>;
    show_last_seen: Generated<boolean>;
    send_read_receipts: Generated<boolean>;
    send_typing_indicators: Generated<boolean>;
    allow_message_requests: Generated<boolean>;
    allow_group_invites: Generated<boolean>;
    updated_at: Generated<Date>;
  };
  'chat.user_notification_setting': {
    user_id: string;
    direct_messages: Generated<boolean>;
    mentions: Generated<boolean>;
    group_invites: Generated<boolean>;
    workroom_updates: Generated<boolean>;
    channel_posts: Generated<boolean>;
    action_requests: Generated<boolean>;
    meeting_reminders: Generated<boolean>;
    updated_at: Generated<Date>;
  };
  'chat.user_block': {
    blocker_id: string;
    blocked_id: string;
    reason: string | null;
    created_at: CreatedAt;
  };
  'chat.conversation': {
    id: Generated<string>;
    kind: 'DIRECT' | 'GROUP' | 'WORKROOM' | 'CHANNEL';
    workroom_type:
      'PROJECT' | 'FREELANCE' | 'LEARNING' | 'HIRING' | 'ORGANISATION' | 'PROFESSIONAL' | null;
    channel_visibility: 'PUBLIC' | 'PRIVATE' | 'INVITE_ONLY' | null;
    title: string | null;
    description: string | null;
    priority_category: Generated<'PERSONAL' | 'PROFESSIONAL' | 'WORKROOM' | 'CHANNEL'>;
    context_module: 'U_LEARN' | 'U_CAREER' | 'U_FREELANCING' | 'U_CONNECT' | 'ORGANISATION' | null;
    context_type: string | null;
    context_id: string | null;
    context_title: string | null;
    context_status: string | null;
    context_url: string | null;
    is_archived: Generated<boolean>;
    is_demo: Generated<boolean>;
    created_by: string | null;
    last_message_at: Generated<Date>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'chat.conversation_member': {
    conversation_id: string;
    user_id: string;
    member_role: Generated<'OWNER' | 'ADMIN' | 'MODERATOR' | 'MEMBER'>;
    request_status: Generated<'PENDING' | 'ACCEPTED' | 'DECLINED'>;
    can_post: Generated<boolean>;
    is_muted: Generated<boolean>;
    is_archived: Generated<boolean>;
    is_pinned: Generated<boolean>;
    is_starred: Generated<boolean>;
    is_important: Generated<boolean>;
    last_read_message_id: string | null;
    last_read_at: Date | null;
    joined_at: CreatedAt;
    removed_at: Date | null;
  };
  'chat.message': {
    id: Generated<string>;
    conversation_id: string;
    sender_id: string | null;
    client_id: string;
    message_type: Generated<'TEXT' | 'FILE' | 'ACTION' | 'ANNOUNCEMENT' | 'POLL' | 'SYSTEM'>;
    body: string;
    reply_to_id: string | null;
    forwarded_from_id: string | null;
    forwarded_label: string | null;
    mentioned_user_ids: Generated<string[]>;
    edited_at: Date | null;
    deleted_at: Date | null;
    created_at: CreatedAt;
  };
  'chat.message_reaction': {
    message_id: string;
    user_id: string;
    emoji: string;
    created_at: CreatedAt;
  };
  'chat.message_pin': {
    conversation_id: string;
    message_id: string;
    pinned_by: string | null;
    pinned_at: CreatedAt;
  };
  'chat.saved_message': {
    user_id: string;
    message_id: string;
    note: string | null;
    saved_at: CreatedAt;
  };
  'chat.attachment': {
    id: Generated<string>;
    conversation_id: string;
    message_id: string | null;
    uploader_id: string | null;
    original_name: string;
    storage_name: string;
    mime_type: string;
    size_bytes: number;
    deleted_at: Date | null;
    created_at: CreatedAt;
  };
  'chat.workroom_task': {
    id: Generated<string>;
    conversation_id: string;
    title: string;
    description: string | null;
    assignee_id: string | null;
    created_by: string | null;
    status: Generated<'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'>;
    due_date: string | null;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'chat.workroom_activity': {
    id: Generated<string>;
    conversation_id: string;
    actor_id: string | null;
    event_type: string;
    summary: string;
    created_at: CreatedAt;
  };
  'chat.channel_poll': {
    id: Generated<string>;
    conversation_id: string;
    message_id: string | null;
    created_by: string | null;
    question: string;
    options: string[];
    is_closed: Generated<boolean>;
    created_at: CreatedAt;
  };
  'chat.channel_poll_vote': {
    poll_id: string;
    user_id: string;
    option_index: number;
    voted_at: Generated<Date>;
  };
  'chat.action_message': {
    id: Generated<string>;
    conversation_id: string;
    message_id: string | null;
    creator_id: string | null;
    action_type:
      | 'TASK'
      | 'MEETING_INVITE'
      | 'APPOINTMENT'
      | 'APPROVAL'
      | 'POLL'
      | 'DEADLINE'
      | 'EVENT'
      | 'DOC_REVIEW'
      | 'MILESTONE';
    title: string;
    details: string | null;
    due_at: Date | null;
    status: Generated<'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED'>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'chat.action_response': {
    action_id: string;
    user_id: string;
    response: 'ACCEPTED' | 'REJECTED' | 'COMPLETED';
    note: string | null;
    responded_at: Generated<Date>;
  };
  'chat.meeting': {
    id: Generated<string>;
    conversation_id: string | null;
    host_id: string;
    title: string;
    description: string | null;
    starts_at: Date;
    ends_at: Date;
    timezone: Generated<string>;
    meeting_url: string | null;
    status: Generated<'SCHEDULED' | 'LIVE' | 'COMPLETED' | 'CANCELLED'>;
    is_demo: Generated<boolean>;
    created_at: CreatedAt;
    updated_at: Generated<Date>;
  };
  'chat.meeting_participant': {
    meeting_id: string;
    user_id: string;
    rsvp_status: Generated<'INVITED' | 'ACCEPTED' | 'DECLINED'>;
    responded_at: Date | null;
  };
  'chat.call_session': {
    id: Generated<string>;
    conversation_id: string;
    initiator_id: string;
    call_type: Generated<'AUDIO' | 'VIDEO'>;
    status: Generated<'RINGING' | 'ACTIVE' | 'ENDED' | 'DECLINED' | 'MISSED'>;
    started_at: CreatedAt;
    ended_at: Date | null;
  };
  'chat.call_participant': {
    call_id: string;
    user_id: string;
    state: Generated<'INVITED' | 'JOINED' | 'DECLINED' | 'LEFT'>;
    updated_at: Generated<Date>;
  };
  'chat.report': {
    id: Generated<string>;
    reporter_id: string | null;
    target_type: 'MESSAGE' | 'USER' | 'GROUP' | 'CHANNEL' | 'WORKROOM';
    target_id: string;
    reason: string;
    reported_excerpt: string | null;
    status: Generated<'OPEN' | 'IN_REVIEW' | 'ACTION_TAKEN' | 'DISMISSED'>;
    assigned_moderator_id: string | null;
    resolution_notes: string | null;
    created_at: CreatedAt;
    resolved_at: Date | null;
  };
  'chat.moderation_action': {
    id: Generated<string>;
    report_id: string | null;
    moderator_id: string | null;
    action:
      | 'DISMISSED'
      | 'MESSAGE_HIDDEN'
      | 'MEMBER_RESTRICTED'
      | 'CONVERSATION_ARCHIVED'
      | 'WARNING_ISSUED';
    notes: string;
    created_at: CreatedAt;
  };
}

export type VisibilityScope =
  'PRIVATE' | 'EMPLOYER_INVITED' | 'DISCOVERABLE_EMPLOYERS' | 'SIGNED_IN_USERS';
