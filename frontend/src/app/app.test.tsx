import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it, vi } from 'vitest';
import { routes } from './routes';

function open(path = '/status') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
    </QueryClientProvider>,
  );
}

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe('application', () => {
  it('shows a loading message, then the connected state', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(reply(200, { status: 'UP', database: 'UP' }));
    open();
    expect(screen.getByText('Checking the connection…')).toBeInTheDocument();
    expect(await screen.findByText('Everything is connected')).toBeInTheDocument();
    expect(screen.getByText(/Non-production demonstration/)).toBeInTheDocument();
  });

  it('separates a database problem from an API problem', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      reply(503, { status: 'DEGRADED', database: 'DOWN' }),
    );
    open();
    expect(await screen.findByText('The database is not responding')).toBeInTheDocument();
  });

  it('explains a lost connection and recovers when checked again', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError());
    open();
    expect(await screen.findByRole('alert')).toHaveTextContent('The service is not available');
    fetch.mockResolvedValue(reply(200, { status: 'UP', database: 'UP' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check again' }));
    expect(await screen.findByText('Everything is connected')).toBeInTheDocument();
  });

  it('shows a helpful page for an unknown address', () => {
    open('/missing');
    expect(screen.getByRole('heading', { name: 'This page is not available' })).toBeInTheDocument();
  });
});
