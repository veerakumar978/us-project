import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../../app/queryClient';
import { routes } from '../../app/routes';
import type { Account } from '../../shared/api/identity';

const user: Account = {
  id: 'u-1',
  email: 'priya@example.com',
  displayName: 'Priya Nair',
  status: 'ACTIVE',
  demoAccount: true,
  verificationSimulated: true,
  roles: [{ code: 'PROFESSIONAL', name: 'Professional' }],
  permissions: ['PROFILE_VIEW', 'CHAT_USE'],
  workspaces: ['PROFESSIONAL'],
  workspace: 'PROFESSIONAL',
  onboardingStep: null,
};

afterEach(() => vi.restoreAllMocks());

describe('U CHAT workspace UI', () => {
  it('renders U CHAT inbox, tabs and Zero-AI header cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url).replace('/api/v1', '');
      if (target === '/auth/session') {
        return new Response(JSON.stringify({ csrfToken: 'tok', demoMode: true, user }), {
          status: 200,
        });
      }
      if (target.startsWith('/chat/conversations')) {
        return new Response(JSON.stringify({ items: [], requests: [] }), { status: 200 });
      }
      if (target === '/chat/home') {
        return new Response(
          JSON.stringify({
            counts: {
              totalConversations: 2,
              unreadConversations: 1,
              pinnedConversations: 1,
              workrooms: 1,
              messageRequests: 0,
              savedMessages: 0,
              pendingActions: 0,
            },
            recentConversations: [],
            upcomingMeetings: [],
            integrations: [],
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ items: [] }), { status: 200 });
    });

    const router = createMemoryRouter(routes, { initialEntries: ['/chat'] });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Unified Communication Workspace' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Zero AI/).length).toBeGreaterThanOrEqual(1);
    const nav = screen.getByRole('navigation', { name: 'U CHAT navigation' });
    expect(within(nav).getByRole('button', { name: 'Calls & Meetings' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'File Vault' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'Channels' })).toBeInTheDocument();
  });
});
