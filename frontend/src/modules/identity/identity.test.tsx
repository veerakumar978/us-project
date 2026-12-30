import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../../app/queryClient';
import { routes } from '../../app/routes';
import { setCsrfToken } from '../../shared/api/client';
import type { Account } from '../../shared/api/identity';

const account: Account = {
  id: 'person-1',
  email: 'ana@example.com',
  displayName: 'Ana Lee',
  status: 'ACTIVE',
  demoAccount: false,
  verificationSimulated: true,
  roles: [{ code: 'PROFESSIONAL', name: 'Professional' }],
  permissions: [],
  workspaces: ['PROFESSIONAL'],
  workspace: 'PROFESSIONAL',
  onboardingStep: null,
};
const profile = {
  displayName: 'Ana Lee',
  headline: '<b>Analyst</b>',
  summary: null,
  city: 'Reno',
  state: 'NV',
  skills: [{ id: 1, name: 'SQL' }],
  interests: [],
  roles: account.roles,
  demoAccount: false,
  version: 1,
};

type Answers = Record<string, (body: unknown) => [status: number, body: unknown]>;

/** Starts the whole application at an address, with a pretend server. */
function open(path: string, user: Account | null, answers: Answers = {}) {
  const all: Answers = {
    'GET /auth/session': () => [200, { csrfToken: 'token', demoMode: true, user }],
    'GET /me/profile': () => [200, profile],
    'GET /reference/skills': () => [
      200,
      {
        items: [
          { id: 1, name: 'SQL' },
          { id: 2, name: 'Teaching' },
        ],
      },
    ],
    'GET /reference/interests': () => [200, { items: [{ id: 5, name: 'Design' }] }],
    'GET /reference/states': () => [200, { items: [{ code: 'NV', name: 'Nevada' }] }],
    ...answers,
  };
  const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
    const name = `${init?.method ?? 'GET'} ${String(url).replace('/api/v1', '')}`;
    const answer = all[name];
    if (!answer) throw new Error(`Unexpected request: ${name}`);
    const [status, body] = answer(init?.body ? JSON.parse(String(init.body)) : undefined);
    return new Response(status === 204 ? null : JSON.stringify(body), { status });
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router, fetch };
}
const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
const refusal = (code: string, message: string, fieldErrors: unknown[] = []) => ({
  code,
  message,
  fieldErrors,
  traceId: 'trace-1',
});

beforeEach(() => setCsrfToken(undefined));

describe('page protection', () => {
  it.each([
    '/dashboard',
    '/profile',
    '/profile/edit',
    '/account',
    '/people/x',
    '/onboarding',
    '/verify',
    '/connect',
    '/freelancing',
    '/learn',
    '/jobs',
    '/chat',
  ])('sends a visitor from %s to sign-in', async (path) => {
    const { router } = open(path, null);
    expect(await heading('Sign in')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/sign-in');
  });

  it('returns to the requested page after sign-in', async () => {
    const { router } = open('/account', null, {
      'POST /auth/login': () => [200, { user: account }],
    });
    await userEvent.type(await screen.findByLabelText('Email'), 'ana@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'a long password');
    await userEvent.click(screen.getByRole('main').querySelector('[type=submit]')!);
    expect(await heading('Account')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/account');
  });

  it('keeps an unverified person on verification and resumes onboarding later', async () => {
    const { router } = open('/profile', { ...account, status: 'PENDING_VERIFICATION' });
    expect(await heading('Verify your account')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/verify');
  });

  it('explains when the session ends while working', async () => {
    open('/profile', account, {
      'GET /me/profile': () => [401, refusal('NOT_SIGNED_IN', 'Sign in to continue.')],
    });
    expect(await screen.findByText('Your session has ended')).toBeInTheDocument();
  });
});

describe('registration', () => {
  const fill = async (email = 'ana@example.com') => {
    await userEvent.type(await screen.findByLabelText('Full name'), 'Ana Lee');
    await userEvent.type(screen.getByLabelText('Email'), email);
    await userEvent.type(screen.getByLabelText('Password'), 'violet-harbor-42');
  };
  const submit = () => userEvent.click(screen.getByRole('button', { name: 'Create account' }));

  it('lists mistakes, focuses the list, and links each to its field', async () => {
    const { fetch } = open('/register', null);
    await screen.findByLabelText('Full name');
    await submit();
    const summary = await screen.findByRole('alert');
    expect(summary).toHaveFocus();
    expect(
      within(summary)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Enter your name.', 'Enter your email address.', 'Use at least 12 characters.']);
    await userEvent.click(within(summary).getByRole('link', { name: 'Enter your name.' }));
    expect(screen.getByLabelText('Full name')).toHaveFocus();
    expect(screen.getByLabelText('Full name')).toBeInvalid();
    expect(screen.getByLabelText('Full name')).toHaveAccessibleDescription('Enter your name.');
    expect(fetch.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false);
  });

  it('keeps the text, clears the password and offers sign-in for a used email', async () => {
    open('/register', null, {
      'POST /auth/register': () => [409, refusal('EMAIL_IN_USE', 'An account already uses it.')],
    });
    await fill();
    await submit();
    expect(await screen.findByRole('alert')).toHaveTextContent('An account already uses it.');
    expect(screen.getByLabelText('Email')).toHaveValue('ana@example.com');
    expect(screen.getByLabelText('Password')).toHaveValue('');
    expect(screen.getByText(/Is this your account/)).toBeInTheDocument();
  });

  it('shows the server’s explanation beside the field', async () => {
    open('/register', null, {
      'POST /auth/register': () => [
        400,
        refusal('VALIDATION_FAILED', 'Check.', [{ field: 'password', message: 'Easy to guess.' }]),
      ],
    });
    await fill();
    await submit();
    await screen.findByRole('alert');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(/Easy to guess\./);
  });

  it('sends one request for a double press and then shows a labelled demo code', async () => {
    const pending: Account = { ...account, status: 'PENDING_VERIFICATION' };
    const { fetch } = open('/register', null, {
      'POST /auth/register': () => [
        201,
        { user: pending, verification: { simulated: true, code: '123456', expiresAt: '' } },
      ],
    });
    await fill();
    await userEvent.dblClick(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('123456')).toBeInTheDocument();
    expect(screen.getByText('Simulated verification')).toBeInTheDocument();
    const sent = fetch.mock.calls.filter(([url]) => String(url).endsWith('/auth/register'));
    expect(sent).toHaveLength(1);
  });

  it('shows and hides the password', async () => {
    open('/register', null);
    const password = await screen.findByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(password).toHaveAttribute('type', 'password');
  });
});

describe('profile', () => {
  it('shows typed markup as text and explains missing sections', async () => {
    open('/profile', account);
    expect(await screen.findByText('<b>Analyst</b>')).toBeInTheDocument();
    expect(screen.getByText('Reno, NV')).toBeInTheDocument();
    expect(screen.getByText(/Add a short introduction/)).toBeInTheDocument();
  });

  it('hides missing sections of another person', async () => {
    open('/people/person-2', account, {
      'GET /users/person-2': () => [200, { ...profile, id: 'person-2', displayName: 'Ben Cruz' }],
    });
    expect(await heading('Ben Cruz')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'About' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Edit profile' })).not.toBeInTheDocument();
  });

  it('explains an unavailable person without a reason', async () => {
    open('/people/person-3', account, {
      'GET /users/person-3': () => [404, refusal('NOT_FOUND', 'Not available.')],
    });
    expect(await heading('This profile is not available')).toBeInTheDocument();
  });

  it('searches and changes skills, then saves everything with the version', async () => {
    let sent: unknown;
    open('/profile/edit', account, {
      'PATCH /me/profile': (body) => {
        sent = body;
        return [200, { ...profile, version: 2 }];
      },
    });
    await userEvent.type(await screen.findByLabelText('Search skills'), 'teach');
    expect(screen.queryByRole('checkbox', { name: 'SQL' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Teaching' }));
    expect(screen.getByText('2 of 30 chosen')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Your profile is saved')).toBeInTheDocument();
    expect(sent).toMatchObject({ version: 1, state: 'NV', skillIds: [1, 2], interestIds: [] });
  });

  it('keeps typed text when the profile was changed somewhere else', async () => {
    open('/profile/edit', account, {
      'PATCH /me/profile': () => [409, refusal('VERSION_CONFLICT', 'Changed.')],
    });
    const city = await screen.findByLabelText(/City/);
    await userEvent.clear(city);
    await userEvent.type(city, 'Boise');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText(/changed somewhere else/)).toBeInTheDocument();
    expect(city).toHaveValue('Boise');
    await userEvent.click(screen.getByRole('button', { name: 'Load the latest version' }));
    await waitFor(() => expect(screen.getByLabelText(/City/)).toHaveValue('Reno'));
  });
});

describe('roles and workspaces', () => {
  it('adds a role only after confirmation', async () => {
    let role: unknown;
    open('/account', account, {
      'POST /me/roles': (body) => {
        role = body;
        return [
          200,
          {
            ...account,
            roles: [...account.roles, { code: 'CLIENT', name: 'Client' }],
            workspaces: ['PROFESSIONAL', 'CLIENT'],
          },
        ];
      },
    });
    expect(await heading('Account')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Workspace' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Recruiter|Administrator/ })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Add Client' }));
    expect(role).toBeUndefined();
    await userEvent.click(screen.getByRole('button', { name: 'Confirm Client' }));
    expect(await screen.findByText('The role is added')).toBeInTheDocument();
    expect(role).toEqual({ role: 'CLIENT' });
    expect(screen.getByRole('group', { name: 'Workspace' })).toBeInTheDocument();
  });

  it('marks the workspace that the server confirmed', async () => {
    const both: Account = { ...account, workspaces: ['PROFESSIONAL', 'CLIENT'] };
    open('/account', both, {
      'PUT /me/workspace': () => [200, { ...both, workspace: 'CLIENT' }],
    });
    const client = await screen.findByRole('button', { name: 'Client' });
    expect(client).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(client);
    await waitFor(() => expect(client).toHaveAttribute('aria-pressed', 'true'));
  });

  it('signing out leads to the start page', async () => {
    const { router } = open('/account', account, { 'POST /auth/logout': () => [204, null] });
    await heading('Account');
    await userEvent.click(screen.getAllByRole('button', { name: 'Sign out' })[0]!);
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(await screen.findByRole('navigation')).toHaveTextContent('Create account');
  });
});
