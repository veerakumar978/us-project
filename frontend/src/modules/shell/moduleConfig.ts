import type { ComponentType, SVGProps } from 'react';
import {
  BookmarkIcon,
  BriefcaseIcon,
  ChatIcon,
  CompassIcon,
  ConnectIcon,
  FileTextIcon,
  JobsIcon,
  LearnIcon,
  UsersIcon,
} from '../../design-system/Icons';
import type { RoleCode, Workspace } from '../../shared/api/identity';

export type ModuleId = 'connect' | 'freelancing' | 'learn' | 'jobs' | 'chat';

export interface NavItem {
  label: string;
  to: string;
  end?: boolean;
}

export interface ModuleMeta {
  id: ModuleId;
  /** Always used for accessible names and desktop labels. */
  name: string;
  /** Compact visible label for tight mobile bottom bars. */
  shortName: string;
  path: string;
  tagline: string;
  description: string;
  category: string;
  accent: 'teal' | 'navy' | 'sky' | 'emerald' | 'indigo';
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  featureCount: number;
  buildOrder: string;
  showWorkspaceBadge?: boolean;
  plannedFeatures: string[];
  handoffs: string[];
  audienceNote?: string;
}

export const MODULES: ModuleMeta[] = [
  {
    id: 'connect',
    name: 'U Connect',
    shortName: 'Connect',
    path: '/connect',
    tagline: 'Connect. Create. Prove. Grow.',
    description: 'Build a professional network, prove skills, help others, and collaborate.',
    category: 'Social & Feed',
    accent: 'teal',
    icon: ConnectIcon,
    featureCount: 8,
    buildOrder: 'Active (Step 10)',
    plannedFeatures: [
      'Chronological activity feed with shared learning links',
      'Create posts (plain text + safe external links)',
      'Reactions and comments stored in PostgreSQL',
      'Discover people using shared profiles and skills',
      'Send, accept, or decline connection requests',
    ],
    handoffs: [
      'Shared U Learn resources appear as linked cards in the feed',
      'Connected profiles link directly to U Chat conversations',
    ],
    audienceNote: 'Everyone signed in to the platform can see posts published to U Connect.',
  },
  {
    id: 'freelancing',
    name: 'U Freelancing',
    shortName: 'Work',
    path: '/freelancing',
    tagline: 'Find Talent. Get Hired. Finish Work.',
    description: 'Discover freelancers, fixed-price services, and project briefs.',
    category: 'Marketplace',
    accent: 'navy',
    icon: BriefcaseIcon,
    featureCount: 11,
    buildOrder: 'Active (Step 11)',
    showWorkspaceBadge: true,
    plannedFeatures: [
      'Client workspace to create, edit, and manage projects',
      'Freelancer marketplace search with active filter chips',
      'Submit, review, accept, or decline proposals',
      'Engagements with milestone progress tracking',
      'Availability status and simulated payment status panel',
    ],
    handoffs: [
      'Open a context-linked U Chat directly from a project or proposal',
      'Role switcher toggles Client vs. Freelancer views without new accounts',
    ],
    audienceNote:
      'Only the project owner will see submitted proposals. Simulated — no money is moved.',
  },
  {
    id: 'learn',
    name: 'U Learn',
    shortName: 'Learn',
    path: '/learn',
    tagline: 'Curated courses, books & videos',
    description: 'Discover courses, books and videos.',
    category: 'Discovery',
    accent: 'sky',
    icon: LearnIcon,
    featureCount: 6,
    buildOrder: 'Phase 1–3 Live (U LEARN)',
    plannedFeatures: [
      'Browse and search learning resources by category and level',
      'Resource detail pages with creator attribution',
      'Safe external video & YouTube link previews (no hosting)',
      'Save resources to your personal learning list',
      'Share any resource straight into the U Connect feed',
    ],
    handoffs: [
      'Share to U Connect creates a linked post without duplicating content',
      'Saved items surface directly in your Dashboard snapshot',
    ],
  },
  {
    id: 'jobs',
    name: 'Jobs',
    shortName: 'Jobs',
    path: '/jobs',
    tagline: 'U CAREER · Evidence-based career ecosystem',
    description: 'Explore jobs, build Career DNA, prove skills and track applications.',
    category: 'Careers',
    accent: 'emerald',
    icon: JobsIcon,
    featureCount: 10,
    buildOrder: 'Live (U CAREER)',
    showWorkspaceBadge: true,
    plannedFeatures: [
      'Search jobs by role, skills, and location with removable filter chips',
      'Job detail view with clear employer context',
      'Save jobs for later review',
      'Simple application preview showing exactly what is shared',
      'Track application statuses (and recruiter listings view)',
    ],
    handoffs: [
      'Message the recruiter in U Chat with the job title linked in context',
      'Skills from your common profile help evaluate fit consistently',
    ],
    audienceNote: 'Only the recruiter for this job will see your submitted application.',
  },
  {
    id: 'chat',
    name: 'U Chat',
    shortName: 'Chat',
    path: '/chat',
    tagline: 'Context-linked one-to-one messaging',
    description: 'Talk with the people you work with.',
    category: 'Messaging',
    accent: 'indigo',
    icon: ChatIcon,
    featureCount: 6,
    buildOrder: 'Live (U CHAT)',
    plannedFeatures: [
      'Two-pane desktop conversation list and message view',
      'Separate mobile list and thread screens with Back navigation',
      'Stored 1-to-1 message history in PostgreSQL',
      'Start a chat from a connection, freelance project, or job',
      'Always-visible context header linking back to the source item',
    ],
    handoffs: [
      'Chats preserve the originating job, project, or connection context',
      'Being connected on U Connect does not expose private threads to others',
    ],
  },
];

export const MODULE_BY_ID: Record<ModuleId, ModuleMeta> = Object.fromEntries(
  MODULES.map((mod) => [mod.id, mod]),
) as Record<ModuleId, ModuleMeta>;

export function getModuleNav(moduleId: ModuleId, workspace: Workspace): NavItem[] {
  switch (moduleId) {
    case 'connect':
      return [
        { label: 'Home Feed', to: '/connect', end: true },
        { label: 'My Network', to: '/connect/network' },
        { label: 'Challenges', to: '/connect/challenges' },
        { label: 'Collaboration', to: '/connect/collaboration' },
        { label: 'U Circles', to: '/connect/circles' },
        { label: 'Opportunities', to: '/connect/opportunities' },
        { label: 'My Profile', to: '/connect/profile' },
        { label: 'Saved', to: '/connect/saved' },
      ];
    case 'freelancing':
      if (workspace === 'CLIENT') {
        return [
          { label: 'My projects', to: '/freelancing/projects' },
          { label: 'Marketplace', to: '/freelancing', end: true },
          { label: 'Engagements', to: '/freelancing/engagements' },
        ];
      }
      return [
        { label: 'Marketplace', to: '/freelancing', end: true },
        { label: 'My proposals', to: '/freelancing/proposals' },
        { label: 'Engagements', to: '/freelancing/engagements' },
      ];
    case 'learn':
      return [
        { label: 'Browse', to: '/learn', end: true },
        { label: 'Saved', to: '/learn/saved' },
        { label: 'My resources', to: '/learn/my-resources' },
      ];
    case 'jobs':
      if (workspace === 'RECRUITER') {
        return [
          { label: 'My listings', to: '/jobs/listings' },
          { label: 'Find jobs', to: '/jobs', end: true },
        ];
      }
      return [
        { label: 'Find jobs', to: '/jobs', end: true },
        { label: 'Saved', to: '/jobs/saved' },
        { label: 'My applications', to: '/jobs/applications' },
      ];
    case 'chat':
      return [];
  }
}

export interface QuickAction {
  title: string;
  description: string;
  to: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  status: 'Ready now' | 'Preview';
}

/** Up to 3 role-aware quick actions following screen-specifications.md §6. */
export function getQuickActions(workspace: Workspace, roles: { code: RoleCode }[]): QuickAction[] {
  const isLearner = roles.some((role) => role.code === 'LEARNER');
  if (workspace === 'FREELANCER') {
    return [
      {
        title: 'Explore marketplace',
        description: 'Browse open projects, services, and U Freelancing workspace.',
        to: '/freelancing',
        icon: CompassIcon,
        status: 'Ready now',
      },
      {
        title: 'My services & U Proof',
        description: 'Manage fixed-price packages, U Available, and portfolio.',
        to: '/freelancing/my-services',
        icon: BriefcaseIcon,
        status: 'Ready now',
      },
      {
        title: 'My proposals',
        description: 'Track submitted proposals and open U Progress engagements.',
        to: '/freelancing/my-proposals',
        icon: FileTextIcon,
        status: 'Ready now',
      },
    ];
  }
  if (workspace === 'CLIENT') {
    return [
      {
        title: 'My projects',
        description: 'Open your client workspace and review received proposals.',
        to: '/freelancing/my-projects',
        icon: BriefcaseIcon,
        status: 'Ready now',
      },
      {
        title: 'Find freelancers',
        description: 'Search talent with U Available and U Proof portfolios.',
        to: '/freelancing/freelancers',
        icon: UsersIcon,
        status: 'Ready now',
      },
      {
        title: 'Engagements',
        description: 'Review deliverables and simulated payment status.',
        to: '/freelancing/engagements',
        icon: FileTextIcon,
        status: 'Ready now',
      },
    ];
  }
  if (workspace === 'RECRUITER') {
    return [
      {
        title: 'My job listings',
        description: 'Manage postings and review candidate applications.',
        to: '/jobs/listings',
        icon: BriefcaseIcon,
        status: 'Preview',
      },
      {
        title: 'Find jobs',
        description: 'Preview the unified job search experience.',
        to: '/jobs',
        icon: JobsIcon,
        status: 'Preview',
      },
      {
        title: 'My profile',
        description: 'Review how candidates see your public profile.',
        to: '/profile',
        icon: UsersIcon,
        status: 'Ready now',
      },
    ];
  }
  if (isLearner) {
    return [
      {
        title: 'Browse U Learn',
        description: 'Discover curated courses, guides, and video links.',
        to: '/learn',
        icon: LearnIcon,
        status: 'Preview',
      },
      {
        title: 'Saved learning',
        description: 'Return to bookmarked courses and resources.',
        to: '/learn/saved',
        icon: BookmarkIcon,
        status: 'Preview',
      },
      {
        title: 'Edit profile',
        description: 'Update your skills and learning interests.',
        to: '/profile/edit',
        icon: UsersIcon,
        status: 'Ready now',
      },
    ];
  }
  return [
    {
      title: 'Open U Connect',
      description: 'Share updates, prove skills, help others, and discover collaborators.',
      to: '/connect',
      icon: ConnectIcon,
      status: 'Ready now',
    },
    {
      title: 'My Network',
      description: 'Discover people, manage connections, and follow authors.',
      to: '/connect/network',
      icon: UsersIcon,
      status: 'Ready now',
    },
    {
      title: 'Edit profile',
      description: 'Keep your common headline, bio, skills, and interests current.',
      to: '/profile/edit',
      icon: FileTextIcon,
      status: 'Ready now',
    },
  ];
}
