import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, RefreshCw, Trash2, Upload, Download, ExternalLink, ShieldCheck, AlertTriangle, Check, Plus, GraduationCap, ChevronDown, Link2 } from 'lucide-react';
import { Button, Card, ConfirmDialog, Field, Input, PageHeader, Select, Toggle, cn } from '../components/ui';
import { useToast } from '../components/Toast';
import { useStore } from '../lib/store';
import { CALENDAR_KINDS, EVENT_TYPE_LABEL, downloadText, fmt12, isValidFeedUrl, useCalendarSync } from '../lib/calendar';
import { buildIcs } from '../lib/ics';
import { addDays, formatDate, todayISO } from '../lib/date';
import type { CalendarKind, CalendarSource } from '../lib/types';

const GUIDES: { kind: CalendarKind; title: string; steps: React.ReactNode[]; link?: { href: string; label: string }; note?: string }[] = [
  {
    kind: 'd2l',
    title: 'D2L / TCU Online',
    link: { href: 'https://d2l.tcu.edu', label: 'Open TCU Online' },
    steps: [
      <>Sign in to <strong>TCU Online</strong> (D2L Brightspace) with your TCU account.</>,
      <>Open the <strong>Calendar</strong> tool (from your homepage or a course’s navigation bar).</>,
      <>Choose <strong>Subscribe</strong> (often a link under the calendar). Pick <em>all courses</em> if asked, then copy the feed address it shows — it ends in <code>.ics</code> or starts with <code>webcal://</code>.</>,
      <>Paste it below with type <strong>D2L</strong>. Assignment due dates, quizzes and exams show up on your dashboard, task calendar and bell.</>,
    ],
    note: 'Menu names can differ slightly between D2L versions. If you can’t find Subscribe, your school may have turned feeds off — ask the TCU IT Help Desk, or upload an exported .ics file instead.',
  },
  {
    kind: 'google',
    title: 'Google Calendar',
    link: { href: 'https://calendar.google.com/calendar/r/settings', label: 'Open Google Calendar settings' },
    steps: [
      <>On a computer, open Google Calendar → <strong>Settings</strong> (gear) → <strong>Settings</strong>.</>,
      <>Under <strong>Settings for my calendars</strong>, choose the calendar.</>,
      <>Scroll to <strong>Integrate calendar</strong> and copy <strong>Secret address in iCal format</strong>.</>,
      <>Paste it below with type <strong>Google</strong>.</>,
    ],
    note: 'Want it the other way round? Use “Download deadlines (.ics)” below and import it in Google Calendar (Settings → Import & export), or tap “Add to Google Calendar” on any task. You can also add your D2L feed to Google: Other calendars → + → From URL.',
  },
  {
    kind: 'outlook',
    title: 'Outlook / Microsoft 365',
    steps: [
      <>In Outlook on the web, open <strong>Settings → Calendar → Shared calendars</strong>.</>,
      <>Under <strong>Publish a calendar</strong>, pick a calendar and “Can view all details”, then <strong>Publish</strong>.</>,
      <>Copy the <strong>ICS</strong> link and paste it below.</>,
    ],
    note: 'Some school Microsoft accounts don’t allow publishing. If the option is missing, use a file export instead.',
  },
  {
    kind: 'apple',
    title: 'Apple / iCloud Calendar',
    steps: [
      <>In Calendar on iCloud.com or a Mac, open the calendar’s <strong>share</strong> options.</>,
      <>Turn on <strong>Public Calendar</strong> and copy the <code>webcal://</code> link.</>,
      <>Paste it below with type <strong>Apple</strong>.</>,
    ],
  },
];

export default function Connect() {
  const { state, addCalendar, updateCalendar, removeCalendar, eventToTask } = useStore();
  const { sync, importText } = useCalendarSync();
  const toast = useToast();
  const [kind, setKind] = useState<CalendarKind>('d2l');
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [autoTasks, setAutoTasks] = useState(true);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [guide, setGuide] = useState<CalendarKind | null>('d2l');
  const [removing, setRemoving] = useState<CalendarSource | null>(null);
  const [removeTasks, setRemoveTasks] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const t = todayISO();

  const connect = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = url.trim();
    if (!isValidFeedUrl(clean)) {
      setErr('Paste the full calendar feed link (starts with https:// or webcal://).');
      return;
    }
    if (state.calendars.some((c) => c.url === clean)) {
      setErr('That calendar is already connected.');
      return;
    }
    setErr('');
    const cal = addCalendar({ name: name.trim() || CALENDAR_KINDS[kind].label, kind, url: clean, color: CALENDAR_KINDS[kind].color, autoTasks });
    setBusy(cal.id);
    try {
      const r = await sync(cal);
      toast(`Connected! Found ${r.count} item${r.count === 1 ? '' : 's'}${r.added ? ` · ${r.added} added to tasks` : ''}`);
      setUrl('');
      setName('');
    } catch (x) {
      toast(x instanceof Error ? x.message : 'Sync failed', 'error');
    } finally {
      setBusy(null);
    }
  };

  const syncNow = async (c: CalendarSource) => {
    setBusy(c.id);
    try {
      const r = await sync(c);
      const bits = [`${r.count} items`];
      if (r.added) bits.push(`${r.added} new tasks`);
      if (r.updated) bits.push(`${r.updated} dates changed`);
      toast(`${c.name} synced · ${bits.join(' · ')}`);
    } catch (x) {
      toast(x instanceof Error ? x.message : 'Sync failed', 'error');
    } finally {
      setBusy(null);
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast('That file is over 5 MB — export a shorter date range.', 'error');
      return;
    }
    try {
      const text = await file.text();
      const cal = addCalendar({ name: file.name.replace(/\.ics$/i, '') || 'Imported calendar', kind: /d2l|brightspace|tcu/i.test(file.name) ? 'd2l' : 'other', color: '#5E8C57', autoTasks });
      try {
        const r = importText(cal, text);
        toast(`Imported ${r.count} item${r.count === 1 ? '' : 's'}${r.added ? ` · ${r.added} added to tasks` : ''}`);
      } catch (x) {
        removeCalendar(cal.id, false);
        throw x;
      }
    } catch (x) {
      toast(x instanceof Error ? x.message : 'Couldn’t read that file', 'error');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const exportIcs = () => {
    const items = state.tasks
      .filter((x) => !x.completed && x.dueDate >= addDays(t, -1))
      .map((x) => ({ uid: x.id, title: x.course ? `${x.title} (${x.course})` : x.title, date: x.dueDate, time: x.dueTime, description: x.description, url: x.link }));
    if (!items.length) {
      toast('No upcoming tasks to export yet.', 'info');
      return;
    }
    downloadText('calm-frogs-deadlines.ics', buildIcs(items));
    toast(`Downloaded ${items.length} deadline${items.length === 1 ? '' : 's'} — import it into any calendar`);
  };

  const upcoming = useMemo(
    () => state.events.filter((e) => e.date >= t && e.date <= addDays(t, 21)).slice(0, 40),
    [state.events, t],
  );
  const linked = new Set(state.tasks.map((x) => x.externalId).filter(Boolean));
  const sourceName = (id: string) => state.calendars.find((c) => c.id === id)?.name ?? '';

  return (
    <div>
      <PageHeader
        eyebrow="Connections"
        title="D2L & Calendar Sync"
        subtitle="Bring assignments, quizzes and exams from TCU Online (D2L), Google, Outlook or Apple into Calm Frogs — so nothing sneaks up on you."
      />

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="space-y-6 xl:col-span-3">
          {/* Connect form */}
          <Card className="p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-frog-900 dark:text-white"><Link2 className="h-5 w-5 text-frog-500" /> Connect a calendar feed</h2>
            <form onSubmit={connect} className="mt-4 space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Type" htmlFor="cal-kind">
                  <Select id="cal-kind" value={kind} onChange={(e) => { setKind(e.target.value as CalendarKind); setGuide(e.target.value as CalendarKind); }}>
                    {(Object.keys(CALENDAR_KINDS) as CalendarKind[]).map((k) => <option key={k} value={k}>{CALENDAR_KINDS[k].label}</option>)}
                  </Select>
                </Field>
                <Field label="Name (optional)" htmlFor="cal-name">
                  <Input id="cal-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={kind === 'd2l' ? 'e.g. TCU Online' : CALENDAR_KINDS[kind].label} maxLength={40} />
                </Field>
              </div>
              <Field label="Calendar feed link" htmlFor="cal-url" error={err || undefined} hint="Starts with https:// or webcal:// — usually ends in .ics">
                <Input id="cal-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="webcal://… or https://…/calendar.ics" inputMode="url" autoComplete="off" spellCheck={false} aria-invalid={!!err} />
              </Field>
              <div className="rounded-2xl bg-frog-50 px-4 dark:bg-white/5">
                <Toggle checked={autoTasks} onChange={setAutoTasks} label="Turn deadlines into tasks automatically" description="Assignments and exams become tasks you can break into steps. Due dates update when your professor changes them. Deleted ones stay deleted." />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" loading={!!busy && !state.calendars.find((c) => c.id === busy)?.lastSynced} icon={<CalendarCheck className="h-4 w-4" />}>Connect & sync</Button>
                <Button variant="secondary" onClick={() => fileRef.current?.click()} icon={<Upload className="h-4 w-4" />}>Upload .ics file</Button>
                <input ref={fileRef} type="file" accept=".ics,text/calendar" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} aria-label="Upload calendar file" tabIndex={-1} />
              </div>
            </form>
            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-lily-100 p-3 text-xs leading-relaxed text-lily-700 dark:bg-lily-500/15 dark:text-lily-200">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              Feed links contain a private key — treat them like a password. Calm Frogs stores the link only in this browser. When syncing, the link is passed through this site’s small sync service (calendar servers block direct browser requests); it isn’t logged or saved there. Calm Frogs only reads your calendar — it never changes anything in D2L or Google.
            </p>
          </Card>

          {/* Connected */}
          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-frog-900 dark:text-white">Connected calendars</h2>
            {state.calendars.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500 dark:text-frog-300">Nothing connected yet. Follow a guide on the right, paste your link above, and your deadlines will appear here.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {state.calendars.map((c) => (
                  <li key={c.id} className="rounded-2xl border border-frog-100 p-4 dark:border-frog-800/60">
                    <div className="flex flex-wrap items-start gap-3">
                      <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: c.color }} aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-frog-900 dark:text-white">
                          {c.name} {c.sample && <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">Sample data</span>}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-frog-300">
                          {CALENDAR_KINDS[c.kind].label} · {c.eventCount} item{c.eventCount === 1 ? '' : 's'} · {c.url ? (c.lastSynced ? `synced ${new Date(c.lastSynced).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : 'not synced yet') : c.sample ? 'sample feed for the demo' : 'imported from file'}
                        </p>
                        {c.error && <p className="mt-1 flex items-start gap-1 text-xs font-medium text-rose-600 dark:text-rose-300"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {c.error}</p>}
                      </div>
                      <div className="flex gap-1.5">
                        {c.url && !c.sample && (
                          <Button size="sm" variant="secondary" loading={busy === c.id} onClick={() => syncNow(c)} icon={<RefreshCw className="h-3.5 w-3.5" />}>Sync now</Button>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => { setRemoving(c); setRemoveTasks(false); }} icon={<Trash2 className="h-3.5 w-3.5" />} aria-label={`Disconnect ${c.name}`}>Remove</Button>
                      </div>
                    </div>
                    {!c.sample && (
                      <label className="mt-3 flex items-center gap-2 text-sm text-frog-800 dark:text-frog-100">
                        <input type="checkbox" checked={c.autoTasks} onChange={(e) => updateCalendar(c.id, { autoTasks: e.target.checked })} className="h-4 w-4 rounded accent-frog-600" />
                        Auto-add deadlines as tasks
                      </label>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-slate-500 dark:text-frog-300">Linked calendars refresh automatically about every hour while Calm Frogs is open.</p>
          </Card>

          {/* Upcoming synced */}
          {upcoming.length > 0 && (
            <Card className="p-5 sm:p-6">
              <h2 className="font-display text-xl font-semibold text-frog-900 dark:text-white">Next 3 weeks from your calendars</h2>
              <ul className="mt-3 divide-y divide-frog-100 dark:divide-white/5">
                {upcoming.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 py-2.5">
                    <span className={cn('w-20 shrink-0 rounded-lg px-2 py-1 text-center text-[11px] font-bold', e.type === 'exam' ? 'bg-frog-600 text-white' : e.type === 'assignment' ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300')}>
                      {EVENT_TYPE_LABEL[e.type]}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-frog-900 dark:text-white">{e.title}</p>
                      <p className="truncate text-xs text-slate-500 dark:text-frog-300">
                        {formatDate(e.date, { weekday: 'short', month: 'short', day: 'numeric' })}{e.time ? `, ${fmt12(e.time)}` : ''}{e.course && e.course !== sourceName(e.sourceId) ? ` • ${e.course}` : ''} • {sourceName(e.sourceId)}
                      </p>
                    </div>
                    {e.url && <a href={e.url} target="_blank" rel="noreferrer noopener" className="hidden rounded-lg p-1.5 text-frog-500 hover:bg-frog-50 focus-ring sm:block" aria-label={`Open ${e.title} in ${sourceName(e.sourceId)}`}><ExternalLink className="h-4 w-4" /></a>}
                    {linked.has(e.id) ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-lily-700 dark:text-lily-200"><Check className="h-3.5 w-3.5" /> In tasks</span>
                    ) : (
                      <Button size="sm" variant="soft" onClick={() => { eventToTask(e.id); toast('Added to your tasks'); }} icon={<Plus className="h-3.5 w-3.5" />}>Task</Button>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        {/* Guides + export */}
        <div className="space-y-6 xl:col-span-2">
          <Card className="overflow-hidden">
            <div className="bg-gradient-to-br from-plum-700 to-frog-700 p-5 text-white">
              <GraduationCap className="h-7 w-7" aria-hidden />
              <h2 className="mt-2 font-display text-xl font-semibold">Where do I find my link?</h2>
              <p className="mt-1 text-sm text-white/80">Pick your calendar — each takes about a minute.</p>
            </div>
            <div className="divide-y divide-frog-100 dark:divide-white/5">
              {GUIDES.map((g) => {
                const open = guide === g.kind;
                return (
                  <div key={g.kind}>
                    <button type="button" onClick={() => setGuide(open ? null : g.kind)} aria-expanded={open} className="flex w-full items-center gap-3 px-5 py-3.5 text-left font-semibold text-frog-900 hover:bg-frog-50 focus-ring dark:text-white dark:hover:bg-white/5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: CALENDAR_KINDS[g.kind].color }} aria-hidden />
                      {g.title}
                      <ChevronDown className={cn('ml-auto h-4 w-4 transition', open && 'rotate-180')} aria-hidden />
                    </button>
                    {open && (
                      <div className="px-5 pb-5">
                        <ol className="space-y-2.5 text-sm text-slate-700 dark:text-frog-100">
                          {g.steps.map((s, i) => (
                            <li key={i} className="flex gap-3">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-frog-100 text-xs font-bold text-frog-700 dark:bg-frog-600/30 dark:text-frog-100">{i + 1}</span>
                              <span className="pt-0.5">{s}</span>
                            </li>
                          ))}
                        </ol>
                        {g.note && <p className="mt-3 rounded-xl bg-frog-50 p-3 text-xs text-slate-600 dark:bg-white/5 dark:text-frog-200">{g.note}</p>}
                        {g.link && (
                          <a href={g.link.href} target="_blank" rel="noreferrer noopener" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-frog-600 hover:underline focus-ring dark:text-frog-200">
                            {g.link.label} <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-frog-900 dark:text-white">Send deadlines to your calendar</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-frog-200">Download your Calm Frogs tasks as a calendar file with a reminder the day before each one, then import it into Google, Apple or Outlook.</p>
            <Button className="mt-4" variant="secondary" onClick={exportIcs} icon={<Download className="h-4 w-4" />}>Download deadlines (.ics)</Button>
            <p className="mt-3 text-xs text-slate-500 dark:text-frog-300">Tip: each task also has an “Add to Google Calendar” button in <Link to="/app/tasks" className="font-semibold text-frog-600 hover:underline dark:text-frog-200">Tasks</Link>.</p>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={!!removing}
        title={`Disconnect ${removing?.name ?? ''}?`}
        confirmLabel="Disconnect"
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) {
            removeCalendar(removing.id, removeTasks);
            toast(`${removing.name} disconnected`, 'info');
          }
          setRemoving(null);
        }}
        body={
          <div className="space-y-3">
            <p>Its events will disappear from Calm Frogs. Nothing changes in the original calendar.</p>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={removeTasks} onChange={(e) => setRemoveTasks(e.target.checked)} className="h-4 w-4 rounded accent-frog-600" />
              Also delete tasks that were created from it
            </label>
          </div>
        }
      />
    </div>
  );
}
