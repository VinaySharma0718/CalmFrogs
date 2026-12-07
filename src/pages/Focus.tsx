import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Coffee, Bell, History, Zap, Square } from 'lucide-react';
import { PageHeader, Card, CardHeader, Button, Input, Select, Toggle, EmptyState, cn } from '../components/ui';
import { Frog } from '../components/Frog';
import { useFocus, fmt } from '../lib/focus';
import { useStore } from '../lib/store';
import { useToast } from '../components/Toast';
import { musicUi } from '../lib/musicUi';
import { Music2 } from 'lucide-react';
import { SOUNDS, playAmbient, stopAmbient, setAmbientVolume, currentSound, type SoundKey } from '../lib/audio';
import { todayISO, addDays, formatDate } from '../lib/date';

const PRESETS = [
  { id: 'quick', label: 'Quick', min: 10, hint: 'Short sprint' },
  { id: 'pomodoro', label: 'Pomodoro', min: 25, hint: 'Classic 25' },
  { id: 'deep', label: 'Deep work', min: 50, hint: 'Long stretch' },
];

const DURING = [
  'Stress is energy — you’re pointing it somewhere useful.',
  'Just this one block. Nothing else right now.',
  'If your mind wanders, gently come back. That’s the practice.',
  'Phone face-down? Future you says thanks.',
  'Progress, not perfection.',
];

function localDate(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function Focus() {
  const f = useFocus();
  const { state, updateSettings } = useStore();
  const toast = useToast();
  const [params] = useSearchParams();
  const [custom, setCustom] = useState('');
  const [customErr, setCustomErr] = useState('');
  const [sound, setSound] = useState<SoundKey | null>(currentSound());
  const [volume, setVolume] = useState(0.5);
  const [msgIdx, setMsgIdx] = useState(0);
  const active = f.status === 'running' || f.status === 'paused';
  const selectedMin = Math.round(f.totalSec / 60);

  useEffect(() => {
    const s = params.get('sound') as SoundKey | null;
    if (s && SOUNDS.some((x) => x.id === s) && currentSound() !== s) {
      setSound(s);
      try { playAmbient(s, volume); } catch { /* audio unavailable */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (f.status !== 'running') return;
    const id = setInterval(() => setMsgIdx((i) => (i + 1) % DURING.length), 20000);
    return () => clearInterval(id);
  }, [f.status]);

  useEffect(() => {
    document.title = active ? `${fmt(f.remainingSec)} · Calm Frogs` : 'Calm Frogs';
    return () => { document.title = 'Calm Frogs'; };
  }, [active, f.remainingSec]);

  const pct = f.totalSec ? 1 - f.remainingSec / f.totalSec : 0;
  const R = 120;
  const C = 2 * Math.PI * R;

  const toggleSound = (k: SoundKey) => {
    try {
      if (sound === k) { stopAmbient(); setSound(null); }
      else { playAmbient(k, volume); setSound(k); }
    } catch {
      toast('Sound isn’t available in this browser.', 'error');
    }
  };

  const startCustom = () => {
    const n = Number(custom);
    if (!Number.isFinite(n) || n < 1 || n > 180) { setCustomErr('Enter 1–180 minutes.'); return; }
    setCustomErr('');
    f.start(Math.round(n));
  };

  const enableNotifications = async () => {
    if (!('Notification' in window)) { toast('Notifications aren’t supported in this browser.', 'error'); return; }
    const p = await Notification.requestPermission();
    if (p === 'granted') {
      updateSettings({ notifications: { ...state.settings.notifications, enabled: true, focusComplete: true } });
      toast('We’ll gently let you know when a session ends.');
    } else toast('Notifications were not allowed. You’ll still hear a chime.', 'info');
  };

  const stats = useMemo(() => {
    const t = todayISO();
    const weekAgo = addDays(t, -6);
    const focus = state.sessions.filter((s) => s.kind === 'focus');
    return {
      today: focus.filter((s) => localDate(s.startedAt) === t).reduce((n, s) => n + s.completedMin, 0),
      week: focus.filter((s) => localDate(s.startedAt) >= weekAgo).reduce((n, s) => n + s.completedMin, 0),
      sessions: focus.filter((s) => s.completed).length,
    };
  }, [state.sessions]);

  const taskOptions = state.tasks.filter((t) => !t.completed).slice(0, 20);

  return (
    <div>
      <PageHeader eyebrow="Focus" title="Focus timer" subtitle="One click to start. Turn restless stress energy into one focused block." />

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card className="flex flex-col items-center p-6 sm:p-8">
          {!active && (
            <div className="mb-6 grid w-full grid-cols-3 gap-2" role="radiogroup" aria-label="Session length">
              {PRESETS.map((p) => (
                <button key={p.id} role="radio" aria-label={`${p.label}, ${p.min} minutes`} aria-checked={selectedMin === p.min} onClick={() => f.setDuration(p.min)}
                  className={cn('rounded-2xl border-2 px-2 py-3 text-center transition focus-ring', selectedMin === p.min ? 'border-frog-600 bg-frog-50 dark:bg-frog-800/60' : 'border-frog-100 hover:border-frog-300 dark:border-frog-800')}>
                  <span className="block font-display text-xl font-extrabold text-frog-800 dark:text-white">{p.min}<span className="text-sm font-semibold"> min</span></span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-frog-300">{p.label}</span>
                </button>
              ))}
            </div>
          )}

          <div className="relative flex h-[280px] w-[280px] items-center justify-center">
            <svg viewBox="0 0 280 280" className="absolute inset-0 -rotate-90" aria-hidden>
              <circle cx="140" cy="140" r={R} fill="none" strokeWidth="14" className="stroke-frog-100 dark:stroke-frog-800" />
              <circle cx="140" cy="140" r={R} fill="none" strokeWidth="14" strokeLinecap="round"
                stroke={f.phase === 'break' ? '#6FA765' : 'url(#grad)'} strokeDasharray={C} strokeDashoffset={C * (1 - pct)}
                style={{ transition: 'stroke-dashoffset 0.4s linear' }} />
              <defs>
                <linearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#9260C7" />
                  <stop offset="100%" stopColor="#45206D" />
                </linearGradient>
              </defs>
            </svg>
            <div className="text-center" role="timer" aria-live="off" aria-label={`${fmt(f.remainingSec)} remaining`}>
              <Frog size={56} className={cn('mx-auto mb-1', f.status === 'running' && 'animate-float')} />
              <p className="font-display text-6xl font-extrabold tabular-nums tracking-tight text-frog-900 dark:text-white">{fmt(f.remainingSec)}</p>
              <p className="mt-1 text-sm font-semibold uppercase tracking-wider text-frog-500">
                {f.phase === 'break' ? 'Break' : f.status === 'paused' ? 'Paused' : f.status === 'done' ? 'Complete' : active ? 'Focusing' : 'Ready'}
              </p>
            </div>
          </div>

          <p className="mt-4 min-h-[2.5rem] max-w-sm text-center text-sm text-slate-600 dark:text-frog-200" aria-live="polite">
            {f.status === 'done' ? 'Session complete. Stretch, sip some water, and be proud of that block. 🐸'
              : f.phase === 'break' ? 'Breathe, stand up, look at something far away. No scrolling needed.'
              : active ? DURING[msgIdx] : 'Pick a length, name what you’re working on, and press start.'}
          </p>

          {!active && (
            <div className="mt-2 w-full max-w-sm">
              <label htmlFor="focus-label" className="mb-1 block text-xs font-semibold text-slate-500">Working on (optional)</label>
              <div className="flex gap-2">
                <Input id="focus-label" value={f.label} onChange={(e) => f.setLabel(e.target.value)} placeholder="e.g. Chem practice set" maxLength={60} />
                {taskOptions.length > 0 && (
                  <Select aria-label="Pick from your tasks" className="!w-28" value="" onChange={(e) => e.target.value && f.setLabel(e.target.value)}>
                    <option value="">Tasks…</option>
                    {taskOptions.map((t) => <option key={t.id} value={t.title}>{t.title}</option>)}
                  </Select>
                )}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {f.status === 'running' && <Button size="lg" variant="secondary" onClick={f.pause} icon={<Pause className="h-5 w-5" />}>Pause</Button>}
            {f.status === 'paused' && <Button size="lg" onClick={f.resume} icon={<Play className="h-5 w-5" />}>Resume</Button>}
            {!active && <Button size="lg" onClick={() => f.start(selectedMin)} icon={<Play className="h-5 w-5" />}>Start {selectedMin}-min session</Button>}
            {active && <Button size="lg" variant="ghost" onClick={f.reset} icon={<RotateCcw className="h-5 w-5" />}>{f.phase === 'break' ? 'Skip break' : 'Reset'}</Button>}
            {f.status === 'done' && <Button size="lg" variant="soft" onClick={() => f.start(f.breakMin, 'Break', 'break')} icon={<Coffee className="h-5 w-5" />}>Take a {f.breakMin}-min break</Button>}
          </div>

          {!active && (
            <div className="mt-6 flex w-full max-w-sm items-start gap-2">
              <div className="flex-1">
                <label htmlFor="custom-min" className="sr-only">Custom minutes</label>
                <Input id="custom-min" type="number" min={1} max={180} inputMode="numeric" placeholder="Custom minutes" value={custom}
                  onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && startCustom()} aria-invalid={!!customErr} />
                {customErr && <p className="mt-1 text-xs text-rose-600" role="alert">{customErr}</p>}
              </div>
              <Button variant="secondary" onClick={startCustom} icon={<Zap className="h-4 w-4" />}>Custom</Button>
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <CardHeader title="Background sound" icon={<Volume2 className="h-4 w-4" />} subtitle="Generated in your browser — calm noise, no ads, no feed." />
            <div className="grid grid-cols-2 gap-2">
              {SOUNDS.map((s) => (
                <button key={s.id} onClick={() => toggleSound(s.id)} aria-pressed={sound === s.id}
                  className={cn('flex items-center justify-between rounded-xl border-2 px-3 py-2.5 text-sm font-semibold transition focus-ring', sound === s.id ? 'border-lily-500 bg-lily-100 text-lily-700 dark:bg-lily-700/20 dark:text-lily-200' : 'border-frog-100 text-frog-800 hover:border-frog-300 dark:border-frog-800 dark:text-frog-100')}>
                  {s.label}
                  {sound === s.id ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3">
              <VolumeX className="h-4 w-4 text-slate-400" aria-hidden />
              <input type="range" min={0} max={1} step={0.05} value={volume} aria-label="Volume"
                onChange={(e) => { const v = Number(e.target.value); setVolume(v); setAmbientVolume(v); }} className="flex-1 accent-frog-600" />
              <Volume2 className="h-4 w-4 text-slate-400" aria-hidden />
            </div>
            <div className="mt-5 rounded-2xl bg-gradient-to-br from-plum-700 to-frog-700 p-4 text-white">
              <p className="flex items-center gap-2 font-semibold"><Music2 className="h-4 w-4" aria-hidden /> Prefer your own music?</p>
              <p className="mt-1 text-xs text-white/80">Play a Spotify, Apple Music, YouTube or SoundCloud link. It keeps playing while you move around the app.</p>
              <button type="button" onClick={() => musicUi.openPicker()} className="mt-3 rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-frog-700 hover:bg-frog-50 focus-ring">
                {state.music.current ? `Now playing: ${state.music.current.title}` : 'Choose music'}
              </button>
            </div>
          </Card>

          <Card className="p-5">
            <CardHeader title="Breaks" icon={<Coffee className="h-4 w-4" />} />
            <Toggle checked={f.autoBreak} onChange={f.setAutoBreak} label="Start a break automatically" description="After each focus session ends." />
            <div className="flex items-center justify-between gap-4 py-2">
              <label htmlFor="break-len" className="text-sm font-semibold text-frog-900 dark:text-white">Break length</label>
              <Select id="break-len" className="!w-28" value={f.breakMin} onChange={(e) => f.setBreakMin(Number(e.target.value))}>
                {[3, 5, 10, 15].map((n) => <option key={n} value={n}>{n} min</option>)}
              </Select>
            </div>
            {!(state.settings.notifications.enabled && typeof Notification !== 'undefined' && Notification.permission === 'granted') && (
              <Button variant="ghost" size="sm" className="mt-2" onClick={enableNotifications} icon={<Bell className="h-4 w-4" />}>Notify me when a session ends</Button>
            )}
          </Card>

          <Card className="p-5">
            <CardHeader title="Session history" icon={<History className="h-4 w-4" />} />
            <div className="mb-4 grid grid-cols-3 gap-2 text-center">
              {[['Today', `${stats.today}m`], ['Last 7 days', `${stats.week}m`], ['Sessions', stats.sessions]].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-frog-50 py-2 dark:bg-frog-900/40">
                  <p className="font-display text-lg font-extrabold text-frog-700 dark:text-white">{v}</p>
                  <p className="text-[11px] font-semibold text-slate-500">{k}</p>
                </div>
              ))}
            </div>
            {state.sessions.length === 0 ? (
              <EmptyState title="No sessions yet" body="Your first focus block will show up here." />
            ) : (
              <ul className="max-h-64 space-y-1 overflow-y-auto pr-1">
                {state.sessions.slice(0, 30).map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-frog-50 dark:hover:bg-frog-900/40">
                    <span className="min-w-0 truncate">
                      <span className={cn('mr-2 inline-block h-2 w-2 rounded-full', s.kind === 'break' ? 'bg-lily-500' : s.completed ? 'bg-frog-500' : 'bg-amber-400')} />
                      <span className="text-frog-900 dark:text-white">{s.label}</span>
                    </span>
                    <span className="shrink-0 text-xs text-slate-500">{s.completedMin}m{!s.completed && ' (partial)'} · {formatDate(localDate(s.startedAt))}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
