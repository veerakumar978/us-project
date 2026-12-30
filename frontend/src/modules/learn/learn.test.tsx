import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../../app/queryClient';
import { routes } from '../../app/routes';
import type { Account } from '../../shared/api/identity';

const learnerUser: Account = {
  id: 'u-1',
  email: 'priya@example.com',
  displayName: 'Priya Nair',
  status: 'ACTIVE',
  demoAccount: true,
  verificationSimulated: true,
  roles: [{ code: 'PROFESSIONAL', name: 'Professional' }],
  permissions: ['PROFILE_VIEW', 'LEARN_STUDY'],
  workspaces: ['PROFESSIONAL'],
  workspace: 'PROFESSIONAL',
  onboardingStep: null,
};

const instructorUser: Account = {
  ...learnerUser,
  id: 'inst-1',
  displayName: 'Meera Rao',
  roles: [{ code: 'INSTRUCTOR', name: 'Instructor' }],
  permissions: ['PROFILE_VIEW', 'LEARN_STUDY', 'LEARN_INSTRUCT'],
};

function renderAt(path: string, user: Account | null) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const target = String(url).replace('/api/v1', '');
    if (target === '/auth/session') {
      return new Response(JSON.stringify({ csrfToken: 'tok', demoMode: true, user }), {
        status: 200,
      });
    }
    if (target === '/learn/me/dashboard') {
      return new Response(
        JSON.stringify({
          summary: {
            enrolledCourses: 2,
            activeCourses: 1,
            completedCourses: 1,
            lessonsCompleted: 5,
            savedItems: 3,
            skillsTracked: 4,
          },
          continueLearning: [],
          recommendedCourses: [],
          recommendationNote: 'Deterministic rule-based catalogue selection — zero AI.',
          integrations: [],
        }),
        { status: 200 },
      );
    }
    if (target === '/learn/instructor/dashboard') {
      return new Response(
        JSON.stringify({
          totalCourses: 4,
          publishedCourses: 3,
          pendingReview: 1,
          draftCourses: 0,
          totalEnrolments: 12,
          totalCompletions: 5,
        }),
        { status: 200 },
      );
    }
    if (target === '/learn/certificates/verify/UL-2026-ABCDEF') {
      return new Response(
        JSON.stringify({
          outcome: 'VALID',
          certificateCode: 'UL-2026-ABCDEF',
          learnerName: 'Priya Nair',
          title: 'Accessible React & TypeScript Fundamentals',
          issuingOrganisation: 'NOVA5 U LEARN',
          criteriaSummary: 'Completed all lessons.',
          disclaimer: 'Internal platform completion record.',
        }),
        { status: 200 },
      );
    }
    if (target === '/learn/lab/exercises') {
      return new Response(
        JSON.stringify({
          sandboxStatus: {
            note: 'Learner code is never executed on the primary NOVA5 API server.',
          },
          items: [
            {
              id: 'lab-1',
              title: 'Semantic Profile Card',
              language: 'HTML',
              difficulty: 'BEGINNER',
              instructions: 'Build an accessible card.',
              starterCode: '<article>Hi</article>',
              expectedOutput: null,
              executionMode: 'BROWSER_SANDBOX',
              isDemo: true,
              latestStatus: null,
            },
          ],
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

describe('U LEARN Phases 1–3 workspaces', () => {
  it('renders Learner Home with full 15-item ecosystem nav and Zero-AI badge', async () => {
    renderAt('/learn', learnerUser);
    expect(await screen.findByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
    expect(screen.getByText(/Zero AI/)).toBeInTheDocument();
    expect(await screen.findByText('5')).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'u learn learner navigation' });
    expect(within(nav).getAllByRole('link')).toHaveLength(15);
  });

  it('renders Instructor Dashboard with Review Queue navigation', async () => {
    renderAt('/instructor', instructorUser);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Creator Studio Dashboard' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('12')).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'u learn instructor navigation' });
    expect(within(nav).getByRole('link', { name: 'Review Queue' })).toBeInTheDocument();
  });

  it('renders public certificate verification page for anonymous visitors', async () => {
    renderAt('/learn/verify/UL-2026-ABCDEF', null);
    expect(await screen.findByText('VALID')).toBeInTheDocument();
    expect(screen.getByText('Accessible React & TypeScript Fundamentals')).toBeInTheDocument();
    expect(screen.getByText(/Internal platform completion record/)).toBeInTheDocument();
  });

  it('renders U LEARN Lab with honest sandbox execution notice', async () => {
    renderAt('/learn/lab', learnerUser);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'U LEARN Lab' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/never executed on the primary NOVA5 API server/),
    ).toBeInTheDocument();
    expect(screen.getByText('Semantic Profile Card')).toBeInTheDocument();
  });
});
