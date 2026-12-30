import { Inject, Injectable } from '@nestjs/common';
import { DATABASE, type Database } from '../../platform/index.js';

export interface ChatIntegrationStatus {
  module: string;
  mode: 'CONTRACT_READY' | 'LOCAL_DISK_DEV' | 'SIGNALING_ONLY' | 'PENDING_INTEGRATION';
  connected: boolean;
  note: string;
}

/**
 * Honest integration boundaries & verified role badge resolver for U CHAT.
 * Zero AI/ML services. Never self-assigns verification labels.
 */
@Injectable()
export class ChatContextAdapter {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  getIntegrationStatuses(): ChatIntegrationStatus[] {
    return [
      {
        module: 'REALTIME_SSE',
        mode: 'CONTRACT_READY',
        connected: true,
        note: 'Authenticated Server-Sent Events (/api/v1/chat/events) deliver live messages, typing, read receipts and call signals.',
      },
      {
        module: 'FILE_VAULT_STORAGE',
        mode: 'LOCAL_DISK_DEV',
        connected: true,
        note: 'Membership-checked uploads stored safely outside public web root (.local/chat-uploads, 5 MB max, strict MIME allowlist). No malware scanner configured.',
      },
      {
        module: 'VOICE_VIDEO_MEDIA',
        mode: 'SIGNALING_ONLY',
        connected: false,
        note: 'Call session invitations, accept/reject/end states and SSE signaling are live. External WebRTC TURN/SFU relay server is required for WAN audio/video media.',
      },
      {
        module: 'U_LEARN',
        mode: 'CONTRACT_READY',
        connected: false,
        note: 'Context cards link to U LEARN routes safely; live cross-module API permission checks activate via approved integration contract.',
      },
      {
        module: 'U_CAREER',
        mode: 'CONTRACT_READY',
        connected: false,
        note: 'Context cards link to U CAREER job/application routes safely; live cross-module API validation activates via approved integration contract.',
      },
      {
        module: 'U_FREELANCING',
        mode: 'PENDING_INTEGRATION',
        connected: false,
        note: 'U Freelancing module is not built yet. Context links are labelled as pending integration.',
      },
      {
        module: 'U_CONNECT',
        mode: 'PENDING_INTEGRATION',
        connected: false,
        note: 'U Connect module is not built yet. Contact discovery uses verified shared NOVA5 profiles.',
      },
    ];
  }

  /**
   * Computes honest verified role badges strictly from shared identity roles
   * (never user-supplied flags).
   */
  async getVerifiedBadgesForUsers(userIds: string[]): Promise<Map<string, string[]>> {
    const map = new Map<string, string[]>();
    if (userIds.length === 0) return map;
    const rows = await this.db
      .selectFrom('identity.user_role')
      .select(['user_id', 'role_code'])
      .where('user_id', 'in', userIds)
      .execute();

    const labels: Record<string, string> = {
      ADMINISTRATOR: 'Platform Admin',
      INSTRUCTOR: 'Verified Instructor',
      MENTOR: 'Verified Mentor',
      RECRUITER: 'Recruiter',
      ORG_ADMIN: 'Organisation Admin',
    };

    for (const r of rows) {
      const label = labels[r.role_code];
      if (!label) continue;
      const list = map.get(r.user_id) ?? [];
      if (!list.includes(label)) list.push(label);
      map.set(r.user_id, list);
    }
    return map;
  }
}
