import { apiRequest } from './client';

export type LearnLanguage = 'en' | 'te' | 'hi';

export interface LearnCategory {
  id: number;
  parentId: number | null;
  slug: string;
  name: string;
  description: string | null;
}

export interface LearnCourseCard {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  languageCode: LearnLanguage;
  difficulty: string;
  courseType: string;
  estimatedMinutes: number;
  thumbnailUrl: string | null;
  certificateEnabled: boolean;
  isDemo: boolean;
  publishedAt: string | null;
  instructor: { id: string; displayName: string };
  categoryName: string | null;
  rating: { avg: number; count: number } | null;
  skills: { id: number; name: string }[];
  saved: boolean;
  enrolment: { id: string; status: string } | null;
}

export interface LearnLessonItem {
  id: string;
  title: string;
  lessonType: string;
  durationMinutes: number;
  isPreview: boolean;
  contentText: string | null;
  mediaUrl: string | null;
  transcriptText: string | null;
  subtitleUrl: string | null;
  progressStatus: string;
}

export interface LearnCourseDetail {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string;
  languageCode: LearnLanguage;
  difficulty: string;
  courseType: string;
  estimatedMinutes: number;
  previewUrl: string | null;
  learningOutcomes: string[];
  certificateEnabled: boolean;
  isDemo: boolean;
  category: { id: number; name: string } | null;
  instructor: {
    id: string;
    displayName: string;
    headline: string | null;
    bio: string | null;
    verificationStatus: string;
  };
  skills: { id: number; name: string }[];
  prerequisites: { id: string; title: string; difficulty: string }[];
  modules: {
    id: string;
    title: string;
    description: string | null;
    lessons: LearnLessonItem[];
  }[];
  resources: {
    id: string;
    title: string;
    description: string;
    resourceType: string;
    languageCode: string;
    url: string;
  }[];
  reviews: {
    id: string;
    rating: number;
    comment: string | null;
    authorName: string;
    createdAt: string;
  }[];
  saved: boolean;
  enrolment: {
    id: string;
    status: string;
    enrolledAt: string;
    completedAt: string | null;
    completedLessons: number;
    totalLessons: number;
    progressPercent: number;
  } | null;
}

export interface LearnEnrolmentRow {
  id: string;
  courseId: string;
  title: string;
  difficulty: string;
  languageCode: string;
  estimatedMinutes: number;
  instructorName: string;
  isDemo: boolean;
  status: string;
  enrolledAt: string;
  completedAt: string | null;
  totalLessons: number;
  completedLessons: number;
  progressPercent: number;
}

export interface LearnResourceRow {
  id: string;
  title: string;
  description: string;
  resourceType: string;
  difficulty: string;
  languageCode: string;
  url: string;
  categoryName: string | null;
  isDemo: boolean;
  saved: boolean;
}

export interface LearnSavedRow {
  id: string;
  targetType: 'COURSE' | 'RESOURCE' | 'PATH' | 'PROJECT';
  targetId: string;
  note: string | null;
  savedAt: string;
  course: { id: string; title: string; difficulty: string; language_code: string } | null;
  resource: { id: string; title: string; resource_type: string; url: string } | null;
}

export interface LearnIntegration {
  name: string;
  mode: string;
  connected: boolean;
  note: string;
}

export interface LearnDashboardData {
  summary: {
    enrolledCourses: number;
    activeCourses: number;
    completedCourses: number;
    lessonsCompleted: number;
    savedItems: number;
    skillsTracked: number;
  };
  continueLearning: LearnEnrolmentRow[];
  recommendedCourses: LearnCourseCard[];
  recommendationNote: string;
  integrations: LearnIntegration[];
}

export interface InstructorDashboardData {
  totalCourses: number;
  publishedCourses: number;
  pendingReview: number;
  draftCourses: number;
  totalEnrolments: number;
  totalCompletions: number;
}

export interface InstructorCourseRow {
  id: string;
  title: string;
  status: string;
  difficulty: string;
  languageCode: string;
  courseType: string;
  version: number;
  categoryName: string | null;
  enrolmentCount: number;
  updatedAt: string;
}

export interface InstructorCourseDetail {
  id: string;
  title: string;
  subtitle: string | null;
  description: string;
  categoryId: number | null;
  languageCode: string;
  difficulty: string;
  courseType: string;
  estimatedMinutes: number;
  status: string;
  version: number;
  modules: {
    id: string;
    title: string;
    description: string | null;
    sortOrder: number;
    lessons: {
      id: string;
      title: string;
      lessonType: string;
      durationMinutes: number;
      isPreview: boolean;
    }[];
  }[];
  publishingRequests: {
    id: string;
    status: string;
    submissionNotes: string | null;
    reviewNotes: string | null;
    submittedAt: string;
  }[];
  analytics: {
    totalEnrolments: number;
    activeLearners: number;
    completedLearners: number;
  };
}

export interface LearnAdminOverview {
  pendingPublishingRequests: number;
  publishedCourses: number;
  totalEnrolments: number;
  pendingInstructors: number;
  totalCategories: number;
}

export interface PublishingRequestRow {
  id: string;
  courseId: string;
  courseTitle: string;
  difficulty: string;
  languageCode: string;
  instructorName: string;
  status: string;
  submissionNotes: string | null;
  reviewNotes: string | null;
  submittedAt: string;
}

export interface InstructorReviewRow {
  userId: string;
  displayName: string;
  expertiseSummary: string | null;
  qualifications: string | null;
  verificationStatus: string;
  verificationNotes: string | null;
}

export interface LearnAuditRow {
  id: string;
  occurredAt: string;
  action: string;
  detail: string | null;
  actorName: string | null;
}

export interface LearnApiId {
  id: string;
  [key: string]: unknown;
}

// --- Learner ---
export const getLearnDashboard = () => apiRequest<LearnDashboardData>('/learn/me/dashboard');
export const getLearnCategories = () => apiRequest<{ items: LearnCategory[] }>('/learn/categories');
export const searchLearnCourses = (params: Record<string, string>) => {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== ''),
  ).toString();
  return apiRequest<{ page: number; pageSize: number; total: number; items: LearnCourseCard[] }>(
    `/learn/courses${qs ? `?${qs}` : ''}`,
  );
};
export const getLearnCourseDetail = (id: string) =>
  apiRequest<LearnCourseDetail>(`/learn/courses/${id}`);
export const enrolInCourse = (id: string) =>
  apiRequest<{ id: string; courseId: string; status: string }>(`/learn/courses/${id}/enrol`, {
    method: 'POST',
    body: {},
  });
export const submitCourseReview = (id: string, rating: number, comment?: string) =>
  apiRequest<LearnApiId>(`/learn/courses/${id}/reviews`, {
    method: 'POST',
    body: { rating, comment: comment ?? '' },
  });
export const getMyEnrolments = () =>
  apiRequest<{ items: LearnEnrolmentRow[] }>('/learn/me/enrolments');
export const updateLessonProgress = (
  enrolmentId: string,
  lessonId: string,
  status: 'IN_PROGRESS' | 'COMPLETED',
) =>
  apiRequest<{
    progressPercent: number;
    courseStatus: string;
    completedLessons: number;
    totalLessons: number;
  }>(`/learn/enrolments/${enrolmentId}/lessons/${lessonId}/progress`, {
    method: 'PUT',
    body: { status },
  });
export const getLearnResources = (params?: Record<string, string>) => {
  const qs = new URLSearchParams(
    Object.entries(params ?? {}).filter(([, v]) => Boolean(v)),
  ).toString();
  return apiRequest<{ items: LearnResourceRow[] }>(`/learn/resources${qs ? `?${qs}` : ''}`);
};
export const getLearnSaved = () => apiRequest<{ items: LearnSavedRow[] }>('/learn/me/saved');
export const saveLearnItem = (targetType: 'COURSE' | 'RESOURCE', targetId: string, note?: string) =>
  apiRequest<LearnApiId>('/learn/me/saved', {
    method: 'POST',
    body: { targetType, targetId, note: note ?? '' },
  });
export const removeLearnSaved = (targetType: 'COURSE' | 'RESOURCE', targetId: string) =>
  apiRequest<{ removed: boolean }>(`/learn/me/saved/${targetType}/${targetId}`, {
    method: 'DELETE',
  });

// --- Instructor ---
export const getInstructorDashboard = () =>
  apiRequest<InstructorDashboardData>('/learn/instructor/dashboard');
export const getInstructorCourses = () =>
  apiRequest<{ items: InstructorCourseRow[] }>('/learn/instructor/courses');
export const createInstructorCourse = (body: Record<string, unknown>) =>
  apiRequest<InstructorCourseDetail>('/learn/instructor/courses', { method: 'POST', body });
export const getInstructorCourse = (id: string) =>
  apiRequest<InstructorCourseDetail>(`/learn/instructor/courses/${id}`);
export const addCourseModule = (courseId: string, title: string, description?: string) =>
  apiRequest<LearnApiId>(`/learn/instructor/courses/${courseId}/modules`, {
    method: 'POST',
    body: { title, description: description ?? '' },
  });
export const addModuleLesson = (moduleId: string, body: Record<string, unknown>) =>
  apiRequest<LearnApiId>(`/learn/instructor/modules/${moduleId}/lessons`, {
    method: 'POST',
    body,
  });
export const submitCourseForReview = (courseId: string, notes?: string) =>
  apiRequest<{ courseId: string; status: string }>(
    `/learn/instructor/courses/${courseId}/submit-review`,
    { method: 'POST', body: { notes: notes ?? '' } },
  );

// --- Admin ---
export const getLearnAdminOverview = () => apiRequest<LearnAdminOverview>('/learn/admin/overview');
export const getPublishingRequests = () =>
  apiRequest<{ items: PublishingRequestRow[] }>('/learn/admin/publishing-requests');
export const reviewPublishingRequest = (
  id: string,
  decision: 'APPROVED' | 'REJECTED',
  reviewNotes: string,
) =>
  apiRequest<{ id: string; status: string }>(`/learn/admin/publishing-requests/${id}/review`, {
    method: 'POST',
    body: { decision, reviewNotes },
  });
export const getLearnInstructors = () =>
  apiRequest<{ items: InstructorReviewRow[] }>('/learn/admin/instructors');
export const verifyLearnInstructor = (
  userId: string,
  status: 'VERIFIED' | 'REJECTED' | 'SUSPENDED',
  notes: string,
) =>
  apiRequest<{ user_id: string; verification_status: string }>(
    `/learn/admin/instructors/${userId}/verify`,
    { method: 'POST', body: { status, notes } },
  );
export const createLearnCategory = (body: {
  slug: string;
  name: string;
  description?: string;
  parentId?: number | null;
}) => apiRequest<LearnCategory>('/learn/admin/categories', { method: 'POST', body });
export const getLearnAuditLogs = () =>
  apiRequest<{ items: LearnAuditRow[] }>('/learn/admin/audit-logs');
