import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../../app/queryClient';
import { routes } from '../../app/routes';
import type { Account } from '../../shared/api/identity';

const candidateUser: Account = {
  id: 'cand-1',
  email: 'maya@example.com',
  displayName: 'Maya Torres',
  status: 'ACTIVE',
  demoAccount: true,
  verificationSimulated: true,
  roles: [{ code: 'PROFESSIONAL', name: 'Professional' }],
  permissions: [
    'PROFILE_VIEW',
    'PROFILE_EDIT_OWN',
    'CAREER_SELF_MANAGE',
    'CAREER_JOB_DISCOVER',
    'CAREER_APPLY_OWN',
    'CAREER_INVITATION_RESPOND',
  ],
  workspaces: ['PROFESSIONAL'],
  workspace: 'PROFESSIONAL',
  onboardingStep: null,
};

const recruiterUser: Account = {
  ...candidateUser,
  id: 'rec-1',
  displayName: 'Karen Whitfield',
  roles: [
    { code: 'PROFESSIONAL', name: 'Professional' },
    { code: 'RECRUITER', name: 'Recruiter' },
  ],
  permissions: [
    ...candidateUser.permissions,
    'WORKSPACE_RECRUITER',
    'CAREER_EMPLOYER_ACCESS',
    'CAREER_JOB_MANAGE',
    'CAREER_PIPELINE_MANAGE',
  ],
  workspaces: ['PROFESSIONAL', 'RECRUITER'],
};

const adminUser: Account = {
  ...candidateUser,
  id: 'adm-1',
  displayName: 'Alex Chen',
  roles: [
    { code: 'PROFESSIONAL', name: 'Professional' },
    { code: 'ADMINISTRATOR', name: 'Administrator' },
  ],
  permissions: [
    ...candidateUser.permissions,
    'ADMIN_VERIFICATION_MANAGE',
    'ADMIN_MODERATION_MANAGE',
    'ADMIN_ROLE_MANAGE',
    'ADMIN_AUDIT_VIEW',
  ],
};

function renderAt(path: string, user: Account) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const target = String(url).replace('/api/v1', '');
    if (target === '/auth/session') {
      return new Response(JSON.stringify({ csrfToken: 'tok', demoMode: true, user }), {
        status: 200,
      });
    }
    if (target === '/career/me/dashboard') {
      return new Response(
        JSON.stringify({
          completion: { done: 6, total: 8, percent: 75 },
          identity: {
            userId: user.id,
            displayName: user.displayName,
            headline: 'UX Designer & React Builder',
            summary: null,
            city: 'Austin',
            state: 'TX',
            demoAccount: true,
          },
          primaryGoal: {
            title: 'Become Senior UI Engineer',
            targetRoleTitle: 'UI Engineer',
            horizonMonths: 24,
          },
          skillsSummary: { total: 5, verified: 1, evidenceLinked: 3, selfReported: 2 },
          applicationsSummary: { total: 2, byStatus: { SHORTLISTED: 1, SUBMITTED: 1 } },
          savedJobsCount: 1,
          pendingInvitationsCount: 1,
          developmentProgress: { activeRoadmaps: 1, stepsDone: 2, stepsTotal: 6 },
          upcomingInterviews: [],
          recommendedJobs: [
            {
              id: 'job-1',
              title: 'UI Engineer – Design Systems',
              employerName: 'Northlake Systems (Demo)',
              workArrangement: 'HYBRID',
              employmentType: 'FULL_TIME',
              locationCity: 'Minneapolis',
              locationState: 'MN',
              verificationStatus: 'DETAILS_CONFIRMED',
              isDemo: true,
            },
          ],
          recommendedLearning: [
            {
              id: 'lr-1',
              title: 'W3C WAI Tutorials',
              provider: 'W3C WAI',
              skillName: 'Accessibility',
              level: 'INTERMEDIATE',
              url: 'https://www.w3.org/WAI/tutorials/',
              description: 'Guides for inclusive UI.',
              isFallbackCatalog: true,
            },
          ],
          recentActivity: [],
          notifications: { unreadCount: 0, items: [] },
          nextActions: [],
          integrations: [],
        }),
        { status: 200 },
      );
    }
    if (target === '/career/categories') {
      return new Response(JSON.stringify({ items: [{ id: 1, slug: 'ui', name: 'Frontend' }] }), {
        status: 200,
      });
    }
    if (target.startsWith('/career/jobs')) {
      return new Response(
        JSON.stringify({
          page: 1,
          pageSize: 12,
          total: 1,
          items: [
            {
              id: 'job-1',
              title: 'UI Engineer – Design Systems',
              employer: {
                id: 'emp-1',
                name: 'Northlake Systems (Demo)',
                logoUrl: null,
                verificationStatus: 'VERIFIED',
              },
              categoryName: 'Frontend',
              opportunityType: 'FULL_TIME',
              employmentType: 'FULL_TIME',
              workArrangement: 'REMOTE',
              experienceLevel: 'MID',
              minYearsExp: 2,
              maxYearsExp: 4,
              salary: { min: 98000, max: 125000, currency: 'USD', period: 'YEAR' },
              location: { city: 'Minneapolis', state: 'MN', country: 'US' },
              applicationDeadline: null,
              externalDestinationUrl: null,
              verificationStatus: 'DETAILS_CONFIRMED',
              isDemo: true,
              publishedAt: '2026-12-30T10:00:00Z',
              skills: [{ id: 1, name: 'React', requirementType: 'REQUIRED' }],
              saved: false,
              applied: false,
            },
          ],
        }),
        { status: 200 },
      );
    }
    if (target === '/career/employers') {
      return new Response(
        JSON.stringify({
          items: [
            {
              id: 'emp-1',
              name: 'Northlake Systems (Demo)',
              slug: 'northlake',
              industry: 'Software',
              city: 'Minneapolis',
              state: 'MN',
              verificationStatus: 'VERIFIED',
              isDemo: true,
              orgRole: 'OWNER',
              memberTitle: 'Lead Recruiter',
            },
          ],
        }),
        { status: 200 },
      );
    }
    if (target === '/career/employers/emp-1/dashboard') {
      return new Response(
        JSON.stringify({
          jobs: { active: 3, draft: 1, closed: 0, total: 4 },
          applications: { total: 5, needingReview: 2, shortlisted: 1, selected: 1 },
          upcomingInterviews: [],
          recentActivity: [],
        }),
        { status: 200 },
      );
    }
    if (target === '/career/admin/overview') {
      return new Response(
        JSON.stringify({
          pendingEmployers: 1,
          pendingEvidenceReviews: 2,
          openReports: 0,
          totalJobs: 5,
          totalAuditEvents: 22,
        }),
        { status: 200 },
      );
    }
    return new Response(JSON.stringify({ items: [] }), { status: 200 });
  });

  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

afterEach(() => vi.restoreAllMocks());

describe('U CAREER workspaces', () => {
  it('renders Candidate Career Home with all 10 nav tabs and hides Employer/Admin links', async () => {
    renderAt('/jobs', candidateUser);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Career Home' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('75%')).toBeInTheDocument();
    expect(screen.queryByText('Fallback Catalog')).not.toBeInTheDocument();
    expect(
      screen.getByText('Curated guides matched to your career goals and skills'),
    ).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'candidate workspace navigation' });
    expect(within(nav).getAllByRole('link')).toHaveLength(10);
    expect(screen.queryByRole('link', { name: 'Employer' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
  });

  it('renders Explore Jobs with real job cards and transparent trust badges', async () => {
    renderAt('/jobs/explore', candidateUser);
    expect(await screen.findByText('UI Engineer – Design Systems')).toBeInTheDocument();
    expect(screen.getByText('Details Confirmed')).toBeInTheDocument();
    expect(screen.getByText('$98,000 – $125,000/yr')).toBeInTheDocument();
  });

  it('renders Employer Dashboard for recruiters with all 11 workspace tabs', async () => {
    renderAt('/employer', recruiterUser);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Northlake Systems (Demo)' }),
    ).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'employer workspace navigation' });
    expect(within(nav).getAllByRole('link')).toHaveLength(11);
    expect(await screen.findByText('3')).toBeInTheDocument();
  });

  it('renders Admin Overview for administrators with all 6 tabs', async () => {
    renderAt('/admin/career', adminUser);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Platform Administration Overview' }),
    ).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'admin workspace navigation' });
    expect(within(nav).getAllByRole('link')).toHaveLength(6);
    expect(await screen.findByText('22')).toBeInTheDocument();
  });
});
