/**
 * Tiny calendar-feed proxy. Browsers can't read D2L / Google / Outlook .ics feeds directly
 * (CORS), so the app asks this endpoint to fetch them. It only returns iCalendar data,
 * refuses private/internal hosts, and stores nothing.
 */
const MAX_BYTES = 5 * 1024 * 1024;

function isBlockedHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (/^(0|10|127)\./.test(h) || /^169\.254\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  if (h === '::1' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80')) return true;
  if (h === 'metadata.google.internal') return true;
  return false;
}

export interface ProxyResult { status: number; body: string; contentType: string }

export async function fetchIcs(rawUrl: unknown): Promise<ProxyResult> {
  const err = (status: number, message: string): ProxyResult => ({ status, body: JSON.stringify({ error: message }), contentType: 'application/json' });
  if (typeof rawUrl !== 'string' || rawUrl.length > 2048) return err(400, 'Missing calendar link.');
  let url: URL;
  try {
    url = new URL(rawUrl.trim().replace(/^webcals?:\/\//i, 'https://'));
  } catch {
    return err(400, 'That link isn’t a valid URL.');
  }
  if (url.protocol !== 'https:') return err(400, 'Calendar links must start with https:// (or webcal://).');
  if (isBlockedHost(url.hostname)) return err(400, 'That address isn’t allowed.');

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url.href, { redirect: 'follow', signal: ctrl.signal, headers: { 'User-Agent': 'CalmFrogs-Calendar/1.0', Accept: 'text/calendar, text/plain, */*' } });
    if (res.status === 401 || res.status === 403) return err(502, 'The calendar service refused the request. The link may be private, expired, or require sign-in.');
    if (!res.ok) return err(502, `The calendar service responded with ${res.status}.`);
    const finalHost = new URL(res.url || url.href).hostname;
    if (isBlockedHost(finalHost)) return err(400, 'That address isn’t allowed.');
    const len = Number(res.headers.get('content-length') ?? 0);
    if (len > MAX_BYTES) return err(413, 'That calendar is too large.');
    const text = await res.text();
    if (text.length > MAX_BYTES) return err(413, 'That calendar is too large.');
    if (!/BEGIN:VCALENDAR/.test(text.slice(0, 5000))) {
      return err(422, /<html/i.test(text.slice(0, 500)) ? 'That link opened a web page, not a calendar feed. Copy the iCal / .ics subscription link instead.' : 'That link didn’t return calendar (.ics) data.');
    }
    return { status: 200, body: text, contentType: 'text/calendar; charset=utf-8' };
  } catch (e) {
    return err(504, (e as Error).name === 'AbortError' ? 'The calendar took too long to respond.' : 'Couldn’t reach that calendar.');
  } finally {
    clearTimeout(timer);
  }
}
