import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchIcs } from '../../server/icsProxy';

const CAL = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR';
const json = (r: { body: string }) => JSON.parse(r.body) as { error: string };

function mockFetch(body: string, init: { status?: number; url?: string; headers?: Record<string, string> } = {}) {
  const res = new Response(body, { status: init.status ?? 200, headers: init.headers });
  if (init.url) Object.defineProperty(res, 'url', { value: init.url });
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(res);
}

afterEach(() => vi.restoreAllMocks());

describe('calendar proxy (/api/ics)', () => {
  it.each([
    [undefined, /missing/i],
    [42, /missing/i],
    ['not a url', /valid url/i],
    ['http://example.com/cal.ics', /https/i],
    ['ftp://example.com/cal.ics', /https/i],
  ])('rejects bad input %j', async (input, msg) => {
    const spy = vi.spyOn(globalThis, 'fetch');
    const r = await fetchIcs(input);
    expect(r.status).toBe(400);
    expect(json(r).error).toMatch(msg);
    expect(spy).not.toHaveBeenCalled();
  });

  it.each(['https://localhost/x.ics', 'https://127.0.0.1/x.ics', 'https://10.0.0.5/x.ics', 'https://192.168.1.10/x.ics', 'https://172.20.0.1/x.ics', 'https://169.254.169.254/latest', 'https://[::1]/x.ics', 'https://printer.local/x.ics'])(
    'blocks private address %s without fetching it',
    async (url) => {
      const spy = vi.spyOn(globalThis, 'fetch');
      const r = await fetchIcs(url);
      expect(r.status).toBe(400);
      expect(spy).not.toHaveBeenCalled();
    },
  );

  it('returns calendar text for a valid feed and converts webcal:// to https://', async () => {
    const spy = mockFetch(CAL, { headers: { 'content-type': 'text/calendar' } });
    const r = await fetchIcs('webcal://calendar.example.com/feed.ics');
    expect(r.status).toBe(200);
    expect(r.contentType).toContain('text/calendar');
    expect(r.body).toContain('BEGIN:VCALENDAR');
    expect(String(spy.mock.calls[0][0])).toBe('https://calendar.example.com/feed.ics');
  });

  it('refuses responses that are not calendars (e.g. a login page)', async () => {
    mockFetch('<html>Sign in</html>');
    const r = await fetchIcs('https://d2l.example.edu/feed.ics');
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(json(r).error).toMatch(/calendar/i);
  });

  it('explains private or expired links', async () => {
    mockFetch('nope', { status: 403 });
    const r = await fetchIcs('https://d2l.example.edu/feed.ics');
    expect(r.status).toBe(502);
    expect(json(r).error).toMatch(/private, expired/i);
  });

  it('blocks redirects that land on an internal address', async () => {
    mockFetch(CAL, { url: 'https://127.0.0.1/secret' });
    const r = await fetchIcs('https://calendar.example.com/feed.ics');
    expect(r.status).toBe(400);
  });

  it('refuses oversized calendars', async () => {
    mockFetch(CAL, { headers: { 'content-length': String(6 * 1024 * 1024) } });
    const r = await fetchIcs('https://calendar.example.com/feed.ics');
    expect(r.status).toBe(413);
  });
});
