import { apiRequest } from './client';

export interface EmployerSummary {
  id: string;
  name: string;
  slug: string;
  industry: string | null;
  city: string | null;
  state: string | null;
  verificationStatus: string;
  isDemo: boolean;
  orgRole: string;
  memberTitle: string | null;
}

export interface JobCardItem {
  id: string;
  title: string;
  employer: {
    id: string;
    name: string;
    logoUrl: string | null;
    verificationStatus: string;
  };
  categoryName: string | null;
  opportunityType: string;
  employmentType: string;
  workArrangement: string;
  experienceLevel: string;
  minYearsExp: number | null;
  maxYearsExp: number | null;
  salary: { min: number | null; max: number | null; currency: string; period: string } | null;
  location: { city: string | null; state: string | null; country: string };
  applicationDeadline: string | null;
  externalDestinationUrl: string | null;
  verificationStatus: string;
  isDemo: boolean;
  publishedAt: string | null;
  skills: { id: number; name: string; requirementType: string }[];
  saved: boolean;
  applied: boolean;
}

export interface JobDetail {
  id: string;
  recruiterId?: string | null;
  title: string;
  description: string;
  responsibilities: string | null;
  qualifications: string | null;
  opportunityType: string;
  employmentType: string;
  workArrangement: string;
  experienceLevel: string;
  minYearsExp: number | null;
  maxYearsExp: number | null;
  salary: { min: number | null; max: number | null; currency: string; period: string } | null;
  location: { city: string | null; state: string | null; country: string };
  openings: number;
  applicationDeadline: string | null;
  applicationInstructions: string | null;
  externalDestinationUrl: string | null;
  publishedAt: string | null;
  isDemo: boolean;
  category: { id: number; name: string } | null;
  employer: {
    id: string;
    name: string;
    description: string | null;
    websiteUrl: string | null;
    logoUrl: string | null;
    industry: string | null;
    companySize: string | null;
    city: string | null;
    state: string | null;
    verificationStatus: string;
  };
  trust: {
    jobVerificationStatus: string;
    employerIdentityStatus: string;
    recruiterIdentityStatus: string;
    lastEmployerConfirmation: string | null;
    lastReviewedAt: string | null;
    salaryDisclosed: boolean;
  };
  skills: { id: number; name: string; requirementType: string }[];
  requirements: { id: string; label: string; requirementType: string; skillId: number | null }[];
  saved: boolean;
  application: { id: string; referenceCode: string; status: string } | null;
}

export interface MatchEvaluation {
  evaluationId: string;
  jobId: string;
  jobTitle: string;
  ruleVersion: string;
  disclaimer: string;
  evaluatedAt: string;
  summary: {
    supported: number;
    partiallySupported: number;
    selfReported: number;
    noEvidence: number;
    missing: number;
    total: number;
  };
  requirements: {
    skillId: number | null;
    jobRequirementId: string | null;
    label: string;
    requirementType: string;
    supportLevel: 'SUPPORTED' | 'PARTIALLY_SUPPORTED' | 'SELF_REPORTED' | 'NO_EVIDENCE' | 'MISSING';
    explanation: string;
    evidenceRefs: {
      skillEvidenceId: string | null;
      projectEvidenceId: string | null;
      title: string;
      evidenceUrl: string | null;
      status: string;
    }[];
  }[];
}

export interface CareerDna {
  identity: {
    userId: string;
    displayName: string;
    headline: string | null;
    summary: string | null;
    city: string | null;
    state: string | null;
    demoAccount: boolean;
  };
  careerProfile: {
    targetRole: string | null;
    yearsExperience: number | null;
    careerGoalSummary: string | null;
    availabilityStatus: 'ACTIVELY_LOOKING' | 'OPEN_TO_OPPORTUNITIES' | 'NOT_LOOKING';
    preferredArrangement: 'REMOTE' | 'HYBRID' | 'ONSITE' | 'ANY' | null;
    desiredLocations: string[];
    portfolioUrl: string | null;
    linkedinUrl: string | null;
    githubUrl: string | null;
    resumeUrl: string | null;
    version: number;
  };
  visibility: Record<string, string>;
  education: {
    id: string;
    institution: string;
    degree: string;
    fieldOfStudy: string | null;
    startDate: string | null;
    endDate: string | null;
    isCurrent: boolean;
    description: string | null;
  }[];
  experience: {
    id: string;
    company: string;
    roleTitle: string;
    employmentType: string | null;
    location: string | null;
    startDate: string | null;
    endDate: string | null;
    isCurrent: boolean;
    description: string | null;
    sourceModule: string;
  }[];
  skills: {
    id: string;
    skillId: number;
    name: string;
    proficiencyLevel: string;
    yearsExperience: number | null;
    evidenceStatus: string;
    isPrimary: boolean;
    evidence: {
      id: string;
      candidateSkillId: string;
      projectEvidenceId: string | null;
      evidenceType: string;
      title: string;
      evidenceUrl: string | null;
      contributionNote: string | null;
      reviewStatus: string;
      reviewedAt: string | null;
      reviewNotes: string | null;
    }[];
  }[];
  projects: {
    id: string;
    title: string;
    summary: string;
    contribution: string | null;
    repoUrl: string | null;
    liveUrl: string | null;
    portfolioUrl: string | null;
    sourceModule: string;
    completedAt: string | null;
  }[];
  certifications: {
    id: string;
    name: string;
    issuer: string;
    issueDate: string | null;
    expiryDate: string | null;
    credentialId: string | null;
    credentialUrl: string | null;
    verificationStatus: string;
  }[];
  goals: {
    id: string;
    title: string;
    targetRoleTitle: string;
    horizonMonths: number | null;
    priority: string;
    status: string;
    notes: string | null;
  }[];
  completion: { done: number; total: number; percent: number };
}

export interface NotificationItem {
  id: string;
  module: string;
  category: string;
  title: string;
  body: string;
  linkPath: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface IntegrationStatus {
  module: string;
  connected: boolean;
  mode: string;
  note: string;
}

export interface RoleBlueprint {
  id: string;
  code: string;
  title: string;
  category: string;
  seniority: string;
  summary: string;
  nextRoles: string[];
  suggestedProjects: string[];
  isIllustrative: boolean;
  skills: {
    skillId: number;
    name: string;
    importance: string;
    targetLevel: string;
    rationale: string;
  }[];
}

export interface ApiItemResult {
  id: string;
  [key: string]: unknown;
}

export interface CareerDashboardData {
  completion: { done: number; total: number; percent: number };
  identity: CareerDna['identity'];
  primaryGoal: { title: string; targetRoleTitle: string; horizonMonths: number | null } | null;
  skillsSummary: { total: number; verified: number; evidenceLinked: number; selfReported: number };
  applicationsSummary: { total: number; byStatus: Record<string, number> };
  savedJobsCount: number;
  pendingInvitationsCount: number;
  developmentProgress: { activeRoadmaps: number; stepsDone: number; stepsTotal: number };
  upcomingInterviews: {
    id: string;
    title: string;
    jobTitle: string;
    employerName: string;
    startsAt: string;
    timezone: string;
    mode: string;
  }[];
  recommendedJobs: {
    id: string;
    title: string;
    employerName: string;
    workArrangement: string;
    employmentType: string;
    locationCity: string | null;
    locationState: string | null;
    verificationStatus: string;
    isDemo: boolean;
  }[];
  recommendedLearning: {
    id: string;
    title: string;
    provider: string;
    skillName: string | null;
    level: string;
    url: string;
    description: string;
    isFallbackCatalog: boolean;
  }[];
  recentActivity: {
    id: string;
    applicationId: string;
    jobTitle: string;
    newStatus: string;
    occurredAt: string;
  }[];
  notifications: { unreadCount: number; items: NotificationItem[] };
  nextActions: { title: string; description: string; to: string }[];
  integrations: IntegrationStatus[];
}

export interface SavedJobRow {
  savedId: string;
  note: string | null;
  savedAt: string;
  applied: boolean;
  job: {
    id: string;
    title: string;
    employerName: string;
    workArrangement: string;
    locationCity: string | null;
    locationState: string | null;
    verificationStatus: string;
    salary: { min: number | null; max: number | null; currency: string; period: string } | null;
  };
}

export interface ApplicationSummaryRow {
  id: string;
  referenceCode: string;
  status: string;
  submittedAt: string;
  job: { id: string; title: string; employerName: string };
}

export interface CandidateApplicationDetail {
  id: string;
  referenceCode: string;
  status: string;
  submittedAt: string;
  job: { id: string; title: string; employerName: string };
  timeline: {
    id: string;
    newStatus: string;
    actorScope: string;
    reason: string | null;
    occurredAt: string;
  }[];
  interviews: {
    id: string;
    title: string;
    mode: string;
    startsAt: string;
    timezone: string;
    locationOrLink: string | null;
    instructions: string | null;
    status: string;
  }[];
  assessments: {
    assignmentId: string;
    title: string;
    instructions: string;
    deadlineAt: string;
    status: string;
    submission: {
      responseText: string | null;
      artifactUrl: string | null;
      submittedAt: string;
    } | null;
    review: { outcomeLabel: string; feedbackText: string; reviewedAt: string } | null;
  }[];
  notes: { id: string; body: string; createdAt: string }[];
  reminders: { id: string; note: string; remindAt: string; completedAt: string | null }[];
}

export interface DiscoverabilityState {
  isDiscoverable: boolean;
  consentRecordedAt: string | null;
  consentVersion: string | null;
  allowedFields: Record<string, boolean>;
}

export interface CandidateInvitationRow {
  id: string;
  message: string;
  status: string;
  createdAt: string;
  employer: { id: string; name: string; verificationStatus: string };
  job: { id: string; title: string } | null;
}

export interface CareerDnaPreview {
  displayName: string;
  headline: string | null;
  summary: string | null;
  skills: unknown[] | null;
  projects: unknown[] | null;
  experience: unknown[] | null;
  education: unknown[] | null;
}

export interface RoadmapData {
  id: string;
  targetRoleTitle: string;
  horizonMonths: number;
  steps: {
    id: string;
    stepOrder: number;
    title: string;
    description: string;
    rationale: string;
    status: string;
    resource: { title: string; url: string; isFallbackCatalog: boolean } | null;
  }[];
}

export interface SkillGapData {
  targetTitle: string;
  engineNote: string;
  summary: { strongEvidence: number; needsEvidence: number; missing: number; total: number };
  skills: {
    skillId: number;
    skillName: string;
    importance: string;
    currentStatus: string;
    rationale: string;
  }[];
  recommendations: {
    id: string;
    title: string;
    provider: string;
    skillName: string | null;
    level: string;
    url: string;
    reason: string;
    trackingStatus: string;
  }[];
}

export interface InterviewQuestionRow {
  id: string;
  category: string;
  difficulty: string;
  prompt: string;
  guidanceNotes: string;
  learningUrl: string | null;
  roleTitle: string | null;
  saved: boolean;
  selfRating: number | null;
  responseNotes: string | null;
  practiceCount: number;
  lastPracticedAt: string | null;
}

export interface ScenarioComparisonResult {
  disclaimer: string;
  items: {
    roleBlueprintId: string;
    title: string;
    seniority: string;
    summary: string;
    nextRoles: string[];
    skillSummary: { strongEvidence: number; needsEvidence: number; missing: number };
    skillsToDevelop: { skillName: string }[];
  }[];
}

export interface SavedScenarioRow {
  id: string;
  title: string;
  createdAt: string;
  roles: { roleBlueprintId: string; title: string }[];
}

export interface EmployerDashboardData {
  jobs: { active: number; draft: number; closed: number; total: number };
  applications: {
    total: number;
    needingReview: number;
    shortlisted: number;
    selected: number;
  };
  upcomingInterviews: {
    id: string;
    title: string;
    candidateName: string;
    jobTitle: string;
    mode: string;
    startsAt: string;
    timezone: string;
  }[];
  recentActivity: {
    id: string;
    referenceCode: string;
    jobTitle: string;
    newStatus: string;
    occurredAt: string;
  }[];
}

export interface EmployerDetailData {
  id: string;
  name: string;
  industry: string | null;
  websiteUrl: string | null;
  city: string | null;
  state: string | null;
  description: string | null;
  verificationStatus: string;
}

export interface EmployerMemberRow {
  id: string;
  displayName: string;
  email: string;
  orgRole: string;
}

export interface EmployerJobRow {
  id: string;
  title: string;
  status: string;
  verificationStatus: string;
  applicationCount: number;
}

export interface EmployerJobDetail {
  id: string;
  title: string;
  description: string;
  responsibilities: string | null;
  qualifications: string | null;
  categoryId: number | null;
  locationCity: string | null;
  locationState: string | null;
}

export interface EmployerAppRow {
  id: string;
  referenceCode: string;
  status: string;
  job: { id: string; title: string };
  candidate: { id: string; displayName: string };
  matchSummary: { supported?: number; missing?: number } | null;
}

export interface EmployerAppDetail {
  id: string;
  referenceCode: string;
  status: string;
  coverNote: string | null;
  job: { id: string; title: string };
  profileSnapshot: {
    displayName: string;
    headline: string | null;
    summary: string | null;
    yearsExperience: number | null;
    skills: { name: string; evidenceStatus: string }[];
  };
  sharedEvidence: {
    id: string;
    title: string;
    evidenceUrl: string | null;
    contributionNote: string | null;
  }[];
  internalNotes: { id: string; body: string; authorName: string | null; createdAt: string }[];
}

export interface ComparisonMatrixResult {
  disclaimer: string;
  items: {
    applicationId: string;
    jobTitle: string;
    status: string;
    profileSnapshot: {
      displayName: string;
      yearsExperience: number | null;
      skills: { name: string; evidenceStatus: string }[];
    };
    matchEvaluation: MatchEvaluation | null;
  }[];
}

export interface DiscoverableCandidateRow {
  candidateId: string;
  displayName: string;
  headline: string | null;
  skills: { id: number; name: string; evidenceStatus: string }[];
}

export interface EmployerInvitationRow {
  id: string;
  candidateName: string;
  status: string;
  createdAt: string;
  responseNote: string | null;
}

export interface AssessmentRow {
  id: string;
  title: string;
  instructions: string;
  assignments: {
    assignmentId: string;
    candidateName: string;
    status: string;
    submission: { id: string; responseText: string | null; artifactUrl: string | null } | null;
    review: { outcomeLabel: string; feedbackText: string } | null;
  }[];
}

export interface EmployerInterviewRow {
  id: string;
  title: string;
  candidateName: string;
  jobTitle: string;
  mode: string;
  startsAt: string;
  timezone: string;
  status: string;
}

export interface TalentPoolRow {
  id: string;
  name: string;
  description: string | null;
  candidates: { id: string; candidateId: string; displayName: string; headline: string | null }[];
}

export interface AnalyticsData {
  totals: {
    jobs: number;
    activeJobs: number;
    applications: number;
    interviews: number;
    selected: number;
  };
  applicationsByStage: Record<string, number>;
  jobBreakdown: { jobId: string; title: string; status: string; applications: number }[];
}

export interface AdminOverviewData {
  pendingEmployers: number;
  pendingEvidenceReviews: number;
  openReports: number;
  totalJobs: number;
  totalAuditEvents: number;
}

export interface AdminEmployerRow {
  id: string;
  name: string;
  websiteUrl: string | null;
  industry: string | null;
  verificationStatus: string;
}

export interface AdminEvidenceRow {
  id: string;
  candidateName: string;
  skillName: string;
  title: string;
  evidenceUrl: string | null;
  reviewStatus: string;
}

export interface AdminJobRow {
  id: string;
  title: string;
  employerName: string;
  status: string;
  verificationStatus: string;
}

export interface AdminReportRow {
  id: string;
  targetType: string;
  reasonCode: string;
  description: string;
  status: string;
  reporterName: string | null;
  createdAt: string;
}

export interface AdminUserRow {
  id: string;
  displayName: string;
  email: string;
  roles: { code: string; source: string }[];
}

export interface AdminAuditData {
  auditEvents: {
    id: string;
    occurredAt: string;
    action: string;
    actorName: string | null;
    detail: string | null;
  }[];
  verificationHistory: {
    id: string;
    subjectType: string;
    previousStatus: string | null;
    newStatus: string;
    reviewerName: string | null;
    reviewNotes: string | null;
    reviewedAt: string;
  }[];
}

// --- Candidate & Dashboard ---
export const getCareerDashboard = () => apiRequest<CareerDashboardData>('/career/me/dashboard');
export const getCategories = () =>
  apiRequest<{ items: { id: number; slug: string; name: string }[] }>('/career/categories');
export const getIntegrations = () =>
  apiRequest<{ items: IntegrationStatus[] }>('/career/integrations');

export const searchJobs = (params: Record<string, string>) => {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== ''),
  ).toString();
  return apiRequest<{ page: number; pageSize: number; total: number; items: JobCardItem[] }>(
    `/career/jobs${qs ? `?${qs}` : ''}`,
  );
};
export const getJobDetail = (jobId: string) => apiRequest<JobDetail>(`/career/jobs/${jobId}`);
export const getJobMatch = (jobId: string) =>
  apiRequest<MatchEvaluation>(`/career/jobs/${jobId}/match`);
export const applyToJob = (
  jobId: string,
  body: { coverNote?: string; skillEvidenceIds?: string[]; projectEvidenceIds?: string[] },
) => apiRequest<ApiItemResult>(`/career/jobs/${jobId}/applications`, { method: 'POST', body });

export const getSavedJobs = () => apiRequest<{ items: SavedJobRow[] }>('/career/me/saved-jobs');
export const saveJob = (jobId: string, note?: string) =>
  apiRequest<ApiItemResult>(`/career/me/saved-jobs/${jobId}`, {
    method: 'POST',
    body: { note: note ?? '' },
  });
export const unsaveJob = (jobId: string) =>
  apiRequest<{ saved: boolean }>(`/career/me/saved-jobs/${jobId}`, { method: 'DELETE' });

export const getMyApplications = (status?: string) =>
  apiRequest<{ items: ApplicationSummaryRow[] }>(
    `/career/me/applications${status ? `?status=${encodeURIComponent(status)}` : ''}`,
  );
export const getMyApplication = (id: string) =>
  apiRequest<CandidateApplicationDetail>(`/career/me/applications/${id}`);
export const withdrawApplication = (id: string, reason?: string) =>
  apiRequest<ApiItemResult>(`/career/me/applications/${id}/withdraw`, {
    method: 'POST',
    body: { reason: reason ?? '' },
  });
export const addCandidateNote = (id: string, body: string) =>
  apiRequest<ApiItemResult>(`/career/me/applications/${id}/notes`, {
    method: 'POST',
    body: { body },
  });
export const deleteCandidateNote = (id: string, noteId: string) =>
  apiRequest<{ deleted: boolean }>(`/career/me/applications/${id}/notes/${noteId}`, {
    method: 'DELETE',
  });
export const addAppReminder = (id: string, remindAt: string, note: string) =>
  apiRequest<ApiItemResult>(`/career/me/applications/${id}/reminders`, {
    method: 'POST',
    body: { remindAt, note },
  });
export const toggleAppReminder = (id: string, reminderId: string, completed: boolean) =>
  apiRequest<ApiItemResult>(`/career/me/applications/${id}/reminders/${reminderId}`, {
    method: 'PATCH',
    body: { completed },
  });
export const submitAssessment = (
  assignmentId: string,
  body: { responseText?: string; artifactUrl?: string },
) =>
  apiRequest<ApiItemResult>(`/career/me/assessments/${assignmentId}/submit`, {
    method: 'POST',
    body,
  });

// --- Career DNA ---
export const getCareerDna = () => apiRequest<CareerDna>('/career/me/dna');
export const previewCareerDna = (audience: 'DISCOVERABLE_EMPLOYERS' | 'EMPLOYER_INVITED') =>
  apiRequest<CareerDnaPreview>(`/career/me/dna/preview?audience=${audience}`);
export const updateCareerProfile = (body: Record<string, unknown>) =>
  apiRequest<CareerDna>('/career/me/profile', { method: 'PUT', body });
export const updateVisibility = (body: Record<string, string>) =>
  apiRequest<Record<string, string>>('/career/me/visibility', { method: 'PUT', body });
export const addEducation = (body: Record<string, unknown>) =>
  apiRequest<ApiItemResult>('/career/me/education', { method: 'POST', body });
export const deleteEducation = (id: string) =>
  apiRequest<{ deleted: boolean }>(`/career/me/education/${id}`, { method: 'DELETE' });
export const addExperience = (body: Record<string, unknown>) =>
  apiRequest<ApiItemResult>('/career/me/experience', { method: 'POST', body });
export const deleteExperience = (id: string) =>
  apiRequest<{ deleted: boolean }>(`/career/me/experience/${id}`, { method: 'DELETE' });
export const addCertification = (body: Record<string, unknown>) =>
  apiRequest<ApiItemResult>('/career/me/certifications', { method: 'POST', body });
export const deleteCertification = (id: string) =>
  apiRequest<{ deleted: boolean }>(`/career/me/certifications/${id}`, { method: 'DELETE' });
export const addGoal = (body: Record<string, unknown>) =>
  apiRequest<ApiItemResult>('/career/me/goals', { method: 'POST', body });
export const deleteGoal = (id: string) =>
  apiRequest<{ deleted: boolean }>(`/career/me/goals/${id}`, { method: 'DELETE' });
export const addCareerSkill = (body: Record<string, unknown>) =>
  apiRequest<ApiItemResult>('/career/me/skills', { method: 'POST', body });
export const deleteCareerSkill = (id: string) =>
  apiRequest<{ deleted: boolean }>(`/career/me/skills/${id}`, { method: 'DELETE' });
export const addProject = (body: Record<string, unknown>) =>
  apiRequest<ApiItemResult>('/career/me/projects', { method: 'POST', body });
export const deleteProject = (id: string) =>
  apiRequest<{ deleted: boolean }>(`/career/me/projects/${id}`, { method: 'DELETE' });
export const addSkillEvidence = (skillRowId: string, body: Record<string, unknown>) =>
  apiRequest<ApiItemResult>(`/career/me/skills/${skillRowId}/evidence`, { method: 'POST', body });
export const deleteSkillEvidence = (id: string) =>
  apiRequest<{ deleted: boolean }>(`/career/me/evidence/${id}`, { method: 'DELETE' });
export const submitEvidenceForReview = (id: string) =>
  apiRequest<ApiItemResult>(`/career/me/evidence/${id}/submit-review`, {
    method: 'POST',
    body: {},
  });

// --- Reverse Hiring & Notifications ---
export const getDiscoverability = () =>
  apiRequest<DiscoverabilityState>('/career/me/discoverability');
export const updateDiscoverability = (body: Record<string, unknown>) =>
  apiRequest<DiscoverabilityState>('/career/me/discoverability', { method: 'PUT', body });
export const getMyInvitations = () =>
  apiRequest<{ items: CandidateInvitationRow[] }>('/career/me/invitations');
export const respondToInvitation = (id: string, decision: 'ACCEPTED' | 'DECLINED', note?: string) =>
  apiRequest<ApiItemResult>(`/career/me/invitations/${id}/respond`, {
    method: 'POST',
    body: { decision, note: note ?? '' },
  });
export const getMyNotifications = () =>
  apiRequest<{ unreadCount: number; items: NotificationItem[] }>('/career/me/notifications');
export const markNotificationRead = (id: string) =>
  apiRequest<ApiItemResult>(`/career/me/notifications/${id}/read`, { method: 'POST', body: {} });
export const markAllNotificationsRead = () =>
  apiRequest<{ unreadCount: number }>('/career/me/notifications/read-all', {
    method: 'POST',
    body: {},
  });
export const submitModerationReport = (body: {
  targetType: string;
  targetId: string;
  reasonCode: string;
  description: string;
}) => apiRequest<ApiItemResult>('/career/reports', { method: 'POST', body });

// --- Career Twin, Skill Gap, Interview Arena, Simulator ---
export const getRoleBlueprints = () =>
  apiRequest<{ disclaimer: string; items: RoleBlueprint[] }>('/career/role-blueprints');
export const analyzeSkillGap = (params: { roleBlueprintId?: string; jobId?: string }) => {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => Boolean(v)) as [string, string][],
  ).toString();
  return apiRequest<SkillGapData>(`/career/me/skill-gaps?${qs}`);
};
export const trackLearningResource = (resourceId: string, status: string) =>
  apiRequest<ApiItemResult>(`/career/me/learning-resources/${resourceId}`, {
    method: 'PATCH',
    body: { status },
  });
export const getMyRoadmaps = () =>
  apiRequest<{ engineLabel: string; items: RoadmapData[] }>('/career/me/roadmaps');
export const createRoadmap = (body: {
  roleBlueprintId: string;
  horizonMonths?: number;
  notes?: string;
}) =>
  apiRequest<{ engineLabel: string; items: RoadmapData[] }>('/career/me/roadmaps', {
    method: 'POST',
    body,
  });
export const updateRoadmapStep = (roadmapId: string, stepId: string, status: string) =>
  apiRequest<{ engineLabel: string; items: RoadmapData[] }>(
    `/career/me/roadmaps/${roadmapId}/steps/${stepId}`,
    { method: 'PATCH', body: { status } },
  );
export const deleteRoadmap = (roadmapId: string) =>
  apiRequest<{ deleted: boolean }>(`/career/me/roadmaps/${roadmapId}`, { method: 'DELETE' });

export const getInterviewQuestions = (params?: {
  category?: string;
  roleBlueprintId?: string;
  savedOnly?: boolean;
}) => {
  const qs = new URLSearchParams();
  if (params?.category) qs.set('category', params.category);
  if (params?.roleBlueprintId) qs.set('roleBlueprintId', params.roleBlueprintId);
  if (params?.savedOnly) qs.set('savedOnly', 'true');
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest<{ items: InterviewQuestionRow[] }>(
    `/career/interview-arena/questions${suffix}`,
  );
};
export const saveInterviewPractice = (questionId: string, body: Record<string, unknown>) =>
  apiRequest<{ items: InterviewQuestionRow[] }>(
    `/career/interview-arena/questions/${questionId}/practice`,
    { method: 'POST', body },
  );

export const compareScenarios = (roleBlueprintIds: string[]) =>
  apiRequest<ScenarioComparisonResult>('/career/scenarios/compare', {
    method: 'POST',
    body: { roleBlueprintIds },
  });
export const getMyScenarios = () =>
  apiRequest<{ items: SavedScenarioRow[] }>('/career/me/scenarios');
export const saveScenario = (body: { title: string; notes?: string; roleBlueprintIds: string[] }) =>
  apiRequest<ApiItemResult>('/career/me/scenarios', { method: 'POST', body });

// --- Employer & Recruiter ---
export const getMyEmployers = () => apiRequest<{ items: EmployerSummary[] }>('/career/employers');
export const createEmployer = (body: Record<string, unknown>) =>
  apiRequest<ApiItemResult>('/career/employers', { method: 'POST', body });
export const getEmployerDetail = (employerId: string) =>
  apiRequest<EmployerDetailData>(`/career/employers/${employerId}`);
export const updateEmployer = (employerId: string, body: Record<string, unknown>) =>
  apiRequest<EmployerDetailData>(`/career/employers/${employerId}`, { method: 'PATCH', body });
export const getEmployerDashboard = (employerId: string) =>
  apiRequest<EmployerDashboardData>(`/career/employers/${employerId}/dashboard`);
export const getEmployerMembers = (employerId: string) =>
  apiRequest<{ items: EmployerMemberRow[] }>(`/career/employers/${employerId}/members`);
export const addEmployerMember = (employerId: string, body: Record<string, unknown>) =>
  apiRequest<ApiItemResult>(`/career/employers/${employerId}/members`, { method: 'POST', body });
export const removeEmployerMember = (employerId: string, memberId: string) =>
  apiRequest<{ removed: boolean }>(`/career/employers/${employerId}/members/${memberId}`, {
    method: 'DELETE',
  });

export const getEmployerJobs = (employerId: string, status?: string) =>
  apiRequest<{ items: EmployerJobRow[] }>(
    `/career/employers/${employerId}/jobs${status ? `?status=${encodeURIComponent(status)}` : ''}`,
  );
export const getEmployerJob = (employerId: string, jobId: string) =>
  apiRequest<EmployerJobDetail>(`/career/employers/${employerId}/jobs/${jobId}`);
export const createEmployerJob = (employerId: string, body: Record<string, unknown>) =>
  apiRequest<ApiItemResult>(`/career/employers/${employerId}/jobs`, { method: 'POST', body });
export const updateEmployerJob = (
  employerId: string,
  jobId: string,
  body: Record<string, unknown>,
) =>
  apiRequest<ApiItemResult>(`/career/employers/${employerId}/jobs/${jobId}`, {
    method: 'PATCH',
    body,
  });
export const transitionEmployerJob = (
  employerId: string,
  jobId: string,
  status: string,
  reason?: string,
) =>
  apiRequest<ApiItemResult>(`/career/employers/${employerId}/jobs/${jobId}/transition`, {
    method: 'POST',
    body: { status, reason: reason ?? '' },
  });

export const getEmployerApplications = (
  employerId: string,
  params?: { jobId?: string; status?: string; q?: string },
) => {
  const qs = new URLSearchParams();
  if (params?.jobId) qs.set('jobId', params.jobId);
  if (params?.status) qs.set('status', params.status);
  if (params?.q) qs.set('q', params.q);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest<{ items: EmployerAppRow[] }>(
    `/career/employers/${employerId}/applications${suffix}`,
  );
};
export const getEmployerApplication = (employerId: string, appId: string) =>
  apiRequest<EmployerAppDetail>(`/career/employers/${employerId}/applications/${appId}`);
export const changeApplicationStage = (
  employerId: string,
  appId: string,
  status: string,
  reason?: string,
) =>
  apiRequest<EmployerAppDetail>(`/career/employers/${employerId}/applications/${appId}/stage`, {
    method: 'POST',
    body: { status, reason: reason ?? '' },
  });
export const addEmployerInternalNote = (employerId: string, appId: string, body: string) =>
  apiRequest<ApiItemResult>(`/career/employers/${employerId}/applications/${appId}/notes`, {
    method: 'POST',
    body: { body },
  });
export const compareEmployerCandidates = (employerId: string, applicationIds: string[]) =>
  apiRequest<ComparisonMatrixResult>(`/career/employers/${employerId}/candidates/compare`, {
    method: 'POST',
    body: { applicationIds },
  });

export const discoverCandidates = (employerId: string, params?: Record<string, string>) => {
  const qs = new URLSearchParams(
    Object.entries(params ?? {}).filter(([, v]) => Boolean(v)),
  ).toString();
  return apiRequest<{ items: DiscoverableCandidateRow[] }>(
    `/career/employers/${employerId}/talent-discovery${qs ? `?${qs}` : ''}`,
  );
};
export const getEmployerInvitations = (employerId: string) =>
  apiRequest<{ items: EmployerInvitationRow[] }>(`/career/employers/${employerId}/invitations`);
export const sendEmployerInvitation = (
  employerId: string,
  body: { candidateId: string; jobId?: string | null; message: string },
) =>
  apiRequest<ApiItemResult>(`/career/employers/${employerId}/invitations`, {
    method: 'POST',
    body,
  });

export const getEmployerAssessments = (employerId: string) =>
  apiRequest<{ items: AssessmentRow[] }>(`/career/employers/${employerId}/assessments`);
export const createAssessment = (employerId: string, body: Record<string, unknown>) =>
  apiRequest<ApiItemResult>(`/career/employers/${employerId}/assessments`, {
    method: 'POST',
    body,
  });
export const assignAssessment = (
  employerId: string,
  assessmentId: string,
  body: { applicationId: string; deadlineAt: string },
) =>
  apiRequest<ApiItemResult>(`/career/employers/${employerId}/assessments/${assessmentId}/assign`, {
    method: 'POST',
    body,
  });
export const reviewAssessmentSubmission = (
  employerId: string,
  submissionId: string,
  body: Record<string, unknown>,
) =>
  apiRequest<ApiItemResult>(
    `/career/employers/${employerId}/assessment-submissions/${submissionId}/review`,
    { method: 'POST', body },
  );

export const getEmployerInterviews = (employerId: string) =>
  apiRequest<{ items: EmployerInterviewRow[] }>(`/career/employers/${employerId}/interviews`);
export const scheduleInterview = (employerId: string, body: Record<string, unknown>) =>
  apiRequest<ApiItemResult>(`/career/employers/${employerId}/interviews`, {
    method: 'POST',
    body,
  });
export const updateInterview = (
  employerId: string,
  interviewId: string,
  body: Record<string, unknown>,
) =>
  apiRequest<ApiItemResult>(`/career/employers/${employerId}/interviews/${interviewId}`, {
    method: 'PATCH',
    body,
  });
export const submitInterviewFeedback = (
  employerId: string,
  interviewId: string,
  body: Record<string, unknown>,
) =>
  apiRequest<ApiItemResult>(`/career/employers/${employerId}/interviews/${interviewId}/feedback`, {
    method: 'POST',
    body,
  });

export const getTalentPools = (employerId: string) =>
  apiRequest<{ items: TalentPoolRow[] }>(`/career/employers/${employerId}/talent-pools`);
export const createTalentPool = (
  employerId: string,
  body: { name: string; description?: string },
) =>
  apiRequest<ApiItemResult>(`/career/employers/${employerId}/talent-pools`, {
    method: 'POST',
    body,
  });
export const addCandidateToPool = (
  employerId: string,
  poolId: string,
  body: { candidateId: string; tags?: string[]; availabilityNote?: string },
) =>
  apiRequest<ApiItemResult>(`/career/employers/${employerId}/talent-pools/${poolId}/candidates`, {
    method: 'POST',
    body,
  });
export const removeCandidateFromPool = (employerId: string, poolId: string, candidateId: string) =>
  apiRequest<{ removed: boolean }>(
    `/career/employers/${employerId}/talent-pools/${poolId}/candidates/${candidateId}`,
    { method: 'DELETE' },
  );
export const getEmployerAnalytics = (employerId: string) =>
  apiRequest<AnalyticsData>(`/career/employers/${employerId}/analytics`);

// --- Admin ---
export const getAdminOverview = () => apiRequest<AdminOverviewData>('/career/admin/overview');
export const getAdminEmployers = () =>
  apiRequest<{ items: AdminEmployerRow[] }>('/career/admin/verifications/employers');
export const reviewAdminEmployer = (id: string, body: Record<string, unknown>) =>
  apiRequest<ApiItemResult>(`/career/admin/verifications/employers/${id}/review`, {
    method: 'POST',
    body,
  });
export const getAdminEvidence = () =>
  apiRequest<{ items: AdminEvidenceRow[] }>('/career/admin/verifications/evidence');
export const reviewAdminEvidence = (id: string, body: Record<string, unknown>) =>
  apiRequest<ApiItemResult>(`/career/admin/verifications/evidence/${id}/review`, {
    method: 'POST',
    body,
  });
export const getAdminJobs = () => apiRequest<{ items: AdminJobRow[] }>('/career/admin/jobs');
export const moderateAdminJob = (id: string, body: { action: string; notes: string }) =>
  apiRequest<ApiItemResult>(`/career/admin/jobs/${id}/moderate`, { method: 'POST', body });
export const getAdminReports = () =>
  apiRequest<{ items: AdminReportRow[] }>('/career/admin/reports');
export const resolveAdminReport = (id: string, body: { status: string; resolutionNotes: string }) =>
  apiRequest<ApiItemResult>(`/career/admin/reports/${id}/resolve`, { method: 'POST', body });
export const getAdminUsers = () => apiRequest<{ items: AdminUserRow[] }>('/career/admin/users');
export const changeAdminUserRole = (
  id: string,
  body: { roleCode: string; action: 'GRANT' | 'REVOKE' },
) => apiRequest<ApiItemResult>(`/career/admin/users/${id}/roles`, { method: 'POST', body });
export const getAdminAuditLogs = () => apiRequest<AdminAuditData>('/career/admin/audit-logs');
