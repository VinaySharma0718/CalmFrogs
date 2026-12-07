import { useMemo, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, ReferenceLine } from 'recharts';
import { HeartPulse, CalendarRange, Lightbulb, History, Trash2, Table2, LineChart as LineIcon, Info } from 'lucide-react';
import { PageHeader, Card, CardHeader, Segmented, EmptyState, IconButton, ConfirmDialog, Badge, cn } from '../components/ui';
import { StressCheckin } from '../components/StressCheckin';
import { useStore } from '../lib/store';
import { useToast } from '../components/Toast';
import { MOODS, STRESS_SCALE } from '../data/options';
import { MoodFace } from '../components/Illustrations';
import { todayISO, addDays, formatDate, parseISODate, startOfWeek, weekdayShort } from '../lib/date';
import type { MoodCheckin } from '../lib/types';

type Range = 7 | 30 | 120;

function localDate(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Average stress per day (multiple check-ins averaged). */
function dailyAverages(checkins: MoodCheckin[]) {
  const m = new Map<string, { sum: number; n: number; tags: Set<string> }>();
  checkins.forEach((c) => {
    const cur = m.get(c.date) ?? { sum: 0, n: 0, tags: new Set<string>() };
    cur.sum += c.stress; cur.n += 1; c.tags.forEach((t) => cur.tags.add(t));
    m.set(c.date, cur);
  });
  return m;
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number; name: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-frog-100 bg-white px-3 py-2 text-xs shadow-lift dark:border-frog-700 dark:bg-[#2a1840]">
      <p className="font-bold text-frog-900 dark:text-white">{label}</p>
      {payload.map((p) => p.value != null && (
        <p key={p.name} className="text-slate-600 dark:text-frog-200">{p.name}: <b>{typeof p.value === 'number' ? p.value.toFixed(1) : p.value}</b></p>
      ))}
    </div>
  );
}

export default function Mood() {
  const { state, deleteCheckin } = useStore();
  const toast = useToast();
  const [range, setRange] = useState<Range>(30);
  const [asTable, setAsTable] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const t = todayISO();
  const daily = useMemo(() => dailyAverages(state.checkins), [state.checkins]);

  const series = useMemo(() => {
    const out: { date: string; label: string; stress: number | null; avg: number | null }[] = [];
    for (let i = range - 1; i >= 0; i--) {
      const d = addDays(t, -i);
      const v = daily.get(d);
      // trailing 7-day average of days with data
      let s = 0, n = 0;
      for (let k = 0; k < 7; k++) { const dv = daily.get(addDays(d, -k)); if (dv) { s += dv.sum / dv.n; n++; } }
      out.push({ date: d, label: formatDate(d), stress: v ? +(v.sum / v.n).toFixed(2) : null, avg: n ? +(s / n).toFixed(2) : null });
    }
    return out;
  }, [daily, range, t]);

  const summary = useMemo(() => {
    const inRange = state.checkins.filter((c) => c.date > addDays(t, -range));
    const prev = state.checkins.filter((c) => c.date <= addDays(t, -range) && c.date > addDays(t, -2 * range));
    const avg = (l: MoodCheckin[]) => (l.length ? l.reduce((n, c) => n + c.stress, 0) / l.length : null);
    const byWeekday = Array.from({ length: 7 }, (_, i) => ({ day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i], sum: 0, n: 0 }));
    inRange.forEach((c) => { const w = (parseISODate(c.date).getDay() + 6) % 7; byWeekday[w].sum += c.stress; byWeekday[w].n++; });
    const wk = byWeekday.filter((w) => w.n).map((w) => ({ day: w.day, avg: w.sum / w.n }));
    const moods = MOODS.map((m) => ({ ...m, count: inRange.filter((c) => c.mood === m.id).length }));
    return {
      count: inRange.length,
      avg: avg(inRange),
      prevAvg: avg(prev),
      highest: wk.length ? wk.reduce((a, b) => (b.avg > a.avg ? b : a)) : null,
      lowest: wk.length ? wk.reduce((a, b) => (b.avg < a.avg ? b : a)) : null,
      weekday: byWeekday.map((w) => ({ day: w.day, avg: w.n ? +(w.sum / w.n).toFixed(2) : 0, n: w.n })),
      moods,
    };
  }, [state.checkins, range, t]);

  const patterns = useMemo(() => {
    const days = Array.from(daily.entries()).map(([date, v]) => ({ date, stress: v.sum / v.n, tags: v.tags }));
    if (days.length < 5) return [];
    const overall = days.reduce((n, d) => n + d.stress, 0) / days.length;
    const out: { text: string; diff: number }[] = [];
    const tagSet = new Set<string>();
    days.forEach((d) => d.tags.forEach((x) => tagSet.add(x)));
    tagSet.forEach((tag) => {
      const withTag = days.filter((d) => d.tags.has(tag));
      if (withTag.length < 2) return;
      const a = withTag.reduce((n, d) => n + d.stress, 0) / withTag.length;
      const diff = a - overall;
      if (Math.abs(diff) >= 0.4) out.push({ text: `On days tagged “${tag}”, your stress averaged ${a.toFixed(1)} — ${diff > 0 ? 'higher' : 'lower'} than your usual ${overall.toFixed(1)}.`, diff });
    });
    // deadlines
    const dueCount = (d: string) => state.tasks.filter((x) => x.dueDate === d || x.dueDate === addDays(d, 1)).length;
    const busy = days.filter((d) => dueCount(d.date) >= 2);
    if (busy.length >= 2) {
      const a = busy.reduce((n, d) => n + d.stress, 0) / busy.length;
      if (a - overall >= 0.3) out.push({ text: `When 2+ assignments are due within a day, your stress averaged ${a.toFixed(1)}. Spreading steps out earlier may help.`, diff: a - overall });
    }
    // focus sessions
    const focusDays = new Set(state.sessions.filter((s) => s.kind === 'focus' && s.completed).map((s) => localDate(s.startedAt)));
    const withFocus = days.filter((d) => focusDays.has(d.date));
    if (withFocus.length >= 3 && withFocus.length < days.length) {
      const a = withFocus.reduce((n, d) => n + d.stress, 0) / withFocus.length;
      if (Math.abs(a - overall) >= 0.3) out.push({ text: `On days you completed a focus session, stress averaged ${a.toFixed(1)} (vs. ${overall.toFixed(1)} overall).`, diff: a - overall });
    }
    return out.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)).slice(0, 5);
  }, [daily, state.tasks, state.sessions]);

  // heatmap: ~18 weeks, columns = weeks, rows = weekdays
  const heat = useMemo(() => {
    const weeks = 18;
    const start = addDays(startOfWeek(t), -(weeks - 1) * 7);
    return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => {
      const date = addDays(start, w * 7 + d);
      const v = daily.get(date);
      return { date, future: date > t, stress: v ? v.sum / v.n : null };
    }));
  }, [daily, t]);

  const trend = summary.avg != null && summary.prevAvg != null ? summary.avg - summary.prevAvg : null;
  const hasData = state.checkins.length > 0;
  const tickColor = '#94a3b8';

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Track" title="Mood & stress tracker" subtitle="Five-second check-ins that add up to patterns you can actually use." />

      <div className="grid gap-6 xl:grid-cols-[1fr_1.1fr]">
        <Card className="p-5 sm:p-6">
          <CardHeader title="Daily check-in" icon={<HeartPulse className="h-4 w-4" />} subtitle="Check in as often as you like." />
          <StressCheckin />
        </Card>

        <Card className="p-5 sm:p-6">
          <CardHeader title="Summary" icon={<CalendarRange className="h-4 w-4" />}
            action={<Segmented label="Time range" value={String(range) as '7' | '30' | '120'} onChange={(v) => setRange(Number(v) as Range)} options={[{ value: '7', label: 'Week' }, { value: '30', label: 'Month' }, { value: '120', label: 'Semester' }]} />} />
          {!hasData ? (
            <EmptyState title="No check-ins yet" body="Your weekly and monthly summaries will appear after your first check-in." />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-frog-50 p-3 dark:bg-frog-900/40">
                  <p className="font-display text-2xl font-extrabold text-frog-800 dark:text-white">{summary.avg != null ? summary.avg.toFixed(1) : '—'}</p>
                  <p className="text-xs font-semibold text-slate-500">Avg stress /5</p>
                </div>
                <div className="rounded-xl bg-frog-50 p-3 dark:bg-frog-900/40">
                  <p className="font-display text-2xl font-extrabold text-frog-800 dark:text-white">{trend == null ? '—' : `${trend > 0 ? '+' : ''}${trend.toFixed(1)}`}</p>
                  <p className="text-xs font-semibold text-slate-500">vs. previous {range === 7 ? 'week' : range === 30 ? 'month' : 'period'}</p>
                </div>
                <div className="rounded-xl bg-frog-50 p-3 dark:bg-frog-900/40">
                  <p className="font-display text-2xl font-extrabold text-frog-800 dark:text-white">{summary.count}</p>
                  <p className="text-xs font-semibold text-slate-500">Check-ins</p>
                </div>
                <div className="rounded-xl bg-frog-50 p-3 dark:bg-frog-900/40">
                  <p className="font-display text-2xl font-extrabold text-frog-800 dark:text-white">{summary.lowest?.day ?? '—'}</p>
                  <p className="text-xs font-semibold text-slate-500">Calmest day</p>
                </div>
              </div>
              <div className="mt-5">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Average stress by weekday</p>
                <div className="h-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.weekday} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke="currentColor" className="text-frog-100 dark:text-frog-800" strokeOpacity={0.6} />
                      <XAxis dataKey="day" tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
                      <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(146,96,199,0.08)' }} />
                      <Bar dataKey="avg" name="Avg stress" fill="#9260C7" radius={[4, 4, 0, 0]} maxBarSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="mt-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Moods logged</p>
                <div className="flex flex-wrap gap-2">
                  {summary.moods.map((m) => (
                    <span key={m.id} className="flex items-center gap-1.5 rounded-full bg-frog-50 px-3 py-1 text-sm dark:bg-frog-900/40">
                      <MoodFace mood={m.id} size={20} /><span className="text-slate-600 dark:text-frog-200">{m.label}</span><b className="text-frog-800 dark:text-white">{m.count}</b>
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <CardHeader title="Stress over time" icon={<LineIcon className="h-4 w-4" />} subtitle="Daily stress (dots) and 7-day average (line)"
          action={hasData && <button onClick={() => setAsTable(!asTable)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-frog-600 hover:bg-frog-50 focus-ring dark:text-frog-300"><Table2 className="h-4 w-4" />{asTable ? 'Chart' : 'Table'}</button>} />
        {!hasData ? (
          <EmptyState title="Your trend line starts with one check-in" body="Check in a few days in a row to see how your stress moves." />
        ) : asTable ? (
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white text-left text-xs uppercase text-slate-500 dark:bg-[#231436]"><tr><th className="py-2">Date</th><th>Stress</th><th>7-day avg</th></tr></thead>
              <tbody>
                {[...series].reverse().filter((r) => r.stress != null).map((r) => (
                  <tr key={r.date} className="border-t border-frog-100 dark:border-frog-800"><td className="py-1.5">{formatDate(r.date, { weekday: 'short', month: 'short', day: 'numeric' })}</td><td>{r.stress?.toFixed(1)}</td><td>{r.avg?.toFixed(1)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="h-64" role="img" aria-label={`Line chart of daily stress over the last ${range} days`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="currentColor" className="text-frog-100 dark:text-frog-800" strokeOpacity={0.6} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
                <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
                <ReferenceLine y={3} stroke="#B48DDD" strokeDasharray="4 4" strokeOpacity={0.5} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#B48DDD', strokeWidth: 1 }} />
                <Line type="monotone" dataKey="stress" name="Stress" stroke="transparent" dot={{ r: 4, fill: '#B48DDD', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6, fill: '#7136A8' }} connectNulls={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="avg" name="7-day avg" stroke="#7136A8" strokeWidth={2} dot={false} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <Card className="p-5 sm:p-6">
          <CardHeader title="Semester stress heatmap" icon={<CalendarRange className="h-4 w-4" />} subtitle="Each square is a day. Stronger color = more stressed." />
          <div className="overflow-x-auto pb-2">
            <div className="flex gap-1">
              <div className="mr-1 flex flex-col gap-1 pt-5 text-[10px] text-slate-400">
                {['M', '', 'W', '', 'F', '', 'S'].map((d, i) => <span key={i} className="flex h-4 items-center">{d}</span>)}
              </div>
              {heat.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-1">
                  <span className="h-4 text-[10px] text-slate-400">{parseISODate(week[0].date).getDate() <= 7 ? parseISODate(week[0].date).toLocaleDateString(undefined, { month: 'short' }) : ''}</span>
                  {week.map((c) => (
                    <div key={c.date} title={c.future ? '' : `${formatDate(c.date, { weekday: 'short', month: 'short', day: 'numeric' })}: ${c.stress != null ? `stress ${c.stress.toFixed(1)}` : 'no check-in'}`}
                      aria-label={c.future ? undefined : `${formatDate(c.date)}: ${c.stress != null ? `stress ${c.stress.toFixed(1)}` : 'no check-in'}`}
                      className={cn('h-4 w-4 rounded-[4px]', c.future ? 'bg-transparent' : c.stress == null ? 'bg-slate-100 dark:bg-frog-900/60' : `heat-${Math.min(5, Math.max(1, Math.round(c.stress)))}`, c.date === t && 'ring-2 ring-lily-500')} />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
            <span>Calmer</span>
            {STRESS_SCALE.map((sc) => <span key={sc.value} className={`heat-${sc.value} h-3 w-3 rounded-[3px]`} title={`${sc.value}: ${sc.label}`} />)}
            <span>More stressed</span>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <CardHeader title="Possible patterns" icon={<Lightbulb className="h-4 w-4" />} />
          {patterns.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-frog-300">After about a week of check-ins (with a few tags like “Exam” or “Exercised”), we’ll point out possible patterns here.</p>
          ) : (
            <ul className="space-y-2">
              {patterns.map((p, i) => (
                <li key={i} className="flex gap-2 rounded-xl bg-frog-50 p-3 text-sm text-frog-900 dark:bg-frog-900/40 dark:text-frog-100">
                  <Badge tone={p.diff > 0 ? 'purple' : 'green'} className="h-fit shrink-0">{p.diff > 0 ? '↑' : '↓'}</Badge>{p.text}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 flex items-start gap-1.5 text-xs text-slate-500 dark:text-frog-300"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />These are simple observations from your own entries — not medical conclusions. Correlation isn’t cause.</p>
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <CardHeader title="Check-in history" icon={<History className="h-4 w-4" />} />
        {!hasData ? <p className="text-sm text-slate-500">No check-ins yet.</p> : (
          <ul className="max-h-80 divide-y divide-frog-100 overflow-y-auto dark:divide-frog-800">
            {[...state.checkins].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time)).slice(0, 60).map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-2.5">
                <MoodFace mood={c.mood} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-frog-900 dark:text-white">{weekdayShort(c.date)}, {formatDate(c.date)} · Stress {c.stress}/5</p>
                  {(c.tags.length > 0 || c.note) && <p className="truncate text-xs text-slate-500 dark:text-frog-300">{[c.tags.join(', '), c.note].filter(Boolean).join(' — ')}</p>}
                </div>
                <IconButton label="Delete check-in" onClick={() => setConfirm(c.id)}><Trash2 className="h-4 w-4" /></IconButton>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ConfirmDialog open={!!confirm} title="Delete check-in?" body="This check-in will be removed from your history and charts."
        onCancel={() => setConfirm(null)} onConfirm={() => { if (confirm) deleteCheckin(confirm); setConfirm(null); toast('Check-in deleted.', 'info'); }} />
    </div>
  );
}
