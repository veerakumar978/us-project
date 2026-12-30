import { apiRequest } from './client';
import type { CoverTheme, PersonSummary } from './connect';

export type AvailabilityState = 'AVAILABLE' | 'BUSY' | 'UNAVAILABLE';
export type ExperienceLevel = 'ENTRY' | 'MID' | 'SENIOR';
export type BudgetType = 'FIXED' | 'RANGE' | 'NEGOTIABLE';
export type WorkMode = 'REMOTE' | 'ONSITE' | 'HYBRID';
export type ServiceTier = 'BASIC' | 'STANDARD' | 'PREMIUM';
export type EngagementStage =
  'IN_PROGRESS' | 'SUBMITTED' | 'REVISION_REQUESTED' | 'APPROVED' | 'COMPLETED';

export interface FreelanceCategory {
  id: number;
  slug: string;
  name: string;
  description: string | null;
}

export interface ChatContextLink {
  available: false;
  simulated: true;
  contextType:
    'PROFILE' | 'SERVICE' | 'PROJECT' | 'PROPOSAL' | 'HIRING_REQUEST' | 'QUOTATION' | 'ENGAGEMENT';
  contextId: string;
  to: string;
  label: string;
}

export interface PaymentStatusView {
  provider: 'NONE';
  simulated: true;
  status: 'SIMULATED_NOT_PAID';
  label: string;
}

export interface FreelancerCardItem extends PersonSummary {
  availability: AvailabilityState;
  availableFrom: string | null;
  hourlyRateCents: number | null;
  startingPriceCents: number | null;
  currency: string;
  experienceLevel: ExperienceLevel;
  preferredLanguage: string;
  avgRating: number | null;
  reviewCount: number;
  completedProjects: number;
  activeServices: number;
  saved: boolean;
}

export interface ServicePackageItem {
  id: string;
  tier: ServiceTier;
  name: string;
  priceCents: number;
  currency: string;
  description: string;
  deliverables: string[];
  deliveryDays: number;
  revisions: number;
  extras: string[];
}

export interface ServiceItem {
  id: string;
  categoryId: number;
  categoryName: string;
  title: string;
  subcategory: string | null;
  description: string;
  thumbnailUrl: string | null;
  coverTheme: CoverTheme;
  status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
  isDemo: boolean;
  createdAt: string;
  freelancer: PersonSummary | null;
  packages: ServicePackageItem[];
  startingPriceCents: number | null;
  fastestDeliveryDays: number | null;
  currency: string;
  avgRating: number | null;
  reviewCount: number;
  saved: boolean;
  isOwner: boolean;
}

export interface PortfolioItem {
  id: string;
  categoryId: number | null;
  title: string;
  description: string;
  tools: string[];
  coverTheme: CoverTheme;
  coverUrl: string | null;
  liveUrl: string | null;
  durationLabel: string | null;
  roleLabel: string | null;
  clientRef: string | null;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  engagementId: string;
  commRating: number;
  qualityRating: number;
  deliveryRating: number;
  profRating: number;
  overallRating: number;
  comment: string | null;
  createdAt: string;
  reviewer: PersonSummary | null;
}

export interface FreelancerDetail extends FreelancerCardItem {
  services: ServiceItem[];
  portfolio: PortfolioItem[];
  reviews: ReviewItem[];
  chat: ChatContextLink;
}

export interface ServiceDetail extends ServiceItem {
  reviews: ReviewItem[];
  chat: ChatContextLink;
}

export interface ProjectItem {
  id: string;
  categoryId: number;
  categoryName: string;
  title: string;
  description: string;
  budgetType: BudgetType;
  budgetMinCents: number | null;
  budgetMaxCents: number | null;
  currency: string;
  deadline: string | null;
  experienceLevel: ExperienceLevel;
  workMode: WorkMode;
  locationNote: string | null;
  status: string;
  isDemo: boolean;
  createdAt: string;
  client: PersonSummary | null;
  skills: { id: number; name: string }[];
  proposalCount: number;
  myProposalStatus: string | null;
  saved: boolean;
  isOwner: boolean;
}

export interface ProjectDetail extends ProjectItem {
  chat: ChatContextLink;
}

export interface ProposalItem {
  id: string;
  projectId?: string;
  projectTitle?: string;
  projectStatus?: string;
  coverMessage: string;
  proposedPriceCents: number;
  currency: string;
  deliveryDays: number;
  clarificationQuestions?: string | null;
  status: string;
  createdAt: string;
  freelancer?: PersonSummary | null;
}

export interface HiringRequestItem {
  id: string;
  serviceId: string | null;
  packageId: string | null;
  sourceEngagementId: string | null;
  requirements: string;
  proposedPriceCents: number;
  currency: string;
  deliveryDays: number;
  notes: string | null;
  status: string;
  createdAt: string;
  isClient: boolean;
  client: PersonSummary | null;
  freelancer: PersonSummary | null;
}

export interface QuotationItem {
  id: string;
  revisionNo: number;
  requestNotes: string;
  budgetHintCents: number | null;
  expectedDeadline: string | null;
  title: string | null;
  scope: string | null;
  totalCents: number | null;
  currency: string;
  deliveryDays: number | null;
  revisions: number | null;
  conditions: string | null;
  expiresAt: string | null;
  status: string;
  isClient: boolean;
  client: PersonSummary | null;
  freelancer: PersonSummary | null;
}

export interface EngagementSummary {
  id: string;
  sourceType: string;
  title: string;
  agreedAmountCents: number;
  currency: string;
  dueDate: string | null;
  stage: EngagementStage;
  payment: PaymentStatusView;
  isClient: boolean;
  client: PersonSummary | null;
  freelancer: PersonSummary | null;
}

export interface DeliverableItem {
  id: string;
  title: string;
  notes: string;
  externalUrl: string | null;
  status: 'SUBMITTED' | 'APPROVED' | 'REVISION_REQUESTED';
  reviewerNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface EngagementDetail extends EngagementSummary {
  projectId: string | null;
  scope: string;
  startDate: string;
  chat: ChatContextLink;
  hasReviewed: boolean;
  deliverables: DeliverableItem[];
}

export interface FreelanceDashboardStats {
  availability: AvailabilityState;
  activeServices: number;
  submittedProposals: number;
  openOpportunities: number;
  postedProjects: number;
  receivedProposals: number;
  pendingRequests: number;
  activeEngagements: number;
  completedEngagements: number;
  savedCount: number;
  reviewCount: number;
  avgRating: number | null;
}

export interface SavedFreelanceItem {
  id: string;
  itemType: 'FREELANCER' | 'PROJECT' | 'SERVICE';
  targetId: string;
  createdAt: string;
}

export interface OwnFreelancerProfile {
  availability: AvailabilityState;
  availableFrom: string | null;
  hourlyRateCents: number | null;
  startingPriceCents: number | null;
  currency: string;
  experienceLevel: ExperienceLevel;
  preferredLanguage: string;
}

export function formatMoney(cents: number | null | undefined, currency = 'USD'): string {
  if (cents === null || cents === undefined) return 'Negotiable';
  const amount = cents / 100;
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(0)}`;
  }
}

export function formatBudget(
  project: Pick<ProjectItem, 'budgetType' | 'budgetMinCents' | 'budgetMaxCents' | 'currency'>,
): string {
  if (project.budgetType === 'NEGOTIABLE') return 'Negotiable';
  if (project.budgetType === 'RANGE' && project.budgetMinCents && project.budgetMaxCents) {
    return `${formatMoney(project.budgetMinCents, project.currency)} – ${formatMoney(project.budgetMaxCents, project.currency)}`;
  }
  return formatMoney(project.budgetMinCents ?? project.budgetMaxCents, project.currency);
}

export const STAGE_LABELS: Record<EngagementStage, string> = {
  IN_PROGRESS: 'In progress',
  SUBMITTED: 'Submitted for review',
  REVISION_REQUESTED: 'Revision requested',
  APPROVED: 'Approved',
  COMPLETED: 'Completed',
};

export const STAGE_ORDER: EngagementStage[] = [
  'IN_PROGRESS',
  'SUBMITTED',
  'REVISION_REQUESTED',
  'APPROVED',
  'COMPLETED',
];

export const AVAILABILITY_LABELS: Record<AvailabilityState, string> = {
  AVAILABLE: 'Available',
  BUSY: 'Busy',
  UNAVAILABLE: 'Unavailable',
};

const qs = (params: Record<string, string | number | boolean | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '' && v !== false) s.set(k, String(v));
  }
  const str = s.toString();
  return str ? `?${str}` : '';
};

export const freelanceApi = {
  categories: () => apiRequest<{ items: FreelanceCategory[] }>('/freelance/categories'),
  dashboard: () => apiRequest<FreelanceDashboardStats>('/freelance/dashboard'),
  freelancers: (
    params: { q?: string; availability?: string; skillId?: number; maxRateCents?: number } = {},
  ) => apiRequest<{ items: FreelancerCardItem[] }>(`/freelance/freelancers${qs(params)}`),
  freelancer: (id: string) => apiRequest<FreelancerDetail>(`/freelance/freelancers/${id}`),
  ownProfile: () => apiRequest<OwnFreelancerProfile>('/freelance/profile/me'),
  saveOwnProfile: (body: OwnFreelancerProfile) =>
    apiRequest<OwnFreelancerProfile>('/freelance/profile/me', { method: 'PUT', body }),

  services: (
    params: { q?: string; categoryId?: number; maxPriceCents?: number; includeOwn?: boolean } = {},
  ) => apiRequest<{ items: ServiceItem[] }>(`/freelance/services${qs(params)}`),
  service: (id: string) => apiRequest<ServiceDetail>(`/freelance/services/${id}`),
  createService: (body: {
    categoryId: number;
    title: string;
    description: string;
    coverTheme?: CoverTheme;
    packages: Omit<ServicePackageItem, 'id'>[];
  }) => apiRequest<{ id: string }>('/freelance/services', { method: 'POST', body }),
  updateServiceStatus: (id: string, status: ServiceItem['status']) =>
    apiRequest<{ id: string; status: string }>(`/freelance/services/${id}/status`, {
      method: 'PATCH',
      body: { status },
    }),
  deleteService: (id: string) =>
    apiRequest<void>(`/freelance/services/${id}`, { method: 'DELETE' }),

  createPortfolio: (body: {
    categoryId?: number | null;
    title: string;
    description: string;
    tools: string[];
    coverTheme?: CoverTheme;
    liveUrl?: string | null;
    durationLabel?: string | null;
    roleLabel?: string | null;
  }) => apiRequest<{ id: string }>('/freelance/portfolio', { method: 'POST', body }),
  deletePortfolio: (id: string) =>
    apiRequest<void>(`/freelance/portfolio/${id}`, { method: 'DELETE' }),

  projects: (
    params: {
      q?: string;
      categoryId?: number;
      experienceLevel?: string;
      workMode?: string;
      ownOnly?: boolean;
    } = {},
  ) => apiRequest<{ items: ProjectItem[] }>(`/freelance/projects${qs(params)}`),
  project: (id: string) => apiRequest<ProjectDetail>(`/freelance/projects/${id}`),
  createProject: (body: {
    categoryId: number;
    title: string;
    description: string;
    budgetType: BudgetType;
    budgetMinCents?: number | null;
    budgetMaxCents?: number | null;
    currency: string;
    deadline?: string | null;
    experienceLevel: ExperienceLevel;
    workMode: WorkMode;
    locationNote?: string | null;
    skillIds: number[];
    status: 'DRAFT' | 'OPEN';
  }) => apiRequest<{ id: string }>('/freelance/projects', { method: 'POST', body }),
  changeProjectStatus: (
    id: string,
    status: 'OPEN' | 'REVIEWING' | 'CANCELLED' | 'CLOSED' | 'COMPLETED',
  ) =>
    apiRequest<{ id: string; status: string }>(`/freelance/projects/${id}/status`, {
      method: 'PATCH',
      body: { status },
    }),

  submitProposal: (
    projectId: string,
    body: {
      coverMessage: string;
      proposedPriceCents: number;
      currency: string;
      deliveryDays: number;
      clarificationQuestions?: string | null;
    },
  ) =>
    apiRequest<{ id: string }>(`/freelance/projects/${projectId}/proposals`, {
      method: 'POST',
      body,
    }),
  projectProposals: (projectId: string) =>
    apiRequest<{ items: ProposalItem[] }>(`/freelance/projects/${projectId}/proposals`),
  myProposals: () => apiRequest<{ items: ProposalItem[] }>('/freelance/proposals/me'),
  decideProposal: (id: string, status: 'SHORTLISTED' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN') =>
    apiRequest<{ id: string; status: string; engagementId: string | null }>(
      `/freelance/proposals/${id}/status`,
      { method: 'PATCH', body: { status } },
    ),

  createHiringRequest: (body: {
    freelancerId: string;
    serviceId?: string | null;
    packageId?: string | null;
    sourceEngagementId?: string | null;
    requirements: string;
    proposedPriceCents: number;
    currency: string;
    deliveryDays: number;
    notes?: string | null;
  }) => apiRequest<{ id: string }>('/freelance/hiring-requests', { method: 'POST', body }),
  hiringRequests: () => apiRequest<{ items: HiringRequestItem[] }>('/freelance/hiring-requests/me'),
  decideHiringRequest: (
    id: string,
    status: 'ACCEPTED' | 'REJECTED' | 'REVISION_REQUESTED' | 'CANCELLED',
  ) =>
    apiRequest<{ id: string; status: string; engagementId: string | null }>(
      `/freelance/hiring-requests/${id}/status`,
      { method: 'PATCH', body: { status } },
    ),

  requestQuotation: (body: {
    freelancerId: string;
    serviceId?: string | null;
    requestNotes: string;
    budgetHintCents?: number | null;
    expectedDeadline?: string | null;
  }) => apiRequest<{ id: string }>('/freelance/quotations', { method: 'POST', body }),
  quotations: () => apiRequest<{ items: QuotationItem[] }>('/freelance/quotations/me'),
  updateQuotation: (
    id: string,
    body: {
      action: 'SEND' | 'ACCEPT' | 'REJECT' | 'REQUEST_CHANGES';
      title?: string;
      scope?: string;
      totalCents?: number;
      currency?: string;
      deliveryDays?: number;
      revisions?: number;
      conditions?: string;
    },
  ) =>
    apiRequest<{ id: string; engagementId: string | null }>(`/freelance/quotations/${id}`, {
      method: 'PATCH',
      body,
    }),

  engagements: () => apiRequest<{ items: EngagementSummary[] }>('/freelance/engagements'),
  engagement: (id: string) => apiRequest<EngagementDetail>(`/freelance/engagements/${id}`),
  changeEngagementStage: (id: string, stage: EngagementStage) =>
    apiRequest<EngagementDetail>(`/freelance/engagements/${id}/stage`, {
      method: 'PATCH',
      body: { stage },
    }),
  submitDeliverable: (
    id: string,
    body: { title: string; notes?: string; externalUrl?: string | null },
  ) =>
    apiRequest<EngagementDetail>(`/freelance/engagements/${id}/deliverables`, {
      method: 'POST',
      body,
    }),
  reviewDeliverable: (
    id: string,
    body: { status: 'APPROVED' | 'REVISION_REQUESTED'; reviewerNote?: string },
  ) => apiRequest<EngagementDetail>(`/freelance/deliverables/${id}`, { method: 'PATCH', body }),
  createReview: (
    id: string,
    body: {
      commRating: number;
      qualityRating: number;
      deliveryRating: number;
      profRating: number;
      overallRating: number;
      comment?: string;
    },
  ) =>
    apiRequest<{ ok: boolean }>(`/freelance/engagements/${id}/reviews`, { method: 'POST', body }),

  saved: () => apiRequest<{ items: SavedFreelanceItem[] }>('/freelance/saved'),
  toggleSaved: (itemType: 'FREELANCER' | 'PROJECT' | 'SERVICE', targetId: string) =>
    apiRequest<{ saved: boolean }>('/freelance/saved/toggle', {
      method: 'POST',
      body: { itemType, targetId },
    }),
  report: (body: {
    targetType: 'SERVICE' | 'PROJECT' | 'REVIEW' | 'PROFILE';
    targetId: string;
    reason: 'SPAM' | 'MISLEADING' | 'INAPPROPRIATE' | 'FRAUD' | 'OTHER';
    details?: string;
  }) => apiRequest<{ ok: boolean }>('/freelance/reports', { method: 'POST', body }),
};
