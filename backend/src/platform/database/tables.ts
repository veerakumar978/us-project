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
}

export type VisibilityScope =
  'PRIVATE' | 'EMPLOYER_INVITED' | 'DISCOVERABLE_EMPLOYERS' | 'SIGNED_IN_USERS';
