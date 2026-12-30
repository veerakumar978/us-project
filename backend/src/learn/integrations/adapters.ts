import { Injectable } from '@nestjs/common';

export interface LearnIntegrationStatus {
  name: string;
  mode: 'CONTRACT_READY' | 'EXTERNAL_LINK_ONLY' | 'SANDBOX_REQUIRED' | 'UNCONFIGURED';
  connected: boolean;
  note: string;
}

/**
 * Honest integration boundary registry for U LEARN (Phases 1–3).
 * No AI/ML services exist anywhere in U LEARN.
 */
@Injectable()
export class LearnIntegrationsService {
  getStatuses(): LearnIntegrationStatus[] {
    return [
      {
        name: 'U_CAREER',
        mode: 'CONTRACT_READY',
        connected: false,
        note: 'Career Bridge visibility settings are live in U LEARN; cross-module push awaits approved shared API contract.',
      },
      {
        name: 'U_CONNECT',
        mode: 'UNCONFIGURED',
        connected: false,
        note: 'U Connect feed sharing activates once U Connect module is implemented.',
      },
      {
        name: 'U_FREELANCING',
        mode: 'UNCONFIGURED',
        connected: false,
        note: 'Project portfolio hand-off activates once U Freelancing module is implemented.',
      },
      {
        name: 'U_CHAT',
        mode: 'UNCONFIGURED',
        connected: false,
        note: 'Direct learning communication activates once U Chat module is implemented.',
      },
      {
        name: 'MEDIA_STORAGE',
        mode: 'EXTERNAL_LINK_ONLY',
        connected: false,
        note: 'Object storage (S3/MinIO) is not configured yet. Videos, documents, and attachments use validated HTTPS links.',
      },
      {
        name: 'VIDEO_CONFERENCING',
        mode: 'EXTERNAL_LINK_ONLY',
        connected: false,
        note: 'Live Learning supports scheduling, registration, and attendance with validated external meeting URLs.',
      },
      {
        name: 'LAB_SANDBOX',
        mode: 'SANDBOX_REQUIRED',
        connected: false,
        note: 'HTML/CSS/JS runs inside an isolated browser iframe sandbox. Python/SQL execution requires an external container sandbox; untrusted code never runs on the API server.',
      },
    ];
  }
}
