import { apiRequest } from './client';

export interface ChatContextRef {
  module: 'U_LEARN' | 'U_CAREER' | 'U_FREELANCING' | 'U_CONNECT' | 'ORGANISATION';
  type: string | null;
  id: string | null;
  title: string | null;
  status: string | null;
  url: string | null;
}

export interface ChatConversationSummary {
  id: string;
  kind: 'DIRECT' | 'GROUP' | 'WORKROOM' | 'CHANNEL';
  workroomType: string | null;
  channelVisibility: string | null;
  title: string;
  description: string | null;
  priorityCategory: string;
  memberRole: string;
  requestStatus: string;
  memberCount: number;
  peerUserId: string | null;
  lastMessagePreview: string | null;
  lastMessageAt: string;
  unreadCount: number;
  isMuted: boolean;
  isArchived: boolean;
  isPinned: boolean;
  isStarred: boolean;
  isImportant: boolean;
  isDemo: boolean;
  context: ChatContextRef | null;
}

export interface ChatConversationDetail {
  id: string;
  kind: 'DIRECT' | 'GROUP' | 'WORKROOM' | 'CHANNEL';
  title: string | null;
  description: string | null;
  workroomType: string | null;
  channelVisibility: string | null;
  myRole: string;
  myPrefs: {
    isMuted: boolean;
    isArchived: boolean;
    isPinned: boolean;
    isStarred: boolean;
    isImportant: boolean;
    requestStatus: string;
  };
  context: ChatContextRef | null;
  members: {
    userId: string;
    displayName: string;
    headline: string | null;
    memberRole: string;
    badges: string[];
  }[];
  pins: { id: string; body: string; pinnedAt: string }[];
  files: { id: string; originalName: string; mimeType: string; sizeBytes: number }[];
  tasks: { id: string; title: string; status: string; dueDate: string | null }[];
  polls: { id: string; question: string; options: string[]; isClosed: boolean }[];
  actions: {
    id: string;
    actionType: string;
    title: string;
    details: string | null;
    status: string;
  }[];
}

export interface ChatMessageRow {
  id: string;
  senderId: string | null;
  senderName: string;
  clientId: string;
  messageType: string;
  body: string;
  deleted: boolean;
  replyToId: string | null;
  forwardedLabel: string | null;
  editedAt: string | null;
  createdAt: string;
  pinned: boolean;
  saved: boolean;
  reactions: { emoji: string; count: number; mine: boolean }[];
  attachments: { id: string; originalName: string; mimeType: string; sizeBytes: number }[];
}

export interface ChatDirectoryPerson {
  userId: string;
  displayName: string;
  headline: string | null;
  badges: string[];
  onlineStatus: string;
}

export interface ChatIntegrationStatus {
  module: string;
  mode: string;
  connected: boolean;
  note: string;
}

export interface ChatHomeData {
  counts: {
    totalConversations: number;
    unreadConversations: number;
    pinnedConversations: number;
    workrooms: number;
    messageRequests: number;
    savedMessages: number;
    pendingActions: number;
  };
  recentConversations: ChatConversationSummary[];
  upcomingMeetings: {
    id: string;
    title: string;
    startsAt: string;
    endsAt: string;
    status: string;
  }[];
  integrations: ChatIntegrationStatus[];
}

export interface ChatMeetingRow {
  id: string;
  title: string;
  description: string | null;
  hostName: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  meetingUrl: string | null;
  status: string;
  myRsvp: string;
}

export interface ChatCallRow {
  id: string;
  conversationTitle: string;
  callType: string;
  status: string;
  startedAt: string;
}

export interface ChatSettingsData {
  privacy: {
    showOnline: boolean;
    showLastSeen: boolean;
    sendReadReceipts: boolean;
    sendTypingIndicators: boolean;
    allowMessageRequests: boolean;
    allowGroupInvites: boolean;
  };
  notifications: {
    directMessages: boolean;
    mentions: boolean;
    groupInvites: boolean;
    workroomUpdates: boolean;
    channelPosts: boolean;
    actionRequests: boolean;
    meetingReminders: boolean;
  };
  blockedUsers: { userId: string; displayName: string }[];
}

export const getChatHome = () => apiRequest<ChatHomeData>('/chat/home');
export const getChatDirectory = (q?: string) =>
  apiRequest<{ items: ChatDirectoryPerson[] }>(
    `/chat/directory${q ? `?q=${encodeURIComponent(q)}` : ''}`,
  );
export const listConversations = (params?: { kind?: string; filter?: string }) => {
  const qs = new URLSearchParams(
    Object.entries(params ?? {}).filter(([, v]) => Boolean(v)),
  ).toString();
  return apiRequest<{ items: ChatConversationSummary[]; requests: ChatConversationSummary[] }>(
    `/chat/conversations${qs ? `?${qs}` : ''}`,
  );
};
export const startDirectChat = (peerUserId: string) =>
  apiRequest<{ id: string; reused: boolean }>('/chat/conversations/direct', {
    method: 'POST',
    body: { peerUserId },
  });
export const createChatSpace = (body: {
  kind: 'GROUP' | 'WORKROOM' | 'CHANNEL';
  title: string;
  description?: string;
  workroomType?: string;
  channelVisibility?: string;
}) =>
  apiRequest<{ id: string; title: string; kind: string }>('/chat/conversations', {
    method: 'POST',
    body,
  });
export const getConversationDetail = (id: string) =>
  apiRequest<ChatConversationDetail>(`/chat/conversations/${id}`);
export const respondChatRequest = (id: string, decision: 'ACCEPTED' | 'DECLINED') =>
  apiRequest<{ status: string }>(`/chat/conversations/${id}/request`, {
    method: 'POST',
    body: { decision },
  });
export const updateConversationPrefs = (
  id: string,
  body: Partial<{
    isMuted: boolean;
    isArchived: boolean;
    isPinned: boolean;
    isStarred: boolean;
    isImportant: boolean;
  }>,
) => apiRequest<{ saved: boolean }>(`/chat/conversations/${id}/prefs`, { method: 'PUT', body });

export const getMessages = (convId: string) =>
  apiRequest<{ items: ChatMessageRow[] }>(`/chat/conversations/${convId}/messages`);
export const sendMessage = (
  convId: string,
  body: { clientId: string; body: string; replyToId?: string | null },
) =>
  apiRequest<{ id: string; duplicate: boolean }>(`/chat/conversations/${convId}/messages`, {
    method: 'POST',
    body,
  });
export const editMessage = (messageId: string, body: string) =>
  apiRequest<{ id: string }>(`/chat/messages/${messageId}`, { method: 'PUT', body: { body } });
export const deleteMessage = (messageId: string) =>
  apiRequest<{ deleted: boolean }>(`/chat/messages/${messageId}`, { method: 'DELETE' });
export const toggleMessageReaction = (messageId: string, emoji: string) =>
  apiRequest<{ reacted: boolean }>(`/chat/messages/${messageId}/reactions`, {
    method: 'POST',
    body: { emoji },
  });
export const toggleMessagePin = (messageId: string) =>
  apiRequest<{ pinned: boolean }>(`/chat/messages/${messageId}/pin`, { method: 'POST', body: {} });
export const toggleMessageSave = (messageId: string) =>
  apiRequest<{ saved: boolean }>(`/chat/messages/${messageId}/save`, { method: 'POST', body: {} });
export const markConversationRead = (convId: string) =>
  apiRequest<{ ok: boolean }>(`/chat/conversations/${convId}/read`, { method: 'POST', body: {} });
export const emitTyping = (convId: string) =>
  apiRequest<{ sent: boolean }>(`/chat/conversations/${convId}/typing`, {
    method: 'POST',
    body: {},
  });

export const getSavedMessages = () =>
  apiRequest<{
    items: {
      messageId: string;
      conversationId: string;
      conversationTitle: string;
      senderName: string;
      body: string;
    }[];
  }>('/chat/saved');

export const discoverChannels = () =>
  apiRequest<{
    items: { id: string; title: string; description: string | null; joined: boolean }[];
  }>('/chat/channels/discover');
export const joinChannel = (id: string) =>
  apiRequest<{ joined: boolean }>(`/chat/channels/${id}/join`, { method: 'POST', body: {} });
export const votePoll = (pollId: string, optionIndex: number) =>
  apiRequest<{ counts: number[]; totalVotes: number }>(`/chat/polls/${pollId}/vote`, {
    method: 'POST',
    body: { optionIndex },
  });

export const createWorkroomTask = (convId: string, title: string) =>
  apiRequest<{ id: string }>(`/chat/conversations/${convId}/tasks`, {
    method: 'POST',
    body: { title },
  });
export const updateWorkroomTask = (
  taskId: string,
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED',
) => apiRequest<{ status: string }>(`/chat/tasks/${taskId}`, { method: 'PUT', body: { status } });

export const createActionMessage = (
  convId: string,
  body: { actionType: string; title: string; details?: string },
) => apiRequest<{ id: string }>(`/chat/conversations/${convId}/actions`, { method: 'POST', body });
export const respondActionMessage = (
  actionId: string,
  response: 'ACCEPTED' | 'REJECTED' | 'COMPLETED',
) =>
  apiRequest<{ status: string }>(`/chat/actions/${actionId}/respond`, {
    method: 'POST',
    body: { response },
  });

export const uploadChatFile = (
  convId: string,
  body: { fileName: string; mimeType: string; contentBase64: string },
) =>
  apiRequest<{ id: string; originalName: string }>(`/chat/conversations/${convId}/files`, {
    method: 'POST',
    body,
  });
export const getFileVault = (q?: string) =>
  apiRequest<{
    items: {
      id: string;
      conversationId: string;
      conversationTitle: string;
      originalName: string;
      mimeType: string;
      sizeBytes: number;
      uploaderName: string;
    }[];
  }>(`/chat/files${q ? `?q=${encodeURIComponent(q)}` : ''}`);

export const searchChatAll = (q: string) =>
  apiRequest<{
    messages: {
      id: string;
      conversationId: string;
      conversationTitle: string;
      senderName: string;
      body: string;
    }[];
    files: {
      id: string;
      conversationId: string;
      originalName: string;
      conversationTitle: string;
    }[];
    conversations: ChatConversationSummary[];
  }>(`/chat/search?q=${encodeURIComponent(q)}`);

export const listMeetings = () => apiRequest<{ items: ChatMeetingRow[] }>('/chat/meetings');
export const createMeeting = (body: {
  title: string;
  startsAt: string;
  endsAt: string;
  description?: string;
  meetingUrl?: string;
}) => apiRequest<{ id: string }>('/chat/meetings', { method: 'POST', body });
export const rsvpMeeting = (id: string, status: 'ACCEPTED' | 'DECLINED') =>
  apiRequest<{ rsvp: string }>(`/chat/meetings/${id}/rsvp`, { method: 'POST', body: { status } });
export const listCalls = () => apiRequest<{ items: ChatCallRow[] }>('/chat/calls');
export const startCallSession = (conversationId: string, callType: 'AUDIO' | 'VIDEO') =>
  apiRequest<{ id: string; status: string; mediaNotice: string }>('/chat/calls', {
    method: 'POST',
    body: { conversationId, callType },
  });

export const getChatSettings = () => apiRequest<ChatSettingsData>('/chat/settings');
export const updateChatPrivacy = (body: ChatSettingsData['privacy']) =>
  apiRequest<{ saved: boolean }>('/chat/settings/privacy', { method: 'PUT', body });
export const updateChatNotifications = (body: ChatSettingsData['notifications']) =>
  apiRequest<{ saved: boolean }>('/chat/settings/notifications', { method: 'PUT', body });
export const unblockChatUser = (userId: string) =>
  apiRequest<{ blocked: boolean }>(`/chat/blocks/${userId}`, { method: 'DELETE' });

export const submitChatReport = (body: {
  targetType: 'MESSAGE' | 'USER' | 'GROUP' | 'CHANNEL' | 'WORKROOM';
  targetId: string;
  reason: string;
  reportedExcerpt?: string;
}) => apiRequest<{ id: string }>('/chat/reports', { method: 'POST', body });
export const getChatAdminOverview = () =>
  apiRequest<{
    totalConversations: number;
    totalMessages: number;
    openReports: number;
    totalCalls: number;
    totalMeetings: number;
    activeFiles: number;
    privacyPolicyNote: string;
  }>('/chat/admin/overview');
export const getChatReports = () =>
  apiRequest<{
    items: {
      id: string;
      targetType: string;
      reason: string;
      reportedExcerpt: string | null;
      status: string;
      reporterName: string;
    }[];
  }>('/chat/admin/reports');
export const moderateChatReport = (reportId: string, action: string, notes: string) =>
  apiRequest<{ status: string }>(`/chat/admin/reports/${reportId}/moderate`, {
    method: 'POST',
    body: { action, notes },
  });
