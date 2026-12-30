import { apiRequest } from './client';

export interface LearningPathSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  pathType: string;
  difficulty: string;
  languageCode: string;
  categoryName: string | null;
  estimatedHours: number;
  learningObjectives: string[];
  completionCriteria: string;
  isDemo: boolean;
  totalStages: number;
  enrolmentStatus: string | null;
  completedStages: number;
  progressPercent: number;
}

export interface LearningPathDetail extends Omit<
  LearningPathSummary,
  'totalStages' | 'enrolmentStatus' | 'completedStages' | 'progressPercent'
> {
  enrolment: { id: string; status: string; completedStageIds: string[] } | null;
  stages: {
    id: string;
    stageOrder: number;
    title: string;
    description: string | null;
    stageType: string;
    courseId: string | null;
    courseTitle: string | null;
    skillName: string | null;
    isRequired: boolean;
    dependsOnStageOrder: number | null;
    unlocked: boolean;
    completed: boolean;
  }[];
}

export interface ProjectSummary {
  id: string;
  slug: string;
  title: string;
  problemStatement: string;
  difficulty: string;
  languageCode: string;
  categoryName: string | null;
  requiredSkills: string[];
  estimatedHours: number;
  deadlineDays: number;
  isDemo: boolean;
  myStatus: string | null;
}

export interface ProjectDetail {
  id: string;
  title: string;
  problemStatement: string;
  description: string;
  difficulty: string;
  categoryName: string | null;
  requiredSkills: string[];
  objectives: string[];
  estimatedHours: number;
  deadlineDays: number;
  tasks: { id: string; taskOrder: number; title: string; description: string | null }[];
  milestones: {
    id: string;
    milestoneOrder: number;
    title: string;
    deliverableNote: string | null;
    dueDay: number;
  }[];
  enrolment: {
    id: string;
    status: string;
    completedTaskIds: string[];
    isPublicShowcase: boolean;
  } | null;
  submissions: {
    id: string;
    submissionType: string;
    summary: string;
    repoUrl: string | null;
    liveUrl: string | null;
    status: string;
    submittedAt: string;
    reviews: {
      id: string;
      reviewerName: string;
      reviewerRole: string;
      decision: string;
      score: number | null;
      feedback: string;
      reviewedAt: string;
    }[];
  }[];
}

export interface AssessmentSummary {
  id: string;
  title: string;
  description: string;
  assessmentType: string;
  difficulty: string;
  durationMinutes: number;
  passingScorePercent: number;
  negativeMarkingPercent: number;
  attemptLimit: number;
  courseTitle: string | null;
  isDemo: boolean;
  questionCount: number;
  attemptsUsed: number;
  latestStatus: string | null;
  latestPercentage: number | null;
  latestPassed: boolean | null;
}

export interface AttemptPayload {
  attemptId: string;
  assessmentId: string;
  title: string;
  attemptNumber: number;
  status: string;
  durationMinutes: number;
  passingScorePercent: number;
  negativeMarkingPercent: number;
  result: { totalMarks: number; earnedMarks: number; percentage: number; passed: boolean } | null;
  questions: {
    id: string;
    questionType: string;
    prompt: string;
    marks: number;
    explanation: string | null;
    options: { id: string; optionText: string; isCorrect?: boolean }[];
    answer: {
      selectedOptionIds: string[];
      textAnswer: string | null;
      isCorrect?: boolean | null;
      marksAwarded?: number | null;
      reviewerFeedback?: string | null;
    } | null;
  }[];
}

export interface CertificateRow {
  id: string;
  certificateCode: string;
  certificateType: string;
  title: string;
  criteriaSummary: string;
  issuingOrganisation: string;
  status: string;
  revocationReason: string | null;
  issuedAt: string;
  disclaimer: string;
}

export interface PublicCertVerification {
  outcome: 'VALID' | 'REVOKED' | 'NOT_FOUND';
  certificateCode: string;
  learnerName?: string;
  title?: string;
  certificateType?: string;
  criteriaSummary?: string;
  issuingOrganisation?: string;
  status?: string;
  revocationReason?: string | null;
  issuedAt?: string;
  disclaimer?: string;
  message?: string;
}

export interface RevisionOverview {
  streak: {
    currentDays: number;
    longestDays: number;
    totalReviews: number;
    lastStudyDate: string | null;
  };
  dueCount: number;
  notes: { id: string; topic: string; title: string; body: string; updatedAt: string }[];
  cards: {
    id: string;
    topic: string;
    frontText: string;
    backText: string;
    easeFactor: number;
    intervalDays: number;
    repetitions: number;
    dueAt: string;
    isDue: boolean;
  }[];
}

export interface MentorListRow {
  userId: string;
  fullName: string;
  headline: string;
  bio: string | null;
  expertise: string[];
  qualifications: string | null;
  experienceYears: number;
  availableSlots: {
    id: string;
    startsAt: string;
    endsAt: string;
    sessionMode: string;
    meetingNote: string | null;
  }[];
}

export interface MentorBookingRow {
  id: string;
  mentorName?: string;
  learnerName?: string;
  topic: string;
  scheduledStart: string;
  scheduledEnd: string;
  sessionMode: string;
  meetingLink: string | null;
  status: string;
  mentorNotes: string | null;
}

export interface MentorDashboardData {
  profile: {
    headline: string;
    bio: string | null;
    expertise: string[];
    qualifications: string | null;
    experienceYears: number;
    verificationStatus: string;
  } | null;
  slots: { id: string; startsAt: string; endsAt: string; sessionMode: string; isBooked: boolean }[];
  bookings: MentorBookingRow[];
}

export interface OrgDashboardData {
  organisation: {
    id: string;
    name: string;
    orgType: string;
    description: string | null;
    websiteUrl: string | null;
    verificationStatus: string;
  } | null;
  departments: { id: string; name: string; code: string | null; description: string | null }[];
  batches: {
    id: string;
    name: string;
    status: string;
    departmentName: string | null;
    instructorName: string | null;
  }[];
  assignments: {
    id: string;
    batchName: string;
    courseId: string;
    courseTitle: string;
    dueDate: string | null;
  }[];
  members: { userId: string; fullName: string; orgRole: string }[];
}

export interface CareerBridgeData {
  settings: {
    shareCourses: boolean;
    shareProjects: boolean;
    shareAssessments: boolean;
    shareCertificates: boolean;
    shareBadges: boolean;
    publicPortfolioEnabled: boolean;
  };
  summary: {
    completedCourses: { id: string; title: string; difficulty: string }[];
    completedProjects: { id: string; title: string; difficulty: string }[];
    activeCertificates: { certificateCode: string; certificateType: string; title: string }[];
    badges: { slug: string; name: string }[];
  };
  integrationNote: string;
}

export interface LabExerciseRow {
  id: string;
  title: string;
  language: 'HTML' | 'CSS' | 'JAVASCRIPT' | 'PYTHON' | 'SQL';
  difficulty: string;
  instructions: string;
  starterCode: string;
  expectedOutput: string | null;
  executionMode: 'BROWSER_SANDBOX' | 'CONTAINER_SANDBOX_REQUIRED';
  isDemo: boolean;
  latestStatus: string | null;
}

export interface LiveSessionRow {
  id: string;
  hostName: string;
  courseTitle: string | null;
  title: string;
  description: string;
  sessionType: string;
  languageCode: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  registeredCount: number;
  isRegistered: boolean;
  meetingUrl: string | null;
  status: string;
  isDemo: boolean;
}

export interface CommunityRow {
  id: string;
  name: string;
  description: string;
  communityType: string;
  discussionCount: number;
}

export interface DiscussionRow {
  id: string;
  postType: string;
  title: string;
  body: string;
  resourceUrl: string | null;
  isPinned: boolean;
  authorName: string;
  createdAt: string;
  likeCount: number;
  likedByMe: boolean;
  replies: {
    id: string;
    body: string;
    authorName: string;
    isInstructorAnswer: boolean;
    createdAt: string;
  }[];
}

export interface PendingProjectSubmission {
  id: string;
  projectTitle: string;
  learnerName: string;
  submissionType: string;
  summary: string;
  repoUrl: string | null;
  liveUrl: string | null;
  submittedAt: string;
}

export interface GradingQueueItem {
  attemptId: string;
  assessmentTitle: string;
  learnerName: string;
  subjectiveAnswers: {
    answerId: string;
    questionType: string;
    prompt: string;
    textAnswer: string | null;
    maxMarks: number;
  }[];
}

// Paths
export const getLearningPaths = () => apiRequest<{ items: LearningPathSummary[] }>('/learn/paths');
export const getLearningPathDetail = (id: string) =>
  apiRequest<LearningPathDetail>(`/learn/paths/${id}`);
export const enrolLearningPath = (id: string) =>
  apiRequest<{ id: string; status: string }>(`/learn/paths/${id}/enrol`, {
    method: 'POST',
    body: {},
  });
export const completePathStage = (pathId: string, stageId: string) =>
  apiRequest<{ status: string; progressPercent: number }>(
    `/learn/paths/${pathId}/stages/${stageId}/complete`,
    { method: 'POST', body: {} },
  );

// Projects
export const getLearnProjects = () => apiRequest<{ items: ProjectSummary[] }>('/learn/projects');
export const getLearnProjectDetail = (id: string) =>
  apiRequest<ProjectDetail>(`/learn/projects/${id}`);
export const enrolLearnProject = (id: string) =>
  apiRequest<{ id: string; status: string }>(`/learn/projects/${id}/enrol`, {
    method: 'POST',
    body: {},
  });
export const toggleProjectTask = (projectId: string, taskId: string, done: boolean) =>
  apiRequest<{ completedTaskIds: string[] }>(`/learn/projects/${projectId}/tasks/${taskId}`, {
    method: 'PUT',
    body: { done },
  });
export const submitLearnProject = (
  projectId: string,
  body: {
    submissionType: 'MILESTONE' | 'FINAL';
    summary: string;
    repoUrl?: string;
    liveUrl?: string;
  },
) =>
  apiRequest<{ id: string; status: string }>(`/learn/projects/${projectId}/submit`, {
    method: 'POST',
    body,
  });
export const setProjectShowcase = (projectId: string, isPublic: boolean) =>
  apiRequest<{ isPublicShowcase: boolean }>(`/learn/projects/${projectId}/showcase`, {
    method: 'PUT',
    body: { isPublic },
  });
export const getPendingProjectSubmissions = () =>
  apiRequest<{ items: PendingProjectSubmission[] }>('/learn/instructor/project-submissions');
export const reviewProjectSubmission = (
  subId: string,
  body: { decision: 'APPROVED' | 'CHANGES_REQUESTED'; score?: number; feedback: string },
) =>
  apiRequest<{ submissionId: string; decision: string }>(
    `/learn/instructor/project-submissions/${subId}/review`,
    { method: 'POST', body },
  );

// Assessments
export const getLearnAssessments = () =>
  apiRequest<{ items: AssessmentSummary[] }>('/learn/assessments');
export const startAssessmentAttempt = (assessmentId: string) =>
  apiRequest<AttemptPayload>(`/learn/assessments/${assessmentId}/attempts`, {
    method: 'POST',
    body: {},
  });
export const getAssessmentAttempt = (attemptId: string) =>
  apiRequest<AttemptPayload>(`/learn/attempts/${attemptId}`);
export const submitAssessmentAttempt = (
  attemptId: string,
  answers: { questionId: string; selectedOptionIds?: string[]; textAnswer?: string }[],
) =>
  apiRequest<AttemptPayload>(`/learn/attempts/${attemptId}/submit`, {
    method: 'POST',
    body: { answers },
  });
export const getGradingQueue = () =>
  apiRequest<{ items: GradingQueueItem[] }>('/learn/instructor/grading-queue');
export const gradeManualAttempt = (
  attemptId: string,
  grades: { answerId: string; marksAwarded: number; feedback?: string }[],
) =>
  apiRequest<{ attemptId: string; percentage: number; passed: boolean }>(
    `/learn/instructor/attempts/${attemptId}/grade`,
    { method: 'POST', body: { grades } },
  );

// Certificates
export const getMyCertificates = () =>
  apiRequest<{
    certificates: CertificateRow[];
    badges: { slug: string; name: string; description: string; awardedAt: string }[];
    availableBadges: { slug: string; name: string; description: string; criteriaRule: string }[];
  }>('/learn/me/certificates');
export const verifyCertificatePublic = (code: string) =>
  apiRequest<PublicCertVerification>(`/learn/certificates/verify/${encodeURIComponent(code)}`);
export const getAdminCertificates = () =>
  apiRequest<{
    items: {
      id: string;
      certificateCode: string;
      title: string;
      learnerName: string;
      status: string;
      issuedAt: string;
    }[];
  }>('/learn/admin/certificates');
export const revokeAdminCertificate = (certId: string, reason: string) =>
  apiRequest<{ id: string; status: string }>(`/learn/admin/certificates/${certId}/revoke`, {
    method: 'POST',
    body: { reason },
  });

// Revision (SM-2)
export const getRevisionOverview = () => apiRequest<RevisionOverview>('/learn/revision');
export const createStudyNote = (body: { topic: string; title: string; body: string }) =>
  apiRequest<{ id: string }>('/learn/revision/notes', { method: 'POST', body });
export const deleteStudyNote = (id: string) =>
  apiRequest<{ deleted: boolean }>(`/learn/revision/notes/${id}`, { method: 'DELETE' });
export const createRevisionCard = (body: { topic: string; frontText: string; backText: string }) =>
  apiRequest<{ id: string }>('/learn/revision/cards', { method: 'POST', body });
export const reviewRevisionCard = (id: string, quality: number) =>
  apiRequest<{ intervalDays: number; easeFactor: number }>(`/learn/revision/cards/${id}/review`, {
    method: 'POST',
    body: { quality },
  });

// Mentorship
export const getLearnMentors = () => apiRequest<{ items: MentorListRow[] }>('/learn/mentors');
export const bookMentorSlot = (body: { slotId: string; topic: string; learnerNotes?: string }) =>
  apiRequest<{ id: string; status: string }>('/learn/mentors/bookings', { method: 'POST', body });
export const getMyMentorBookings = () =>
  apiRequest<{ items: MentorBookingRow[] }>('/learn/me/mentor-bookings');
export const respondMentorBooking = (
  id: string,
  body: {
    status: 'CONFIRMED' | 'DECLINED' | 'COMPLETED' | 'CANCELLED';
    meetingLink?: string;
    mentorNotes?: string;
  },
) =>
  apiRequest<{ id: string; status: string }>(`/learn/mentor-bookings/${id}/respond`, {
    method: 'POST',
    body,
  });
export const getMentorDashboard = () => apiRequest<MentorDashboardData>('/learn/mentor/dashboard');
export const saveMentorProfile = (body: {
  headline: string;
  bio?: string;
  expertise?: string[];
  experienceYears?: number;
}) => apiRequest<{ saved: boolean }>('/learn/mentor/profile', { method: 'PUT', body });
export const addMentorSlot = (body: {
  startsAt: string;
  endsAt: string;
  sessionMode: 'ONLINE' | 'IN_PERSON';
  meetingNote?: string;
}) => apiRequest<{ id: string }>('/learn/mentor/availability', { method: 'POST', body });
export const getAdminMentors = () =>
  apiRequest<{
    items: { userId: string; fullName: string; headline: string; verificationStatus: string }[];
  }>('/learn/admin/mentors');
export const verifyAdminMentor = (
  userId: string,
  status: 'VERIFIED' | 'REJECTED' | 'SUSPENDED',
  notes: string,
) =>
  apiRequest<{ userId: string; status: string }>(`/learn/admin/mentors/${userId}/verify`, {
    method: 'POST',
    body: { status, notes },
  });

// Organisation
export const getOrgDashboard = () => apiRequest<OrgDashboardData>('/learn/org/dashboard');
export const createOrganisation = (body: {
  name: string;
  orgType: string;
  description?: string;
  websiteUrl?: string;
}) => apiRequest<{ id: string; name: string }>('/learn/org', { method: 'POST', body });
export const createOrgDepartment = (body: { name: string; code?: string; description?: string }) =>
  apiRequest<{ id: string }>('/learn/org/departments', { method: 'POST', body });
export const createOrgBatch = (body: { name: string; departmentId?: string | null }) =>
  apiRequest<{ id: string }>('/learn/org/batches', { method: 'POST', body });
export const assignOrgCourse = (body: { batchId: string; courseId: string; dueDate?: string }) =>
  apiRequest<{ id: string }>('/learn/org/assignments', { method: 'POST', body });

// Career Bridge
export const getCareerBridge = () => apiRequest<CareerBridgeData>('/learn/me/portfolio');
export const updateCareerBridgeSettings = (body: CareerBridgeData['settings']) =>
  apiRequest<{ saved: boolean }>('/learn/me/portfolio/settings', { method: 'PUT', body });

// Lab
export const getLabExercises = () =>
  apiRequest<{ sandboxStatus: { note: string }; items: LabExerciseRow[] }>('/learn/lab/exercises');
export const submitLabCode = (
  id: string,
  body: { code: string; markCompleted?: boolean; selfCheckNotes?: string },
) =>
  apiRequest<{ id: string; status: string; sandboxMessage: string }>(
    `/learn/lab/exercises/${id}/submissions`,
    { method: 'POST', body },
  );

// Live
export const getLiveSessions = () => apiRequest<{ items: LiveSessionRow[] }>('/learn/live');
export const registerLiveSession = (id: string) =>
  apiRequest<{ registered: boolean }>(`/learn/live/${id}/register`, { method: 'POST', body: {} });
export const createLiveSession = (body: {
  title: string;
  description: string;
  sessionType: 'CLASS' | 'WEBINAR' | 'WORKSHOP' | 'DOUBT_CLEARING';
  languageCode: 'en' | 'te' | 'hi';
  startsAt: string;
  endsAt: string;
  capacity: number;
  meetingUrl?: string;
}) => apiRequest<{ id: string }>('/learn/instructor/live', { method: 'POST', body });

// Community
export const getCommunities = () => apiRequest<{ items: CommunityRow[] }>('/learn/communities');
export const getCommunityDiscussions = (communityId: string) =>
  apiRequest<{
    community: { id: string; name: string; description: string };
    items: DiscussionRow[];
  }>(`/learn/communities/${communityId}/discussions`);
export const createDiscussion = (
  communityId: string,
  body: {
    postType: 'DISCUSSION' | 'QUESTION' | 'ANNOUNCEMENT' | 'RESOURCE';
    title: string;
    body: string;
  },
) =>
  apiRequest<{ id: string }>(`/learn/communities/${communityId}/discussions`, {
    method: 'POST',
    body,
  });
export const addDiscussionReply = (discussionId: string, body: string) =>
  apiRequest<{ id: string }>(`/learn/discussions/${discussionId}/replies`, {
    method: 'POST',
    body: { body },
  });
export const toggleDiscussionLike = (discussionId: string) =>
  apiRequest<{ liked: boolean }>(`/learn/discussions/${discussionId}/like`, {
    method: 'POST',
    body: {},
  });
export const reportCommunityItem = (body: {
  targetType: 'DISCUSSION' | 'REPLY';
  targetId: string;
  reason: string;
}) => apiRequest<{ id: string }>('/learn/community/reports', { method: 'POST', body });
export const getAdminCommunityReports = () =>
  apiRequest<{
    items: {
      id: string;
      targetType: string;
      reason: string;
      status: string;
      reporterName: string;
    }[];
  }>('/learn/admin/community-reports');
export const moderateCommunityReport = (
  reportId: string,
  action: 'HIDDEN' | 'DISMISSED',
  notes: string,
) =>
  apiRequest<{ reportId: string; status: string }>(
    `/learn/admin/community-reports/${reportId}/moderate`,
    { method: 'POST', body: { action, notes } },
  );
