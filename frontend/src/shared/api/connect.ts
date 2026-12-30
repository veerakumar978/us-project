import { apiRequest } from './client';

export type PostType = 'UPDATE' | 'HELP_REQUEST' | 'BUILD_UPDATE' | 'RESOURCE_SHARE' | 'REPOST';
export type ReactionType = 'LIKE' | 'INSIGHTFUL' | 'HELPFUL' | 'CELEBRATE';
export type LinkHostType = 'YOUTUBE' | 'GITHUB' | 'ARTICLE' | 'OTHER';
export type RelationshipState = 'SELF' | 'CONNECTED' | 'REQUEST_SENT' | 'REQUEST_RECEIVED' | 'NONE';
export type ProjectStatus = 'IDEA' | 'BUILDING' | 'LAUNCHED' | 'PAUSED';
export type CoverTheme = 'teal' | 'navy' | 'sky' | 'emerald' | 'indigo';
export type SavedItemType = 'POST' | 'CHALLENGE' | 'COLLABORATION' | 'RESOURCE' | 'EXTERNAL_LINK';

export interface PersonSummary {
  id: string;
  displayName: string;
  headline: string | null;
  city: string | null;
  state: string | null;
  roles: { code: string; name: string }[];
  skills: { id: number; name: string }[];
  interests: { id: number; name: string }[];
  demoAccount: boolean;
}

export interface NetworkPerson extends PersonSummary {
  relationship: RelationshipState;
  requestId: string | null;
  isFollowing: boolean;
  mutualConnections: number;
}

export interface PostItem {
  id: string;
  postType: PostType;
  body: string;
  linkUrl: string | null;
  linkTitle: string | null;
  linkHostType: LinkHostType | null;
  helpStatus: 'OPEN' | 'RESOLVED' | null;
  acceptedCommentId: string | null;
  createdAt: string;
  updatedAt: string;
  author: PersonSummary;
  project: {
    id: string;
    title: string;
    category: string;
    status: ProjectStatus;
    coverTheme: CoverTheme;
  } | null;
  circle: { id: string; name: string; slug: string } | null;
  sharedPost: { id: string; body: string; postType: PostType; authorName: string } | null;
  reactionCount: number;
  myReaction: ReactionType | null;
  commentCount: number;
  isFollowingAuthor: boolean;
  savedItemId: string | null;
  canEdit: boolean;
}

export interface CommentItem {
  id: string;
  postId: string;
  body: string;
  createdAt: string;
  author: PersonSummary;
  canDelete: boolean;
}

export interface ConnectionRequestItem {
  id: string;
  status: string;
  direction: 'received' | 'sent';
  createdAt: string;
  person: PersonSummary;
}

export interface PersonSummaryStats {
  userId: string;
  connectionsCount: number;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  skillProofsCount: number;
  projectsCount: number;
  completedChallengesCount: number;
  relationship: RelationshipState;
  requestId: string | null;
  isFollowing: boolean;
}

export interface SkillProofItem {
  id: string;
  userId: string;
  skillId: number | null;
  skillName: string;
  description: string;
  projectTitle: string | null;
  projectUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  demoVideoUrl: string | null;
  status: 'SELF_REPORTED' | 'EVIDENCE_LINKED' | 'REVIEWED';
  createdAt: string;
  updatedAt: string;
}

export interface BuildProjectItem {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  category: string;
  status: ProjectStatus;
  externalUrl: string | null;
  coverTheme: CoverTheme;
  createdAt: string;
  updatedAt: string;
  updateCount?: number;
}

export interface ChallengeItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  isDemo: boolean;
  participantsCount: number;
  myStatus: 'IN_PROGRESS' | 'COMPLETED' | null;
  savedItemId: string | null;
}

export interface ChallengeDetail extends ChallengeItem {
  instructions: string;
  submissions: {
    id: string;
    submissionUrl: string;
    description: string;
    createdAt: string;
    author: PersonSummary | null;
    feedback: {
      id: string;
      body: string;
      createdAt: string;
      author: PersonSummary | null;
    }[];
  }[];
}

export interface CollaborationItem {
  id: string;
  title: string;
  description: string;
  category: string;
  availabilityNote: string;
  status: 'OPEN' | 'CLOSED';
  createdAt: string;
  owner: PersonSummary | null;
  skills: { id: number; name: string }[];
  interestsCount: number;
  myInterestStatus: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN' | null;
  isOwner: boolean;
  savedItemId: string | null;
}

export interface CollaborationDetail extends CollaborationItem {
  interests: {
    id: string;
    message: string;
    status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN';
    createdAt: string;
    person: PersonSummary | null;
  }[];
}

export interface CircleItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  membersCount: number;
  postsCount: number;
  myRole: 'MEMBER' | 'MODERATOR' | 'OWNER' | null;
}

export interface CircleDetail {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  membersCount: number;
  myRole: 'MEMBER' | 'MODERATOR' | 'OWNER' | null;
  members: (PersonSummary & { memberRole: string; joinedAt: string })[];
}

export interface OpportunityItem {
  id: string;
  kind:
    | 'COLLABORATION'
    | 'CHALLENGE'
    | 'U_HELP'
    | 'FREELANCE_PREVIEW'
    | 'LEARNING_PREVIEW'
    | 'JOB_PREVIEW';
  title: string;
  summary: string;
  meta: string;
  to: string;
  matchReasons: string[];
  simulated: boolean;
}

export interface SavedItem {
  id: string;
  itemType: SavedItemType;
  targetId: string | null;
  externalUrl: string | null;
  title: string;
  note: string | null;
  createdAt: string;
}

export interface CareerData {
  experience: {
    id: string;
    title: string;
    organization: string;
    periodLabel: string;
    summary: string | null;
  }[];
  education: { id: string; institution: string; credential: string; periodLabel: string }[];
  links: { id: string; label: string; url: string }[];
}

const qs = (params: Record<string, string | number | undefined>) => {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') sp.set(k, String(v));
  }
  const str = sp.toString();
  return str ? `?${str}` : '';
};

/* ── Feed & Posts ── */
export const getFeed = (params: {
  tab?: 'for-you' | 'following' | 'latest';
  type?: PostType;
  helpStatus?: 'OPEN' | 'RESOLVED';
  circleId?: string;
  authorId?: string;
  cursor?: string;
  limit?: number;
}) => apiRequest<{ items: PostItem[]; nextCursor: string | null }>(`/connect/posts${qs(params)}`);

export const getPost = (id: string) => apiRequest<PostItem>(`/connect/posts/${id}`);
export const createPost = (body: {
  postType: PostType;
  body: string;
  linkUrl?: string | null;
  linkTitle?: string | null;
  projectId?: string | null;
  circleId?: string | null;
  sharedPostId?: string | null;
}) => apiRequest<PostItem>('/connect/posts', { method: 'POST', body });
export const updatePost = (
  id: string,
  body: {
    body?: string;
    linkUrl?: string | null;
    linkTitle?: string | null;
    helpStatus?: 'OPEN' | 'RESOLVED';
    acceptedCommentId?: string | null;
  },
) => apiRequest<PostItem>(`/connect/posts/${id}`, { method: 'PATCH', body });
export const deletePost = (id: string) =>
  apiRequest<void>(`/connect/posts/${id}`, { method: 'DELETE' });

export const reactPost = (id: string, reactionType: ReactionType = 'LIKE') =>
  apiRequest<{ count: number; myReaction: ReactionType | null }>(`/connect/posts/${id}/reaction`, {
    method: 'PUT',
    body: { reactionType },
  });
export const unreactPost = (id: string) =>
  apiRequest<{ count: number; myReaction: ReactionType | null }>(`/connect/posts/${id}/reaction`, {
    method: 'DELETE',
  });

export const getComments = (postId: string) =>
  apiRequest<{ items: CommentItem[] }>(`/connect/posts/${postId}/comments`);
export const addComment = (postId: string, body: string) =>
  apiRequest<CommentItem>(`/connect/posts/${postId}/comments`, { method: 'POST', body: { body } });
export const deleteComment = (postId: string, commentId: string) =>
  apiRequest<void>(`/connect/posts/${postId}/comments/${commentId}`, { method: 'DELETE' });

/* ── Network ── */
export const searchPeople = (params: { q?: string; skillId?: number; page?: number }) =>
  apiRequest<{ items: NetworkPerson[] }>(`/connect/people${qs(params)}`);
export const getPersonSummary = (id: string) =>
  apiRequest<PersonSummaryStats>(`/connect/people/${id}/summary`);
export const getConnections = () => apiRequest<{ items: NetworkPerson[] }>('/connect/connections');
export const removeConnection = (userId: string) =>
  apiRequest<void>(`/connect/connections/${userId}`, { method: 'DELETE' });
export const getRequests = (direction: 'received' | 'sent') =>
  apiRequest<{ items: ConnectionRequestItem[] }>(`/connect/requests${qs({ direction })}`);
export const sendConnectionRequest = (recipientId: string) =>
  apiRequest<ConnectionRequestItem>('/connect/requests', { method: 'POST', body: { recipientId } });
export const respondConnectionRequest = (
  requestId: string,
  status: 'ACCEPTED' | 'DECLINED' | 'CANCELLED',
) =>
  apiRequest<{ id: string; status: string }>(`/connect/requests/${requestId}`, {
    method: 'PATCH',
    body: { status },
  });
export const getFollowing = () => apiRequest<{ items: NetworkPerson[] }>('/connect/follows');
export const followUser = (userId: string) =>
  apiRequest<{ following: boolean }>(`/connect/follows/${userId}`, { method: 'PUT' });
export const unfollowUser = (userId: string) =>
  apiRequest<{ following: boolean }>(`/connect/follows/${userId}`, { method: 'DELETE' });
export const blockUser = (userId: string) =>
  apiRequest<{ blocked: boolean }>(`/connect/blocks/${userId}`, { method: 'PUT' });
export const reportContent = (body: {
  targetType: 'POST' | 'COMMENT' | 'USER' | 'COLLABORATION' | 'SUBMISSION';
  targetId: string;
  reason: 'SPAM' | 'HARASSMENT' | 'MISINFORMATION' | 'INAPPROPRIATE' | 'OTHER';
  details?: string;
}) => apiRequest<{ id: string; status: string }>('/connect/reports', { method: 'POST', body });

/* ── Signature: SkillProof & Build in Public ── */
export const getSkillProofs = (userId: string) =>
  apiRequest<{ items: SkillProofItem[] }>(`/connect/users/${userId}/skill-proofs`);
export const createSkillProof = (body: {
  skillName: string;
  description: string;
  projectTitle?: string | null;
  projectUrl?: string | null;
  githubUrl?: string | null;
  portfolioUrl?: string | null;
  demoVideoUrl?: string | null;
}) => apiRequest<SkillProofItem>('/connect/skill-proofs', { method: 'POST', body });
export const deleteSkillProof = (id: string) =>
  apiRequest<void>(`/connect/skill-proofs/${id}`, { method: 'DELETE' });

export const getUserProjects = (userId: string) =>
  apiRequest<{ items: BuildProjectItem[] }>(`/connect/users/${userId}/projects`);
export const createProject = (body: {
  title: string;
  description: string;
  category: string;
  status: ProjectStatus;
  externalUrl?: string | null;
  coverTheme?: CoverTheme;
}) => apiRequest<BuildProjectItem>('/connect/projects', { method: 'POST', body });
export const deleteProject = (id: string) =>
  apiRequest<void>(`/connect/projects/${id}`, { method: 'DELETE' });

/* ── Challenges ── */
export const getChallenges = (params: { category?: string; difficulty?: string }) =>
  apiRequest<{ items: ChallengeItem[] }>(`/connect/challenges${qs(params)}`);
export const getChallenge = (id: string) =>
  apiRequest<ChallengeDetail>(`/connect/challenges/${id}`);
export const joinChallenge = (id: string) =>
  apiRequest<ChallengeDetail>(`/connect/challenges/${id}/join`, { method: 'POST' });
export const submitChallenge = (id: string, body: { submissionUrl: string; description: string }) =>
  apiRequest<ChallengeDetail>(`/connect/challenges/${id}/submissions`, { method: 'POST', body });
export const addChallengeFeedback = (submissionId: string, body: string) =>
  apiRequest(`/connect/submissions/${submissionId}/feedback`, { method: 'POST', body: { body } });
export const getCompletedChallenges = (userId: string) =>
  apiRequest<{
    items: {
      id: string;
      title: string;
      category: string;
      difficulty: string;
      completedAt: string | null;
    }[];
  }>(`/connect/users/${userId}/completed-challenges`);

/* ── Collaboration ── */
export const getCollaborations = (params: { q?: string; category?: string; skillId?: number }) =>
  apiRequest<{ items: CollaborationItem[] }>(`/connect/collaborations${qs(params)}`);
export const getCollaboration = (id: string) =>
  apiRequest<CollaborationDetail>(`/connect/collaborations/${id}`);
export const createCollaboration = (body: {
  title: string;
  description: string;
  category: string;
  availabilityNote: string;
  skillIds: number[];
}) => apiRequest<CollaborationDetail>('/connect/collaborations', { method: 'POST', body });
export const updateCollaboration = (id: string, body: { status: 'OPEN' | 'CLOSED' }) =>
  apiRequest<CollaborationDetail>(`/connect/collaborations/${id}`, { method: 'PATCH', body });
export const deleteCollaboration = (id: string) =>
  apiRequest<void>(`/connect/collaborations/${id}`, { method: 'DELETE' });
export const expressInterest = (id: string, message: string) =>
  apiRequest<CollaborationDetail>(`/connect/collaborations/${id}/interests`, {
    method: 'POST',
    body: { message },
  });
export const respondInterest = (
  collabId: string,
  interestId: string,
  status: 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN',
) =>
  apiRequest<CollaborationDetail>(`/connect/collaborations/${collabId}/interests/${interestId}`, {
    method: 'PATCH',
    body: { status },
  });

/* ── U Circles ── */
export const getCircles = (q?: string) =>
  apiRequest<{ items: CircleItem[] }>(`/connect/circles${qs({ q })}`);
export const getCircle = (id: string) => apiRequest<CircleDetail>(`/connect/circles/${id}`);
export const joinCircle = (id: string) =>
  apiRequest<CircleDetail>(`/connect/circles/${id}/membership`, { method: 'PUT' });
export const leaveCircle = (id: string) =>
  apiRequest<{ joined: boolean }>(`/connect/circles/${id}/membership`, { method: 'DELETE' });

/* ── Opportunities & Saved ── */
export const getOpportunities = () =>
  apiRequest<{ items: OpportunityItem[] }>('/connect/opportunities');
export const getSavedItems = (type?: SavedItemType) =>
  apiRequest<{ items: SavedItem[] }>(`/connect/saved${qs({ type })}`);
export const saveItem = (body: {
  itemType: SavedItemType;
  targetId?: string | null;
  externalUrl?: string | null;
  title: string;
  note?: string | null;
}) => apiRequest<SavedItem>('/connect/saved', { method: 'POST', body });
export const deleteSavedItem = (id: string) =>
  apiRequest<void>(`/connect/saved/${id}`, { method: 'DELETE' });

/* ── Optional Career Profile Records (UC-Q02) ── */
export const getCareerData = (userId: string) =>
  apiRequest<CareerData>(`/identity/career/users/${userId}`);
export const addExperience = (body: {
  title: string;
  organization: string;
  periodLabel: string;
  summary?: string;
}) => apiRequest('/identity/career/experience', { method: 'POST', body });
export const deleteExperience = (id: string) =>
  apiRequest<void>(`/identity/career/experience/${id}`, { method: 'DELETE' });
export const addEducation = (body: {
  institution: string;
  credential: string;
  periodLabel: string;
}) => apiRequest('/identity/career/education', { method: 'POST', body });
export const deleteEducation = (id: string) =>
  apiRequest<void>(`/identity/career/education/${id}`, { method: 'DELETE' });
export const addPortfolioLink = (body: { label: string; url: string }) =>
  apiRequest('/identity/career/links', { method: 'POST', body });
export const deletePortfolioLink = (id: string) =>
  apiRequest<void>(`/identity/career/links/${id}`, { method: 'DELETE' });
