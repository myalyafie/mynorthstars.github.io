import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ReportRecipientsPanel } from './report-recipients-panel';

const GROUPS = [
  { key: 'group', name: 'Alyafie Group', recipients: ['group@northstars.my'] },
  { key: 'travel', name: 'NorthStar Travel', recipients: ['travel@northstars.my'] },
  { key: 'ecommerce', name: 'Alyafie eCommerce', recipients: ['ecommerce@northstars.my'] },
  { key: 'ventures', name: 'Yusof Ventures', recipients: ['ventures@northstars.my'] },
  { key: 'medical', name: 'Al-Gharamah Medical Tourism', recipients: ['medical@northstars.my'] }
];

let putBody: { business: string; recipients: string[] } | null = null;

function mockFetch() {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method || 'GET').toUpperCase();
    if (url.endsWith('/report-recipients') && method === 'GET') {
      return new Response(JSON.stringify({ groups: GROUPS }), { status: 200 });
    }
    if (url.endsWith('/report-recipients') && method === 'PUT') {
      putBody = JSON.parse(String(init?.body || '{}'));
      const body = putBody as { business: string; recipients: string[] };
      return new Response(
        JSON.stringify({ ok: true, business: body.business, recipients: body.recipients }),
        { status: 200 }
      );
    }
    return new Response('{}', { status: 200 });
  });
}

describe('ReportRecipientsPanel', () => {
  beforeEach(() => {
    putBody = null;
    globalThis.fetch = mockFetch() as unknown as typeof globalThis.fetch;
  });
  afterEach(cleanup);

  it('lists each group and adds/removes recipients', async () => {
    render(<ReportRecipientsPanel lang="en" />);
    expect(await screen.findByText('Alyafie Group')).toBeInTheDocument();
    expect(screen.getByText('group@northstars.my')).toBeInTheDocument();

    const input = screen.getByLabelText('NorthStar Travel — New email address');
    fireEvent.change(input, { target: { value: 'rahman@alyafie.my' } });
    const addButton = within(input.parentElement as HTMLElement).getByRole('button', {
      name: 'Add'
    });
    fireEvent.click(addButton);

    await waitFor(() =>
      expect(putBody).toEqual({
        business: 'travel',
        recipients: ['travel@northstars.my', 'rahman@alyafie.my']
      })
    );
    expect(await screen.findByText('rahman@alyafie.my')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove rahman@alyafie.my' }));
    await waitFor(() =>
      expect(putBody).toEqual({ business: 'travel', recipients: ['travel@northstars.my'] })
    );
  });

  it('rejects an invalid email address', async () => {
    render(<ReportRecipientsPanel lang="en" />);
    const input = await screen.findByLabelText('NorthStar Travel — New email address');
    fireEvent.change(input, { target: { value: 'not-an-email' } });
    fireEvent.click(
      within(input.parentElement as HTMLElement).getByRole('button', { name: 'Add' })
    );
    expect(await screen.findByText('Please enter a valid email address.')).toBeInTheDocument();
    expect(putBody).toBeNull();
  });
});
