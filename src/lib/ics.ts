import type { EventType, ExternalEvent } from './types';
import { addDays, todayISO } from './date';

interface RawEvent { [key: string]: { value: string; params: Record<string, string> } }

/** Unfold RFC 5545 lines and split VEVENT blocks. */
function parseBlocks(text: string): RawEvent[] {
  const lines = text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const events: RawEvent[] = [];
  let cur: RawEvent | null = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { cur = {}; continue; }
    if (line === 'END:VEVENT') { if (cur) events.push(cur); cur = null; continue; }
    if (!cur) continue;
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const left = line.slice(0, idx);
    const value = line.slice(idx + 1);
    const [name, ...paramParts] = left.split(';');
    const params: Record<string, string> = {};
    paramParts.forEach((p) => { const [k, v] = p.split('='); if (k && v) params[k.toUpperCase()] = v.replace(/^"|"$/g, ''); });
    const key = name.toUpperCase();
    if (!cur[key]) cur[key] = { value, params };
  }
  return events;
}

const unescape = (s: string) => s.replace(/\\n/gi, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\').trim();

/** Convert a wall-clock time in an IANA zone to a real Date. */
function zonedToDate(y: number, mo: number, d: number, h: number, mi: number, s: number, tz: string): Date {
  const guess = Date.UTC(y, mo - 1, d, h, mi, s);
  try {
    const fmt = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const parts = Object.fromEntries(fmt.formatToParts(new Date(guess)).map((p) => [p.type, p.value]));
    const asUTC = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
    return new Date(guess - (asUTC - guess));
  } catch {
    return new Date(y, mo - 1, d, h, mi, s);
  }
}

const pad = (n: number) => String(n).padStart(2, '0');

function parseDate(v: { value: string; params: Record<string, string> }): { date: string; time?: string; allDay: boolean } | null {
  const m = v.value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (!h || v.params.VALUE === 'DATE') return { date: `${y}-${mo}-${d}`, allDay: true };
  let dt: Date;
  if (z) dt = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +(s ?? 0)));
  else if (v.params.TZID) dt = zonedToDate(+y, +mo, +d, +h, +mi, +(s ?? 0), v.params.TZID);
  else dt = new Date(+y, +mo - 1, +d, +h, +mi, +(s ?? 0));
  return { date: `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`, time: `${pad(dt.getHours())}:${pad(dt.getMinutes())}`, allDay: false };
}

export function classify(title: string, description = ''): EventType {
  const t = `${title} ${description.slice(0, 200)}`;
  const due = /\b(due|deadline|submission|submit|dropbox)\b/i.test(t);
  if (/\b(exam|midterm|final exam|quiz|test)\b/i.test(title) && !/\b(available|availability|opens?|starts?)\b/i.test(title)) return 'exam';
  if (due || /\b(assignment|homework|hw|paper|essay|project|lab report|problem set|discussion post)\b/i.test(title)) {
    if (/\b(available|availability|opens?|starts?|begins)\b/i.test(title) && !due) return 'event';
    return 'assignment';
  }
  return 'event';
}

function guessCourse(ev: RawEvent, fallback: string): string {
  const loc = ev.LOCATION ? unescape(ev.LOCATION.value) : '';
  if (loc && loc.length <= 60) return loc;
  const hay = `${ev.SUMMARY?.value ?? ''} ${ev.DESCRIPTION?.value ?? ''} ${ev.CATEGORIES?.value ?? ''}`;
  const code = hay.match(/\b([A-Z]{2,5})[\s-]?(\d{4,5})\b/);
  if (code) return `${code[1]} ${code[2]}`;
  if (ev.CATEGORIES) return unescape(ev.CATEGORIES.value).split(',')[0];
  return fallback;
}

function cleanTitle(t: string) {
  return t.replace(/\s*[-–]\s*(due|deadline)\s*$/i, '').trim() || t;
}

export interface ParseResult { events: ExternalEvent[]; calendarName?: string }

/** Parse an iCalendar file into upcoming events (30 days back → 1 year ahead). */
export function parseIcs(text: string, sourceId: string, sourceName: string): ParseResult {
  if (!/BEGIN:VCALENDAR/.test(text)) throw new Error('This doesn’t look like a calendar (.ics) file.');
  const nameMatch = text.match(/^X-WR-CALNAME:(.+)$/m);
  const from = addDays(todayISO(), -30);
  const to = addDays(todayISO(), 365);
  const out: ExternalEvent[] = [];
  for (const ev of parseBlocks(text)) {
    if (!ev.DTSTART || !ev.SUMMARY) continue;
    if (ev.STATUS?.value === 'CANCELLED') continue;
    // D2L often uses DTEND as the deadline for ranged items; prefer DTEND when the summary says "due"
    const start = parseDate(ev.DTSTART);
    if (!start) continue;
    const end = ev.DTEND ? parseDate(ev.DTEND) : null;
    if (start.date < from || start.date > to) continue;
    const rawTitle = unescape(ev.SUMMARY.value);
    const description = ev.DESCRIPTION ? unescape(ev.DESCRIPTION.value).slice(0, 1000) : '';
    const uid = ev.UID?.value ?? `${rawTitle}-${ev.DTSTART.value}`;
    const type = classify(rawTitle, description);
    let link: string | undefined = ev.URL?.value;
    if (!link) link = description.match(/https?:\/\/[^\s<>"]+/)?.[0];
    out.push({
      id: `${sourceId}:${uid}`,
      uid,
      sourceId,
      title: cleanTitle(rawTitle),
      date: start.date,
      time: start.allDay ? undefined : start.time,
      endDate: end && end.date !== start.date ? end.date : undefined,
      allDay: start.allDay,
      type,
      course: guessCourse(ev, sourceName),
      description,
      url: link && /^https:\/\//.test(link) ? link : undefined,
    });
    if (out.length >= 1500) break;
  }
  out.sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''));
  return { events: out, calendarName: nameMatch?.[1]?.trim() };
}

/* ---------- export ---------- */
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
const fold = (line: string) => line.match(/.{1,73}/g)?.join('\r\n ') ?? line;

export function buildIcs(items: { uid: string; title: string; date: string; time?: string; description?: string; url?: string }[]): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Calm Frogs//Student Planner//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Calm Frogs deadlines'];
  for (const it of items) {
    const d = it.date.replace(/-/g, '');
    lines.push('BEGIN:VEVENT', `UID:${it.uid}@calmfrogs`, `DTSTAMP:${stamp}`);
    if (it.time) {
      const [h, m] = it.time.split(':').map(Number);
      const start = new Date(+it.date.slice(0, 4), +it.date.slice(5, 7) - 1, +it.date.slice(8, 10), h, m);
      const endD = new Date(start.getTime() + 30 * 60000);
      const utc = (x: Date) => x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
      lines.push(`DTSTART:${utc(start)}`, `DTEND:${utc(endD)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${addDays(it.date, 1).replace(/-/g, '')}`);
    }
    lines.push(fold(`SUMMARY:${esc(it.title)}`));
    if (it.description) lines.push(fold(`DESCRIPTION:${esc(it.description)}`));
    if (it.url) lines.push(fold(`URL:${it.url}`));
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Reminder', 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/** Link that opens Google Calendar's "create event" page prefilled. */
export function googleCalendarLink(title: string, date: string, time?: string, details?: string): string {
  let dates: string;
  if (time) {
    const [h, m] = time.split(':').map(Number);
    const s = new Date(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), h, m);
    const e = new Date(s.getTime() + 30 * 60000);
    const utc = (x: Date) => x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    dates = `${utc(s)}/${utc(e)}`;
  } else {
    dates = `${date.replace(/-/g, '')}/${addDays(date, 1).replace(/-/g, '')}`;
  }
  const p = new URLSearchParams({ action: 'TEMPLATE', text: title, dates, details: details ?? 'Added from Calm Frogs' });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
