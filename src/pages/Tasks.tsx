import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Plus, Download, ExternalLink, CalendarCheck, List, CalendarDays, Columns3, Pencil, Trash2, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Timer, Wand2, X, Search, CalendarRange, CheckCircle2, ListChecks } from 'lucide-react';
import { PageHeader, Button, Card, Segmented, Select, Input, Textarea, Field, Modal, ConfirmDialog, EmptyState, ProgressBar, Checkbox, IconButton, Badge, cn } from '../components/ui';
import { DueBadge, PriorityBadge, taskProgress, formatTime } from '../components/TaskBits';
import { useStore } from '../lib/store';
import { useToast } from '../components/Toast';
import { useFocus } from '../lib/focus';
import type { ExternalEvent, Priority, Subtask, Task } from '../lib/types';
import { Link } from 'react-router-dom';
import { buildIcs, googleCalendarLink } from '../lib/ics';
import { downloadText, fmt12 } from '../lib/calendar';
import { todayISO, addDays, diffDays, formatDate, parseISODate, toISODate, uid, weekdayShort } from '../lib/date';
import { BREAKDOWN_TEMPLATES } from '../data/templates';
import { spreadSubtasks } from '../lib/plan';

type View = 'list' | 'calendar' | 'plan';
type Filter = 'active' | 'completed' | 'all';
type Sort = 'due' | 'priority' | 'progress';
const PRI: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

/** Spread unfinished steps evenly between today and the due date. */
/* ---------------- Task form ---------------- */
interface FormState { title: string; course: string; description: string; dueDate: string; dueTime: string; priority: Priority; subtasks: Subtask[] }

function TaskForm({ initial, onClose }: { initial?: Task; onClose: () => void }) {
  const { addTask, updateTask, state } = useStore();
  const toast = useToast();
  const [f, setF] = useState<FormState>(() =>
    initial
      ? { title: initial.title, course: initial.course, description: initial.description, dueDate: initial.dueDate, dueTime: initial.dueTime ?? '', priority: initial.priority, subtasks: initial.subtasks }
      : { title: '', course: '', description: '', dueDate: addDays(todayISO(), 7), dueTime: '', priority: 'medium', subtasks: [] },
  );
  const [step, setStep] = useState('');
  const [errors, setErrors] = useState<{ title?: string; dueDate?: string }>({});
  const [autoPlan, setAutoPlan] = useState(!initial);
  const courses = useMemo(() => Array.from(new Set(state.tasks.map((t) => t.course).filter(Boolean))), [state.tasks]);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((x) => ({ ...x, [k]: v }));

  const addStep = () => {
    const v = step.trim();
    if (!v) return;
    set('subtasks', [...f.subtasks, { id: uid(), title: v, done: false }]);
    setStep('');
  };
  const applyTemplate = (id: string) => {
    const tpl = BREAKDOWN_TEMPLATES.find((x) => x.id === id);
    if (!tpl) return;
    setF((x) => ({ ...x, title: x.title.trim() ? x.title : tpl.label, subtasks: [...x.subtasks, ...tpl.steps.map((s) => ({ id: uid(), title: s, done: false }))] }));
  };
  const move = (i: number, dir: -1 | 1) => {
    const a = [...f.subtasks];
    const j = i + dir;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    set('subtasks', a);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (!f.title.trim()) errs.title = 'Give your assignment a name.';
    if (!f.dueDate) errs.dueDate = 'Pick a due date.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    let subtasks = f.subtasks.filter((s) => s.title.trim());
    if (step.trim()) subtasks = [...subtasks, { id: uid(), title: step.trim(), done: false }];
    if (autoPlan && subtasks.some((s) => !s.plannedDate && !s.done)) subtasks = spreadSubtasks(subtasks, f.dueDate);
    const payload = { title: f.title.trim(), course: f.course.trim(), description: f.description.trim(), dueDate: f.dueDate, dueTime: f.dueTime || undefined, priority: f.priority, subtasks };
    if (initial) {
      updateTask(initial.id, payload);
      toast('Assignment updated.');
    } else {
      addTask(payload);
      toast(subtasks.length ? `Added with ${subtasks.length} small steps. You’ve got this.` : 'Assignment added.');
    }
    onClose();
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Assignment name *" htmlFor="t-title" error={errors.title}>
        <Input id="t-title" data-autofocus value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Research paper" maxLength={120} aria-invalid={!!errors.title} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Course" htmlFor="t-course">
          <Input id="t-course" list="course-list" value={f.course} onChange={(e) => set('course', e.target.value)} placeholder="e.g. ENGL 20803" maxLength={40} />
          <datalist id="course-list">{courses.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
        <Field label="Priority" htmlFor="t-pri">
          <Select id="t-pri" value={f.priority} onChange={(e) => set('priority', e.target.value as Priority)}>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </Select>
        </Field>
        <Field label="Due date *" htmlFor="t-due" error={errors.dueDate} hint={f.dueDate && f.dueDate < todayISO() ? 'This date has passed — that’s okay, it will show as overdue.' : undefined}>
          <Input id="t-due" type="date" value={f.dueDate} onChange={(e) => set('dueDate', e.target.value)} aria-invalid={!!errors.dueDate} />
        </Field>
        <Field label="Time (optional)" htmlFor="t-time">
          <Input id="t-time" type="time" value={f.dueTime} onChange={(e) => set('dueTime', e.target.value)} />
        </Field>
      </div>
      <Field label="Description" htmlFor="t-desc">
        <Textarea id="t-desc" rows={2} value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="Requirements, links, notes…" maxLength={1000} />
      </Field>

      <div className="rounded-2xl border border-frog-100 bg-frog-50/60 p-4 dark:border-frog-800 dark:bg-frog-900/30">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold text-frog-900 dark:text-white">Break it down <span className="font-normal text-slate-500">({f.subtasks.length} steps)</span></p>
          <Select aria-label="Add steps from a template" className="!w-auto !py-1.5 text-xs" value="" onChange={(e) => applyTemplate(e.target.value)}>
            <option value="">+ Use a template…</option>
            {BREAKDOWN_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </Select>
        </div>
        {f.subtasks.length > 0 && (
          <ol className="mt-3 space-y-1.5">
            {f.subtasks.map((s, i) => (
              <li key={s.id} className="flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-sm dark:bg-frog-900/50">
                <span className="w-5 text-center text-xs font-bold text-frog-400">{i + 1}</span>
                <input className="min-w-0 flex-1 bg-transparent py-1 focus:outline-none dark:text-white" value={s.title} aria-label={`Step ${i + 1}`}
                  onChange={(e) => set('subtasks', f.subtasks.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)))} />
                <IconButton label="Move step up" className="h-7 w-7" disabled={i === 0} onClick={() => move(i, -1)}><ChevronUp className="h-3.5 w-3.5" /></IconButton>
                <IconButton label="Move step down" className="h-7 w-7" disabled={i === f.subtasks.length - 1} onClick={() => move(i, 1)}><ChevronDown className="h-3.5 w-3.5" /></IconButton>
                <IconButton label="Remove step" className="h-7 w-7" onClick={() => set('subtasks', f.subtasks.filter((x) => x.id !== s.id))}><X className="h-3.5 w-3.5" /></IconButton>
              </li>
            ))}
          </ol>
        )}
        <div className="mt-3 flex gap-2">
          <Input value={step} onChange={(e) => setStep(e.target.value)} placeholder="Add a small step, press Enter" aria-label="New step"
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addStep(); } }} maxLength={120} />
          <Button variant="soft" onClick={addStep} disabled={!step.trim()}>Add</Button>
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm text-frog-800 dark:text-frog-100">
          <input type="checkbox" checked={autoPlan} onChange={(e) => setAutoPlan(e.target.checked)} className="h-4 w-4 accent-frog-600" />
          Spread unscheduled steps across the days before the deadline
        </label>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit">{initial ? 'Save changes' : 'Add assignment'}</Button>
      </div>
    </form>
  );
}

/* ---------------- Task detail ---------------- */
function TaskDetail({ task, onEdit, onDelete }: { task: Task; onEdit: () => void; onDelete: () => void }) {
  const { addSubtask, updateSubtask, deleteSubtask, updateTask, toggleTask } = useStore();
  const focus = useFocus();
  const nav = useNavigate();
  const toast = useToast();
  const [step, setStep] = useState('');
  const pct = taskProgress(task);
  const done = task.subtasks.filter((s) => s.done).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <PriorityBadge p={task.priority} />
        <DueBadge task={task} />
        {task.course && <Badge tone="gray">{task.course}</Badge>}
      </div>
      <p className="text-sm text-slate-600 dark:text-frog-200">
        Due {formatDate(task.dueDate, { weekday: 'long', month: 'long', day: 'numeric' })}{task.dueTime ? ` at ${formatTime(task.dueTime)}` : ''}
      </p>
      <div className="flex flex-wrap gap-2">
        <a href={googleCalendarLink(task.course ? `${task.title} (${task.course})` : task.title, task.dueDate, task.dueTime, task.description || undefined)} target="_blank" rel="noreferrer noopener"
          className="inline-flex items-center gap-1.5 rounded-xl bg-frog-50 px-3 py-1.5 text-xs font-semibold text-frog-700 hover:bg-frog-100 focus-ring dark:bg-white/5 dark:text-frog-200">
          <CalendarCheck className="h-3.5 w-3.5" /> Add to Google Calendar
        </a>
        {task.link && (
          <a href={task.link} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1.5 rounded-xl bg-frog-50 px-3 py-1.5 text-xs font-semibold text-frog-700 hover:bg-frog-100 focus-ring dark:bg-white/5 dark:text-frog-200">
            <ExternalLink className="h-3.5 w-3.5" /> {task.externalId ? 'Open in D2L / calendar' : 'Open link'}
          </a>
        )}
        {task.externalId && <Badge tone="purple">Synced from your calendar</Badge>}
      </div>
      {task.description && <p className="whitespace-pre-wrap rounded-xl bg-frog-50 p-3 text-sm text-slate-700 dark:bg-frog-900/40 dark:text-frog-100">{task.description}</p>}

      <div>
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-bold text-frog-900 dark:text-white">Steps · {done}/{task.subtasks.length}</span>
          <span className="font-semibold text-frog-600">{pct}%</span>
        </div>
        <ProgressBar value={pct} tone={pct === 100 ? 'green' : 'purple'} label="Task progress" />
        {task.subtasks.length === 0 && <p className="mt-3 text-sm text-slate-500">No steps yet. Big tasks feel lighter in small pieces — add the very first one.</p>}
        <ul className="mt-3 space-y-1.5">
          {task.subtasks.map((s) => {
            const late = !s.done && !!s.plannedDate && s.plannedDate < todayISO();
            return (
              <li key={s.id} className="group flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-frog-100 px-3 py-2 dark:border-frog-800">
                <Checkbox checked={s.done} onChange={() => updateSubtask(task.id, s.id, { done: !s.done })} label={`Mark "${s.title}" ${s.done ? 'not done' : 'done'}`} />
                <span className={cn('min-w-0 flex-1 text-sm', s.done ? 'text-slate-400 line-through' : 'text-frog-900 dark:text-white')}>{s.title}</span>
                <input type="date" value={s.plannedDate ?? ''} onChange={(e) => updateSubtask(task.id, s.id, { plannedDate: e.target.value || undefined })}
                  aria-label={`Planned date for ${s.title}`} className={cn('w-[8.5rem] rounded-lg border bg-transparent px-2 py-1 text-xs dark:text-frog-100', late ? 'border-rose-300 text-rose-600' : 'border-frog-100 text-slate-500 dark:border-frog-800')} />
                <IconButton label={`Delete step ${s.title}`} className="h-7 w-7 opacity-60 group-hover:opacity-100" onClick={() => deleteSubtask(task.id, s.id)}><Trash2 className="h-3.5 w-3.5" /></IconButton>
              </li>
            );
          })}
        </ul>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (step.trim()) { addSubtask(task.id, step.trim()); setStep(''); } }}>
          <Input value={step} onChange={(e) => setStep(e.target.value)} placeholder="Add a step" aria-label="Add a step" maxLength={120} />
          <Button type="submit" variant="soft" disabled={!step.trim()}>Add</Button>
        </form>
        {task.subtasks.some((s) => !s.done) && (
          <Button variant="ghost" size="sm" className="mt-2" icon={<Wand2 className="h-4 w-4" />}
            onClick={() => { updateTask(task.id, { subtasks: spreadSubtasks(task.subtasks, task.dueDate) }); toast('Remaining steps spread across your days. 🐸'); }}>
            Auto-plan remaining steps until the deadline
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-t border-frog-100 pt-4 dark:border-frog-800">
        <Button onClick={() => { focus.start(25, task.title); nav('/app/focus'); }} icon={<Timer className="h-4 w-4" />}>Focus on this</Button>
        <Button variant={task.completed ? 'secondary' : 'soft'} onClick={() => { toggleTask(task.id); if (!task.completed) toast('Assignment complete — nice work! 🎉'); }} icon={<CheckCircle2 className="h-4 w-4" />}>
          {task.completed ? 'Mark incomplete' : 'Mark complete'}
        </Button>
        <Button variant="ghost" onClick={onEdit} icon={<Pencil className="h-4 w-4" />}>Edit</Button>
        <Button variant="ghost" className="!text-rose-600" onClick={onDelete} icon={<Trash2 className="h-4 w-4" />}>Delete</Button>
      </div>
    </div>
  );
}

/* ---------------- Task card ---------------- */
function TaskCard({ task, onOpen }: { task: Task; onOpen: () => void }) {
  const { toggleTask, updateSubtask } = useStore();
  const toast = useToast();
  const [expanded, setExpanded] = useState(false);
  const pct = taskProgress(task);
  const overdue = !task.completed && task.dueDate < todayISO();
  const next = task.subtasks.find((s) => !s.done);
  return (
    <Card className={cn('p-4 transition hover:shadow-lift', overdue && 'border-l-4 !border-l-rose-400', task.completed && 'opacity-70')}>
      <div className="flex items-start gap-3">
        <Checkbox className="mt-1" checked={task.completed} onChange={() => { toggleTask(task.id); if (!task.completed) toast('Done! Small progress is still progress. 🎉'); }} label={`Mark ${task.title} ${task.completed ? 'incomplete' : 'complete'}`} />
        <div className="min-w-0 flex-1">
          <button onClick={onOpen} className="block w-full rounded-lg text-left focus-ring">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className={cn('font-semibold', task.completed ? 'text-slate-400 line-through' : 'text-frog-900 dark:text-white')}>{task.title}</h3>
              <PriorityBadge p={task.priority} />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-frog-300">
              {task.course && <span className="font-medium">{task.course}</span>}
              <DueBadge task={task} />
            </div>
          </button>
          {task.subtasks.length > 0 && (
            <>
              <div className="mt-3 flex items-center gap-3">
                <ProgressBar value={pct} tone={pct === 100 ? 'green' : 'purple'} label={`${task.title} progress`} />
                <span className="w-10 text-right text-xs font-bold text-frog-600 dark:text-frog-300">{pct}%</span>
              </div>
              <button onClick={() => setExpanded(!expanded)} aria-expanded={expanded} className="mt-2 flex max-w-full items-center gap-1 rounded text-left text-xs font-semibold text-frog-600 hover:text-frog-800 focus-ring dark:text-frog-300">
                <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 transition', expanded && 'rotate-180')} />
                <span className="truncate">{task.subtasks.filter((s) => s.done).length}/{task.subtasks.length} steps{next && !expanded ? ` · Next: ${next.title}` : ''}</span>
              </button>
              {expanded && (
                <ul className="mt-2 space-y-1 animate-fade-up">
                  {task.subtasks.map((s) => (
                    <li key={s.id} className="flex items-center gap-2.5 py-1 text-sm">
                      <Checkbox checked={s.done} onChange={() => updateSubtask(task.id, s.id, { done: !s.done })} label={`Mark "${s.title}" ${s.done ? 'not done' : 'done'}`} />
                      <span className={cn('flex-1', s.done ? 'text-slate-400 line-through' : 'text-slate-700 dark:text-frog-100')}>{s.title}</span>
                      {s.plannedDate && <span className={cn('text-[11px]', !s.done && s.plannedDate < todayISO() ? 'text-rose-500' : 'text-slate-400')}>{formatDate(s.plannedDate)}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </Card>
  );
}

/* ---------------- Calendar ---------------- */
function CalendarView({ tasks, events, onOpen, onAdd }: { tasks: Task[]; events: ExternalEvent[]; onOpen: (id: string) => void; onAdd: (id: string) => void }) {
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [selected, setSelected] = useState(todayISO());
  const t = todayISO();
  const mIdx = month.getMonth();
  const cells = useMemo(() => {
    const offset = (month.getDay() + 6) % 7;
    const start = new Date(month.getFullYear(), month.getMonth(), 1 - offset);
    return Array.from({ length: 42 }, (_, i) => toISODate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)));
  }, [month]);
  const byDay = useMemo(() => {
    const m = new Map<string, { due: Task[]; steps: { task: Task; s: Subtask }[]; events: ExternalEvent[] }>();
    const get = (d: string) => { if (!m.has(d)) m.set(d, { due: [], steps: [], events: [] }); return m.get(d)!; };
    events.forEach((e) => get(e.date).events.push(e));
    tasks.forEach((task) => {
      get(task.dueDate).due.push(task);
      task.subtasks.forEach((s) => s.plannedDate && get(s.plannedDate).steps.push({ task, s }));
    });
    return m;
  }, [tasks, events]);
  const sel = byDay.get(selected);

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
      <Card className="p-3 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-frog-900 dark:text-white">{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
          <div className="flex gap-1">
            <IconButton label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), mIdx - 1, 1))}><ChevronLeft className="h-5 w-5" /></IconButton>
            <Button size="sm" variant="ghost" onClick={() => { const d = new Date(); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); setSelected(t); }}>Today</Button>
            <IconButton label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), mIdx + 1, 1))}><ChevronRight className="h-5 w-5" /></IconButton>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase text-slate-400" aria-hidden>
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="py-1">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d) => {
            const info = byDay.get(d);
            const inMonth = parseISODate(d).getMonth() === mIdx;
            return (
              <button key={d} onClick={() => setSelected(d)} aria-pressed={selected === d} aria-label={`${formatDate(d, { weekday: 'long', month: 'long', day: 'numeric' })}: ${info?.due.length ?? 0} due, ${info?.steps.length ?? 0} planned steps`}
                className={cn('flex min-h-[60px] flex-col items-stretch rounded-xl border p-1 text-left transition focus-ring sm:min-h-[84px]',
                  selected === d ? 'border-frog-500 bg-frog-50 dark:bg-frog-800/50' : 'border-transparent hover:bg-frog-50 dark:hover:bg-frog-900/40',
                  !inMonth && 'opacity-40')}>
                <span className={cn('mb-1 flex h-6 w-6 items-center justify-center self-start rounded-full text-xs font-bold', d === t ? 'bg-frog-600 text-white' : 'text-frog-800 dark:text-frog-100')}>{parseISODate(d).getDate()}</span>
                <div className="hidden space-y-0.5 sm:block">
                  {info?.due.slice(0, 2).map((x) => (
                    <span key={x.id} className={cn('block truncate rounded px-1 text-[10px] font-semibold', x.completed ? 'bg-slate-100 text-slate-400 line-through' : x.priority === 'high' ? 'bg-rose-100 text-rose-700' : x.priority === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-lily-100 text-lily-700')}>{x.title}</span>
                  ))}
                  {info && info.due.length > 2 && <span className="block px-1 text-[10px] text-slate-400">+{info.due.length - 2} more</span>}
                  {info?.events.slice(0, 2).map((e) => (
                    <span key={e.id} className={cn('block truncate rounded px-1 text-[10px] font-semibold', e.type === 'exam' ? 'bg-frog-600 text-white' : e.type === 'assignment' ? 'border border-frog-300 text-frog-700 dark:text-frog-100' : 'bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300')}>{e.title}</span>
                  ))}
                  {info && info.steps.length > 0 && <span className="block truncate px-1 text-[10px] text-frog-500">{info.steps.length} step{info.steps.length > 1 ? 's' : ''}</span>}
                </div>
                <div className="flex flex-wrap gap-0.5 sm:hidden" aria-hidden>
                  {info?.due.map((x) => <span key={x.id} className="h-1.5 w-1.5 rounded-full bg-rose-400" />)}
                  {info?.events.slice(0, 2).map((e) => <span key={e.id} className="h-1.5 w-1.5 rounded-full bg-frog-700" />)}
                  {info?.steps.slice(0, 3).map(({ s }) => <span key={s.id} className="h-1.5 w-1.5 rounded-full bg-frog-400" />)}
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-500">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-400" />High priority due</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" />Medium</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-lily-500" />Low</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-frog-400" />Planned step</span>
          {events.length > 0 && <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-frog-700" />From D2L / calendars</span>}
        </div>
      </Card>
      <Card className="p-5">
        <h3 className="font-display font-bold text-frog-900 dark:text-white">{formatDate(selected, { weekday: 'long', month: 'short', day: 'numeric' })}</h3>
        {!sel || (!sel.due.length && !sel.steps.length && !sel.events.length) ? (
          <p className="mt-3 text-sm text-slate-500">Nothing planned. A good day for rest or getting ahead.</p>
        ) : (
          <div className="mt-3 space-y-4">
            {sel.due.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-rose-500">Due</p>
                {sel.due.map((x) => <button key={x.id} onClick={() => onOpen(x.id)} className={cn('block w-full rounded-lg px-2 py-1.5 text-left text-sm font-semibold hover:bg-frog-50 focus-ring dark:hover:bg-frog-800/40', x.completed ? 'text-slate-400 line-through' : 'text-frog-900 dark:text-white')}>{x.title}</button>)}
              </div>
            )}
            {sel.events.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-frog-700 dark:text-frog-200">From your calendars</p>
                {sel.events.map((e) => (
                  <div key={e.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-frog-900 dark:text-white">{e.title}</p>
                      <p className="truncate text-xs text-slate-400">{e.type === 'exam' ? 'Exam' : e.type === 'assignment' ? 'Assignment' : 'Event'}{e.time ? ` · ${fmt12(e.time)}` : ''} · {e.course}</p>
                    </div>
                    {e.type !== 'event' && <Button size="sm" variant="soft" onClick={() => onAdd(e.id)}>Add task</Button>}
                  </div>
                ))}
              </div>
            )}
            {sel.steps.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-frog-500">Planned steps</p>
                {sel.steps.map(({ task, s }) => (
                  <button key={s.id} onClick={() => onOpen(task.id)} className="block w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-frog-50 focus-ring dark:hover:bg-frog-800/40">
                    <span className={cn(s.done ? 'text-slate-400 line-through' : 'text-frog-900 dark:text-white')}>{s.title}</span>
                    <span className="block text-xs text-slate-400">{task.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

/* ---------------- Week plan ---------------- */
function StepRow({ task, s, onOpen }: { task: Task; s: Subtask; onOpen: (id: string) => void }) {
  const { updateSubtask } = useStore();
  return (
    <div className="flex items-start gap-2 rounded-lg bg-frog-50 px-2 py-1.5 dark:bg-frog-900/40">
      <Checkbox className="mt-0.5" checked={s.done} onChange={() => updateSubtask(task.id, s.id, { done: !s.done })} label={`Mark "${s.title}" ${s.done ? 'not done' : 'done'}`} />
      <button onClick={() => onOpen(task.id)} className="min-w-0 rounded text-left focus-ring">
        <span className={cn('block text-sm', s.done ? 'text-slate-400 line-through' : 'text-frog-900 dark:text-white')}>{s.title}</span>
        <span className="block truncate text-[11px] text-slate-400">{task.title}</span>
      </button>
    </div>
  );
}

function PlanView({ tasks, onOpen }: { tasks: Task[]; onOpen: (id: string) => void }) {
  const { updateSubtask } = useStore();
  const t = todayISO();
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i));
  const active = tasks.filter((x) => !x.completed);
  const behind = active.flatMap((task) => task.subtasks.filter((s) => !s.done && s.plannedDate && s.plannedDate < t).map((s) => ({ task, s })));
  const unscheduled = active.flatMap((task) => task.subtasks.filter((s) => !s.done && !s.plannedDate).map((s) => ({ task, s })));

  return (
    <div className="space-y-4">
      {(behind.length > 0 || unscheduled.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {behind.length > 0 && (
            <Card className="p-4">
              <p className="text-sm font-bold text-rose-600">Catch-up steps ({behind.length})</p>
              <p className="mb-3 text-xs text-slate-500">Plans shift — that’s normal. Move one to today and keep going.</p>
              <ul className="space-y-1.5">
                {behind.map(({ task, s }) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <div className="min-w-0 flex-1"><StepRow task={task} s={s} onOpen={onOpen} /></div>
                    <Button size="sm" variant="ghost" onClick={() => updateSubtask(task.id, s.id, { plannedDate: t })}>Today</Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {unscheduled.length > 0 && (
            <Card className="p-4">
              <p className="mb-3 text-sm font-bold text-frog-800 dark:text-white">Not scheduled yet ({unscheduled.length})</p>
              <ul className="space-y-1.5">
                {unscheduled.slice(0, 10).map(({ task, s }) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <div className="min-w-0 flex-1"><StepRow task={task} s={s} onOpen={onOpen} /></div>
                    <input type="date" aria-label={`Schedule ${s.title}`} min={t} className="w-[8.5rem] rounded-lg border border-frog-200 bg-white px-2 py-1 text-xs dark:bg-frog-900/40 dark:border-frog-700 dark:text-white"
                      onChange={(e) => e.target.value && updateSubtask(task.id, s.id, { plannedDate: e.target.value })} />
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {days.map((d) => {
          const steps = active.flatMap((task) => task.subtasks.filter((s) => s.plannedDate === d).map((s) => ({ task, s })));
          const due = tasks.filter((x) => x.dueDate === d);
          return (
            <Card key={d} className={cn('p-3', d === t && 'ring-2 ring-frog-400')}>
              <p className="text-xs font-bold uppercase text-frog-500">{d === t ? 'Today' : weekdayShort(d)}</p>
              <p className="font-display font-bold text-frog-900 dark:text-white">{formatDate(d)}</p>
              {due.map((x) => (
                <button key={x.id} onClick={() => onOpen(x.id)} className={cn('mt-2 block w-full truncate rounded-lg px-2 py-1 text-left text-xs font-bold focus-ring', x.completed ? 'bg-slate-100 text-slate-400 line-through' : 'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-200')}>
                  Due: {x.title}
                </button>
              ))}
              <div className="mt-2 space-y-1.5">{steps.map(({ task, s }) => <StepRow key={s.id} task={task} s={s} onOpen={onOpen} />)}</div>
              {!steps.length && !due.length && <p className="mt-2 text-xs text-slate-400">Free</p>}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Page ---------------- */
export default function Tasks() {
  const { state, deleteTask, eventToTask } = useStore();
  const toast = useToast();
  const linkedIds = useMemo(() => new Set(state.tasks.map((x) => x.externalId).filter(Boolean)), [state.tasks]);
  const freeEvents = useMemo(() => state.events.filter((e) => !linkedIds.has(e.id)), [state.events, linkedIds]);
  const addEvent = (id: string) => { eventToTask(id); toast('Added to your tasks — break it into steps any time'); };
  const exportIcs = () => {
    const items = state.tasks.filter((x) => !x.completed).map((x) => ({ uid: x.id, title: x.course ? `${x.title} (${x.course})` : x.title, date: x.dueDate, time: x.dueTime, description: x.description, url: x.link }));
    if (!items.length) { toast('No open tasks to export.', 'info'); return; }
    downloadText('calm-frogs-deadlines.ics', buildIcs(items));
    toast(`Downloaded ${items.length} deadlines — import into Google, Apple or Outlook`);
  };
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<View>(() => {
    try { return (localStorage.getItem('calmfrogs:taskview') as View) || 'list'; } catch { return 'list'; }
  });
  const [filter, setFilter] = useState<Filter>('active');
  const [sort, setSort] = useState<Sort>('due');
  const [course, setCourse] = useState('');
  const [q, setQ] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | undefined>();
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => { try { localStorage.setItem('calmfrogs:taskview', view); } catch { /* ignore */ } }, [view]);
  useEffect(() => {
    const isNew = params.get('new');
    const o = params.get('open');
    if (isNew) { setEditing(undefined); setFormOpen(true); }
    if (o) setOpenId(o);
    if (isNew || o) setParams({}, { replace: true });
  }, [params, setParams]);

  const courses = useMemo(() => Array.from(new Set(state.tasks.map((t) => t.course).filter(Boolean))).sort(), [state.tasks]);
  const list = useMemo(() => {
    let l = state.tasks.filter((t) => (filter === 'all' ? true : filter === 'active' ? !t.completed : t.completed));
    if (course) l = l.filter((t) => t.course === course);
    if (q.trim()) { const s = q.toLowerCase(); l = l.filter((t) => `${t.title} ${t.course} ${t.description}`.toLowerCase().includes(s)); }
    return [...l].sort((a, b) =>
      sort === 'priority' ? PRI[a.priority] - PRI[b.priority] || a.dueDate.localeCompare(b.dueDate)
        : sort === 'progress' ? taskProgress(a) - taskProgress(b) || a.dueDate.localeCompare(b.dueDate)
        : a.dueDate.localeCompare(b.dueDate) || PRI[a.priority] - PRI[b.priority],
    );
  }, [state.tasks, filter, sort, course, q]);

  const t = todayISO();
  const groups = useMemo(() => {
    if (sort !== 'due' || filter === 'completed') return [{ label: '', items: list }];
    const g: Record<string, Task[]> = { Overdue: [], Today: [], 'Next 7 days': [], Later: [], Completed: [] };
    list.forEach((x) => {
      if (x.completed) g.Completed.push(x);
      else if (x.dueDate < t) g.Overdue.push(x);
      else if (x.dueDate === t) g.Today.push(x);
      else if (diffDays(t, x.dueDate) <= 7) g['Next 7 days'].push(x);
      else g.Later.push(x);
    });
    return Object.entries(g).filter(([, v]) => v.length).map(([label, items]) => ({ label, items }));
  }, [list, sort, filter, t]);

  const active = state.tasks.filter((x) => !x.completed);
  const totalSteps = active.reduce((n, x) => n + x.subtasks.length, 0);
  const doneSteps = active.reduce((n, x) => n + x.subtasks.filter((s) => s.done).length, 0);
  const openTask = state.tasks.find((x) => x.id === openId);
  const confirmTask = state.tasks.find((x) => x.id === confirmId);

  return (
    <div>
      <PageHeader eyebrow="Plan" title="Tasks & deadlines" subtitle="Big assignments, broken into small steps you can actually start." action={
        <div className="flex flex-wrap gap-2">
          <Link to="/app/connect" className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-frog-700 hover:bg-frog-50 focus-ring dark:text-frog-200 dark:hover:bg-white/5"><CalendarCheck className="h-4 w-4" />{state.calendars.length ? 'Calendar sync' : 'Connect D2L'}</Link>
          <Button variant="secondary" onClick={exportIcs} icon={<Download className="h-4 w-4" />}>Export .ics</Button>
          <Button onClick={() => { setEditing(undefined); setFormOpen(true); }} icon={<Plus className="h-4 w-4" />}>Add assignment</Button>
        </div>} />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Active', active.length],
          ['Overdue', active.filter((x) => x.dueDate < t).length],
          ['Due in 7 days', active.filter((x) => x.dueDate >= t && diffDays(t, x.dueDate) <= 7).length],
          ['Steps done', totalSteps ? `${Math.round((doneSteps / totalSteps) * 100)}%` : '—'],
        ].map(([k, v]) => (
          <Card key={k} className="p-4">
            <p className="font-display text-2xl font-extrabold text-frog-700 dark:text-white">{v}</p>
            <p className="text-xs font-semibold text-slate-500 dark:text-frog-300">{k}</p>
          </Card>
        ))}
      </div>

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented label="Task view" value={view} onChange={setView} options={[
          { value: 'list', label: <><List className="h-4 w-4" />List</> },
          { value: 'calendar', label: <><CalendarDays className="h-4 w-4" />Calendar</> },
          { value: 'plan', label: <><Columns3 className="h-4 w-4" />Week plan</> },
        ]} />
        {view === 'list' && (
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
              <Input className="!w-44 !py-2 !pl-9" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search tasks" />
            </div>
            <Select className="!w-auto !py-2" value={filter} onChange={(e) => setFilter(e.target.value as Filter)} aria-label="Filter tasks">
              <option value="active">Incomplete</option>
              <option value="completed">Completed</option>
              <option value="all">All</option>
            </Select>
            <Select className="!w-auto !py-2" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort tasks">
              <option value="due">Sort: Due date</option>
              <option value="priority">Sort: Priority</option>
              <option value="progress">Sort: Least progress</option>
            </Select>
            {courses.length > 0 && (
              <Select className="!w-auto !py-2" value={course} onChange={(e) => setCourse(e.target.value)} aria-label="Filter by course">
                <option value="">All courses</option>
                {courses.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            )}
          </div>
        )}
      </div>

      {view === 'list' && (() => {
        const soon = freeEvents.filter((e) => e.type !== 'event' && e.date >= t && diffDays(t, e.date) <= 14 && !state.ignoredEvents.includes(e.id));
        if (!soon.length) return null;
        return (
          <Card className="mb-6 border-frog-200 bg-gradient-to-br from-white to-frog-50 p-4 sm:p-5 dark:from-[#231436] dark:to-[#2a1845]">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-frog-900 dark:text-white"><CalendarCheck className="h-5 w-5 text-frog-500" /> From D2L & your calendars</h2>
              <span className="text-xs text-slate-500 dark:text-frog-300">Next 2 weeks · not in your tasks yet</span>
            </div>
            <ul className="divide-y divide-frog-100 dark:divide-white/5">
              {soon.map((e) => (
                <li key={e.id} className="flex items-center gap-3 py-2">
                  <span className={cn('w-20 shrink-0 rounded-lg px-2 py-0.5 text-center text-[11px] font-bold', e.type === 'exam' ? 'bg-frog-600 text-white' : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200')}>{e.type === 'exam' ? 'Exam' : 'Assignment'}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-frog-900 dark:text-white">{e.title}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-frog-300">{formatDate(e.date, { weekday: 'short', month: 'short', day: 'numeric' })}{e.time ? `, ${fmt12(e.time)}` : ''} • {e.course}</p>
                  </div>
                  <Button size="sm" variant="soft" onClick={() => addEvent(e.id)} icon={<Plus className="h-3.5 w-3.5" />}>Add task</Button>
                </li>
              ))}
            </ul>
          </Card>
        );
      })()}

      {state.tasks.length === 0 && view !== 'calendar' ? (
        <EmptyState icon={<ListChecks className="h-6 w-6" />} title="No assignments yet" body="Add your first assignment — it takes less than a minute. Use a template to break it into steps automatically." action={<Button onClick={() => setFormOpen(true)} icon={<Plus className="h-4 w-4" />}>Add assignment</Button>} />
      ) : view === 'calendar' ? (
        <CalendarView tasks={state.tasks} events={freeEvents} onOpen={setOpenId} onAdd={addEvent} />
      ) : view === 'plan' ? (
        <PlanView tasks={state.tasks} onOpen={setOpenId} />
      ) : list.length === 0 ? (
        <EmptyState icon={<CalendarRange className="h-6 w-6" />} title={filter === 'completed' ? 'Nothing completed yet' : filter === 'active' && !q && !course ? 'All caught up! 🎉' : 'Nothing matches'} body={filter === 'active' && !q && !course ? 'Every assignment is done. Enjoy the breathing room.' : 'Try a different filter or search.'} />
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.label || 'all'} aria-label={g.label || 'Tasks'}>
              {g.label && <h2 className={cn('mb-2 text-xs font-bold uppercase tracking-wider', g.label === 'Overdue' ? 'text-rose-500' : 'text-frog-500')}>{g.label} · {g.items.length}</h2>}
              <div className="grid gap-3 md:grid-cols-2">
                {g.items.map((task) => <TaskCard key={task.id} task={task} onOpen={() => setOpenId(task.id)} />)}
              </div>
            </section>
          ))}
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit assignment' : 'New assignment'}>
        {formOpen && <TaskForm initial={editing} onClose={() => setFormOpen(false)} />}
      </Modal>

      <Modal open={!!openTask} onClose={() => setOpenId(null)} title={openTask?.title ?? ''} size="lg">
        {openTask && (
          <TaskDetail task={openTask}
            onEdit={() => { setEditing(openTask); setOpenId(null); setFormOpen(true); }}
            onDelete={() => { setConfirmId(openTask.id); setOpenId(null); }} />
        )}
      </Modal>

      <ConfirmDialog open={!!confirmTask} title="Delete assignment?" body={<>“{confirmTask?.title}” and its {confirmTask?.subtasks.length ?? 0} steps will be removed. This can’t be undone.</>}
        onCancel={() => setConfirmId(null)} onConfirm={() => { if (confirmId) deleteTask(confirmId); setConfirmId(null); toast('Assignment deleted.', 'info'); }} />
    </div>
  );
}
