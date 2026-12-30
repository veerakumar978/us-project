import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../../app/queryClient';
import { routes } from '../../app/routes';
import type { Account } from '../../shared/api/identity';

const baseAccount: Account = {
  id: 'person-1',
  email: 'sam@example.com',
  displayName: 'Sam Okafor',
  status: 'ACTIVE',
  demoAccount: true,
  verificationSimulated: true,
  roles: [
    { code: 'PROFESSIONAL', name: 'Professional' },
    { code: 'FREELANCER', name: 'Freelancer' },
    { code: 'CLIENT', name: 'Client' },
  ],
  permissions: [],
  workspaces: ['PROFESSIONAL', 'FREELANCER', 'CLIENT'],
  workspace: 'CLIENT',
  onboardingStep: null,
};

const fullProfile = {
  displayName: 'Sam Okafor',
  headline: 'Consultant',
  summary: 'I take on projects.',
  city: 'Denver',
  state: 'CO',
  skills: [{ id: 1, name: 'Strategy' }],
  interests: [{ id: 5, name: 'Freelancing' }],
  roles: baseAccount.roles,
  demoAccount: true,
  version: 1,
};

function open(path: string, user: Account = baseAccount) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const target = String(url).replace('/api/v1', '');
    if (target === '/auth/session') {
      return new Response(JSON.stringify({ csrfToken: 'tok', demoMode: true, user }), {
        status: 200,
      });
    }
    if (target === '/me/profile') {
      return new Response(JSON.stringify(fullProfile), { status: 200 });
    }
    if (target.startsWith('/freelance/')) {
      return new Response(JSON.stringify({ items: [] }), { status: 200 });
    }
    throw new Error(`Unexpected request: ${target}`);
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router };
}

describe('Step 9 dashboard and 5-module navigation', () => {
  it('shows the personalized dashboard, live identity snapshot, and 5 module cards', async () => {
    open('/dashboard');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Welcome back, Sam' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Working as: Client')).toBeInTheDocument();
    expect(await screen.findByText('100%')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /My projects/ })).toBeInTheDocument();
    const list = screen.getByRole('heading', { name: 'Your five workspaces' }).closest('section')!;
    expect(within(list).getAllByRole('listitem')).toHaveLength(5);
    expect(screen.getByText('No module activity yet')).toBeInTheDocument();
    expect(screen.getByText('Nothing saved yet')).toBeInTheDocument();
  });

  it('adapts the module sidebar menu to the active workspace role', async () => {
    open('/freelancing');
    const rail = await screen.findByRole('complementary', { name: 'U Freelancing navigation' });
    expect(within(rail).getByRole('link', { name: 'My Projects' })).toBeInTheDocument();
    expect(within(rail).queryByRole('link', { name: 'My Proposals' })).not.toBeInTheDocument();
  });

  it('shows Freelancer links when active workspace is Freelancer', async () => {
    open('/freelancing', { ...baseAccount, workspace: 'FREELANCER' });
    const rail = await screen.findByRole('complementary', { name: 'U Freelancing navigation' });
    expect(within(rail).getByRole('link', { name: 'My Proposals' })).toBeInTheDocument();
    expect(within(rail).queryByRole('link', { name: 'My Projects' })).not.toBeInTheDocument();
  });

  it('opens and closes the simulated notifications popover', async () => {
    open('/dashboard');
    const bell = await screen.findByRole('button', { name: 'Notifications' });
    await userEvent.click(bell);
    expect(screen.getByRole('region', { name: 'Sample notifications' })).toBeInTheDocument();
    expect(screen.getByText('Simulated')).toBeInTheDocument();
    expect(screen.getByText('No updates yet.')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: 'Sample notifications' })).not.toBeInTheDocument();
  });
});
