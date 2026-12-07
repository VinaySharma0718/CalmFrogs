const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function todayISO(): string {
  return toISODate(new Date());
}
export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
export function addDays(s: string, n: number): string {
  const d = parseISODate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}
/** whole days from a to b (b - a) */
export function diffDays(a: string, b: string): number {
  const ms = parseISODate(b).getTime() - parseISODate(a).getTime();
  return Math.round(ms / 86400000);
}
export function formatDate(s: string, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }): string {
  return parseISODate(s).toLocaleDateString(undefined, opts);
}
export function weekdayShort(s: string): string {
  return parseISODate(s).toLocaleDateString(undefined, { weekday: 'short' });
}
export function startOfWeek(s: string): string {
  const d = parseISODate(s);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  return toISODate(d);
}
export function dueLabel(due: string): { text: string; tone: 'overdue' | 'soon' | 'later' | 'today' } {
  const n = diffDays(todayISO(), due);
  if (n < 0) return { text: `${Math.abs(n)} day${n === -1 ? '' : 's'} overdue`, tone: 'overdue' };
  if (n === 0) return { text: 'Due today', tone: 'today' };
  if (n === 1) return { text: 'Due tomorrow', tone: 'soon' };
  if (n <= 3) return { text: `Due in ${n} days`, tone: 'soon' };
  return { text: `Due ${formatDate(due)}`, tone: 'later' };
}
export function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Still up';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}
export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
