import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { addDays, todayISO } from '../../src/lib/date';
import { flush, freshStudent, renderApp, SAMPLE_ICS, seed, stored } from '../helpers';

const day = (n: number) => addDays(todayISO(), n).replace(/-/g, '');
const FEED = SAMPLE_ICS([
  'BEGIN:VEVENT', 'UID:a1', `DTSTART:${day(2)}T235900Z`, 'SUMMARY:Homework 7 - Due', 'LOCATION:MATH 10524', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:e1', `DTSTART;VALUE=DATE:${day(4)}`, 'SUMMARY:Midterm Exam', 'LOCATION:CHEM 20123', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:o1', `DTSTART:${day(1)}T150000Z`, 'SUMMARY:Office hours', 'END:VEVENT',
]);

afterEach(() => vi.restoreAllMocks());

describe('D2L & calendar sync page', () => {
  it('validates the link before contacting anything', async () => {
    seed(freshStudent());
    const spy = vi.spyOn(globalThis, 'fetch');
    const { user } = renderApp('/app/connect');
    await user.type(await screen.findByLabelText(/calendar feed link/i), 'http://insecure.example/x.ics');
    await user.click(screen.getByRole('button', { name: /connect & sync/i }));
    expect(screen.getByText(/paste the full calendar feed link/i)).toBeInTheDocument();
    expect(spy).not.toHaveBeenCalled();
  });

  it('connects a D2L feed through /api/ics and creates tasks for deadlines', async () => {
    seed(freshStudent());
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(FEED, { status: 200 }));
    const { user } = renderApp('/app/connect');
    await user.type(await screen.findByLabelText(/calendar feed link/i), 'webcal://d2l.tcu.edu/d2l/le/calendar/feed/user/feed.ics?token=abc');
    await user.click(screen.getByRole('button', { name: /connect & sync/i }));

    await waitFor(() => expect(stored().calendars[0]?.eventCount).toBe(3));
    const [url, init] = spy.mock.calls[0];
    expect(url).toBe('/api/ics');
    expect(JSON.parse(String((init as RequestInit).body)).url).toContain('d2l.tcu.edu');

    const s = stored();
    expect(s.calendars[0]).toMatchObject({ kind: 'd2l', name: 'D2L / TCU Online', autoTasks: true });
    expect(s.tasks.map((t) => t.title).sort()).toEqual(['Homework 7', 'Midterm Exam']);
    expect(await screen.findByText(/connected! found 3 items · 2 added to tasks/i)).toBeInTheDocument();
    expect(screen.getByText('Next 3 weeks from your calendars')).toBeInTheDocument();
  });

  it('shows the proxy’s friendly error and records it for the bell', async () => {
    seed(freshStudent());
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: 'The calendar service refused the request. The link may be private, expired, or require sign-in.' }), { status: 502 }),
    );
    const { user } = renderApp('/app/connect');
    await user.type(await screen.findByLabelText(/calendar feed link/i), 'https://d2l.tcu.edu/feed.ics');
    await user.click(screen.getByRole('button', { name: /connect & sync/i }));
    expect((await screen.findAllByText(/link may be private, expired/i)).length).toBeGreaterThan(0);
    await flush();
    expect(stored().calendars[0].error).toMatch(/private, expired/);
  });

  it('imports an uploaded .ics file without any network request', async () => {
    seed(freshStudent());
    const spy = vi.spyOn(globalThis, 'fetch');
    const { user } = renderApp('/app/connect');
    const file = new File([FEED], 'd2l-export.ics', { type: 'text/calendar' });
    await user.upload(await screen.findByLabelText('Upload calendar file'), file);
    await waitFor(() => expect(stored().events).toHaveLength(3));
    expect(stored().calendars[0]).toMatchObject({ name: 'd2l-export', kind: 'd2l' });
    expect(spy).not.toHaveBeenCalled();
  });

  it('rejects an uploaded file that is not a calendar', async () => {
    seed(freshStudent());
    const { user } = renderApp('/app/connect');
    await user.upload(await screen.findByLabelText('Upload calendar file'), new File(['hello'], 'notes.ics', { type: 'text/calendar' }));
    expect(await screen.findByText(/doesn’t look like a calendar/i)).toBeInTheDocument();
    await flush();
    expect(stored().calendars).toHaveLength(0);
  });

  it('disconnects a calendar and optionally deletes its tasks', async () => {
    seed(freshStudent());
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(FEED, { status: 200 }));
    const { user } = renderApp('/app/connect');
    await user.type(await screen.findByLabelText(/calendar feed link/i), 'https://d2l.tcu.edu/feed.ics');
    await user.click(screen.getByRole('button', { name: /connect & sync/i }));
    await waitFor(() => expect(stored().tasks).toHaveLength(2));

    await user.click(screen.getByRole('button', { name: /disconnect d2l/i }));
    const dlg = await screen.findByRole('dialog');
    await user.click(within(dlg).getByLabelText(/also delete tasks/i));
    await user.click(within(dlg).getByRole('button', { name: 'Disconnect' }));
    await flush();
    const s = stored();
    expect(s.calendars).toHaveLength(0);
    expect(s.events).toHaveLength(0);
    expect(s.tasks).toHaveLength(0);
  });

  it('explains every calendar type', async () => {
    seed(freshStudent());
    const { user } = renderApp('/app/connect');
    expect(await screen.findByText(/sign in to/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Google Calendar' }));
    expect(screen.getByText(/secret address in ical format/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /open tcu online|open google calendar settings/i })).toBeInTheDocument();
  });
});
