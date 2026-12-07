import { useEffect, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Wind, Hand, Sparkles, PenLine, Coffee, ArrowLeft, Play, Square, Phone, Check, SlidersHorizontal } from 'lucide-react';
import { Card, Button, Textarea, Select, Input, cn } from '../components/ui';
import { Frog } from '../components/Frog';
import { useStore } from '../lib/store';
import { useToast } from '../components/Toast';
import { chime } from '../lib/audio';
import { JOURNAL_PROMPTS } from '../data/options';
import type { BreathingPattern } from '../lib/types';

type Tool = 'breathe' | 'ground' | 'mindful' | 'journal' | 'break';
const TOOLS: { id: Tool; title: string; time: string; body: string; icon: typeof Wind }[] = [
  { id: 'breathe', title: 'Guided breathing', time: '1–5 min', body: 'Follow the circle: in, hold, out.', icon: Wind },
  { id: 'ground', title: '5-4-3-2-1 grounding', time: '3 min', body: 'Use your senses to come back to the room.', icon: Hand },
  { id: 'mindful', title: 'One-minute mindfulness', time: '1 min', body: 'A short guided pause. Eyes optional.', icon: Sparkles },
  { id: 'journal', title: 'Quick journal prompt', time: '2 min', body: 'Get one thought out of your head.', icon: PenLine },
  { id: 'break', title: 'Take a short break', time: '2 min', body: 'Step away — screen-free.', icon: Coffee },
];

const PRESETS: { id: string; label: string; p: BreathingPattern }[] = [
  { id: 'calm', label: 'Calm (4 · 4 · 6)', p: { inhale: 4, hold: 4, exhale: 6, holdAfter: 0 } },
  { id: 'box', label: 'Box (4 · 4 · 4 · 4)', p: { inhale: 4, hold: 4, exhale: 4, holdAfter: 4 } },
  { id: '478', label: 'Relax (4 · 7 · 8)', p: { inhale: 4, hold: 7, exhale: 8, holdAfter: 0 } },
  { id: 'simple', label: 'Simple (4 · 0 · 4)', p: { inhale: 4, hold: 0, exhale: 4, holdAfter: 0 } },
];

function Breathe() {
  const { state, updateSettings } = useStore();
  const p = state.settings.breathing;
  const [minutes, setMinutes] = useState(2);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [custom, setCustom] = useState(false);
  const startRef = useRef(0);
  const cycle = p.inhale + p.hold + p.exhale + p.holdAfter;
  const total = minutes * 60;

  useEffect(() => {
    if (!running) return;
    startRef.current = performance.now() - elapsed * 1000;
    const id = setInterval(() => {
      const e = (performance.now() - startRef.current) / 1000;
      if (e >= total) { setRunning(false); setElapsed(total); chime(); }
      else setElapsed(e);
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, total]);

  const inCycle = elapsed % cycle;
  let phase = 'Ready', secLeft = 0, scale = 0.6;
  if (running || (elapsed > 0 && elapsed < total)) {
    if (inCycle < p.inhale) { phase = 'Breathe in'; secLeft = p.inhale - inCycle; scale = 0.6 + 0.4 * (inCycle / p.inhale); }
    else if (inCycle < p.inhale + p.hold) { phase = 'Hold'; secLeft = p.inhale + p.hold - inCycle; scale = 1; }
    else if (inCycle < p.inhale + p.hold + p.exhale) { const x = inCycle - p.inhale - p.hold; phase = 'Breathe out'; secLeft = p.exhale - x; scale = 1 - 0.4 * (x / p.exhale); }
    else { phase = 'Rest'; secLeft = cycle - inCycle; scale = 0.6; }
  }
  const done = elapsed >= total;
  const setP = (patch: Partial<BreathingPattern>) => updateSettings({ breathing: { ...p, ...patch } });

  return (
    <div className="flex flex-col items-center">
      <div className="relative my-6 flex h-72 w-72 items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-lily-200/40 dark:bg-lily-700/10" />
        <div className="absolute rounded-full bg-gradient-to-br from-frog-300 to-frog-500 opacity-90 shadow-lift dark:from-frog-500 dark:to-frog-700"
          style={{ width: '100%', height: '100%', transform: `scale(${scale})`, transition: 'transform 0.15s linear' }} aria-hidden />
        <div className="relative text-center text-white" aria-live="polite">
          <p className="font-display text-2xl font-extrabold drop-shadow">{done ? 'Well done' : phase}</p>
          {!done && (running || elapsed > 0) && <p className="mt-1 text-4xl font-bold tabular-nums drop-shadow">{Math.ceil(secLeft)}</p>}
        </div>
      </div>
      <p className="text-sm text-slate-500 dark:text-frog-300">
        {done ? 'Notice how your body feels now. You can repeat anytime.' : running ? `${Math.ceil((total - elapsed) / 60)} min left · follow the circle` : 'Sit comfortably. Relax your shoulders.'}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {running ? (
          <Button size="lg" variant="secondary" onClick={() => { setRunning(false); setElapsed(0); }} icon={<Square className="h-4 w-4" />}>Stop</Button>
        ) : (
          <Button size="lg" onClick={() => { setElapsed(0); setRunning(true); }} icon={<Play className="h-4 w-4" />}>{done ? 'Again' : 'Begin'}</Button>
        )}
      </div>
      {!running && (
        <div className="mt-6 w-full max-w-md space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="br-pattern" className="mb-1 block text-xs font-semibold text-slate-500">Pattern</label>
              <Select id="br-pattern" value={PRESETS.find((x) => JSON.stringify(x.p) === JSON.stringify(p))?.id ?? 'custom'}
                onChange={(e) => { const pr = PRESETS.find((x) => x.id === e.target.value); if (pr) setP(pr.p); else setCustom(true); }}>
                {PRESETS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                <option value="custom">Custom…</option>
              </Select>
            </div>
            <div>
              <label htmlFor="br-len" className="mb-1 block text-xs font-semibold text-slate-500">Length</label>
              <Select id="br-len" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
                {[1, 2, 3, 5].map((n) => <option key={n} value={n}>{n} minute{n > 1 ? 's' : ''}</option>)}
              </Select>
            </div>
          </div>
          <button onClick={() => setCustom(!custom)} className="flex items-center gap-1 rounded text-xs font-semibold text-frog-600 focus-ring dark:text-frog-300"><SlidersHorizontal className="h-3.5 w-3.5" />Customize seconds</button>
          {custom && (
            <div className="grid grid-cols-4 gap-2 animate-fade-up">
              {(['inhale', 'hold', 'exhale', 'holdAfter'] as const).map((k) => (
                <div key={k}>
                  <label htmlFor={`br-${k}`} className="mb-1 block text-[11px] font-semibold capitalize text-slate-500">{k === 'holdAfter' ? 'Rest' : k}</label>
                  <Input id={`br-${k}`} type="number" min={k === 'inhale' || k === 'exhale' ? 2 : 0} max={10} value={p[k]}
                    onChange={(e) => { const v = Math.max(k === 'inhale' || k === 'exhale' ? 2 : 0, Math.min(10, Number(e.target.value) || 0)); setP({ [k]: v }); }} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const SENSES = [
  { n: 5, label: 'things you can see', hint: 'A poster, your shoes, the light…' },
  { n: 4, label: 'things you can feel', hint: 'Your feet on the floor, the chair, your sleeves…' },
  { n: 3, label: 'things you can hear', hint: 'A fan, footsteps, your own breath…' },
  { n: 2, label: 'things you can smell', hint: 'Coffee, soap, fresh air — or just imagine two you like.' },
  { n: 1, label: 'thing you can taste', hint: 'Or one thing you’re grateful for right now.' },
];

function Ground() {
  const [i, setI] = useState(0);
  const [notes, setNotes] = useState<string[]>(['', '', '', '', '']);
  const done = i >= SENSES.length;
  if (done) return (
    <div className="py-8 text-center">
      <Frog size={100} className="mx-auto" />
      <p className="mt-4 font-display text-2xl font-extrabold text-frog-900 dark:text-white">You’re here. You’re okay.</p>
      <p className="mt-2 text-sm text-slate-500 dark:text-frog-300">Take one more slow breath before moving on.</p>
      <Button className="mt-5" variant="secondary" onClick={() => { setI(0); setNotes(['', '', '', '', '']); }}>Do it again</Button>
    </div>
  );
  const s = SENSES[i];
  return (
    <div key={i} className="mx-auto max-w-md py-4 text-center animate-fade-up">
      <div className="flex justify-center gap-1.5" aria-hidden>{SENSES.map((_, k) => <span key={k} className={cn('h-2 w-8 rounded-full', k <= i ? 'bg-frog-500' : 'bg-frog-100 dark:bg-frog-800')} />)}</div>
      <p className="mt-8 font-display text-7xl font-extrabold text-frog-600 dark:text-frog-300">{s.n}</p>
      <p className="mt-2 font-display text-2xl font-bold text-frog-900 dark:text-white">{s.label}</p>
      <p className="mt-2 text-sm text-slate-500 dark:text-frog-300">{s.hint}</p>
      <Input className="mt-6" placeholder="Jot them down (optional)" value={notes[i]} aria-label={`${s.n} ${s.label}`}
        onChange={(e) => setNotes(notes.map((x, k) => (k === i ? e.target.value : x)))} onKeyDown={(e) => e.key === 'Enter' && setI(i + 1)} />
      <div className="mt-6 flex justify-center gap-2">
        {i > 0 && <Button variant="ghost" onClick={() => setI(i - 1)}>Back</Button>}
        <Button onClick={() => setI(i + 1)}>{i === SENSES.length - 1 ? 'Finish' : 'Next'}</Button>
      </div>
    </div>
  );
}

const MINDFUL = [
  'Let your eyes soften or close.',
  'Notice the weight of your body where you’re sitting.',
  'Breathe in slowly through your nose…',
  '…and let it out a little longer than it came in.',
  'Notice any thoughts. You don’t have to follow them.',
  'Let them drift by, like leaves on a pond.',
  'Bring your attention back to your breath.',
  'Unclench your jaw. Drop your shoulders.',
  'One more slow breath.',
  'When you’re ready, gently open your eyes.',
];

function Mindful() {
  const [left, setLeft] = useState(60);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const end = Date.now() + left * 1000;
    const id = setInterval(() => {
      const r = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(r);
      if (r === 0) { setRunning(false); chime(); }
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);
  const idx = Math.min(MINDFUL.length - 1, Math.floor(((60 - left) / 60) * MINDFUL.length));
  const done = left === 0;
  return (
    <div className="flex flex-col items-center py-6 text-center">
      <Frog size={120} className={cn(running && 'animate-float')} />
      <p className="mt-6 min-h-[4rem] max-w-md font-display text-2xl font-bold leading-snug text-frog-900 dark:text-white" aria-live="polite">
        {done ? 'Welcome back. Nice pause.' : running ? MINDFUL[idx] : 'A one-minute guided pause.'}
      </p>
      <p className="mt-2 text-sm font-semibold tabular-nums text-frog-500">{done ? '' : `0:${String(left).padStart(2, '0')}`}</p>
      <div className="mt-6">
        {running ? <Button variant="secondary" onClick={() => setRunning(false)}>Pause</Button>
          : <Button size="lg" onClick={() => { if (done) setLeft(60); setRunning(true); }} icon={<Play className="h-4 w-4" />}>{done ? 'Again' : left < 60 ? 'Resume' : 'Begin'}</Button>}
      </div>
    </div>
  );
}

function QuickJournal() {
  const { saveJournal } = useStore();
  const toast = useToast();
  const [prompt, setPrompt] = useState(() => JOURNAL_PROMPTS[Math.floor(Math.random() * 2)]);
  const [text, setText] = useState('');
  const [saved, setSaved] = useState(false);
  return (
    <div className="mx-auto max-w-xl py-4">
      <p className="font-display text-2xl font-bold leading-snug text-frog-800 dark:text-frog-100">{prompt}</p>
      <button className="mt-1 rounded text-xs font-semibold text-frog-500 focus-ring" onClick={() => setPrompt(JOURNAL_PROMPTS[(JOURNAL_PROMPTS.indexOf(prompt) + 1) % JOURNAL_PROMPTS.length])}>Try a different prompt</button>
      <Textarea className="mt-4" rows={6} value={text} onChange={(e) => { setText(e.target.value); setSaved(false); }} placeholder="Just a few lines. Spelling doesn’t matter." aria-label="Quick journal" autoFocus />
      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-slate-400">Private to this device</span>
        <Button disabled={!text.trim() || saved} onClick={() => { saveJournal({ body: text.trim(), prompt, title: 'Quick relief entry' }); setSaved(true); toast('Saved to your journal. Thanks for checking in with yourself.'); }} icon={saved ? <Check className="h-4 w-4" /> : undefined}>
          {saved ? 'Saved' : 'Save to journal'}
        </Button>
      </div>
    </div>
  );
}

const BREAK_IDEAS = ['Stand up and stretch your arms overhead', 'Refill your water and drink a few sips', 'Look out a window at something far away', 'Roll your shoulders and neck slowly', 'Step outside for fresh air', 'Put your phone in another room'];

function Break() {
  const [left, setLeft] = useState(120);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState<number[]>([]);
  useEffect(() => {
    if (!running) return;
    const end = Date.now() + left * 1000;
    const id = setInterval(() => {
      const r = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(r);
      if (r === 0) { setRunning(false); chime(); }
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);
  return (
    <div className="mx-auto max-w-md py-4 text-center">
      <p className="font-display text-xl font-bold text-frog-900 dark:text-white">You’ve earned a real break.</p>
      <p className="mt-1 text-sm text-slate-500 dark:text-frog-300">Not a scroll break — a reset. Two minutes is enough.</p>
      <p className="mt-6 font-display text-6xl font-extrabold tabular-nums text-frog-700 dark:text-white">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
      <div className="mt-4">
        {left === 0 ? <p className="font-semibold text-lily-700 dark:text-lily-300">Break done. Ready when you are. 🐸</p>
          : running ? <Button variant="secondary" onClick={() => setRunning(false)}>Pause</Button>
          : <Button onClick={() => setRunning(true)} icon={<Play className="h-4 w-4" />}>Start 2-minute break</Button>}
      </div>
      <ul className="mt-6 space-y-2 text-left">
        {BREAK_IDEAS.map((b, i) => (
          <li key={b}>
            <button onClick={() => setDone((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]))} aria-pressed={done.includes(i)}
              className={cn('flex w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-sm transition focus-ring', done.includes(i) ? 'border-lily-300 bg-lily-100 text-lily-700 dark:bg-lily-700/20 dark:text-lily-200' : 'border-frog-100 text-frog-900 hover:border-frog-300 dark:border-frog-800 dark:text-frog-100')}>
              <span className={cn('flex h-5 w-5 items-center justify-center rounded-full border-2', done.includes(i) ? 'border-lily-500 bg-lily-500 text-white' : 'border-frog-300')}>{done.includes(i) && <Check className="h-3 w-3" />}</span>
              {b}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Relief() {
  const [params, setParams] = useSearchParams();
  const tool = params.get('tool') as Tool | null;
  const current = TOOLS.find((t) => t.id === tool);
  const choose = (t: Tool | null) => setParams(t ? { tool: t } : {});

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 rounded-3xl bg-gradient-to-br from-lily-100 via-white to-frog-100 p-6 text-center shadow-soft dark:from-lily-700/20 dark:via-[#1e1130] dark:to-frog-900/60 sm:p-8">
        {current ? (
          <div className="flex items-center justify-between gap-2">
            <Button variant="ghost" size="sm" onClick={() => choose(null)} icon={<ArrowLeft className="h-4 w-4" />}>All tools</Button>
            <h1 className="font-display text-xl font-extrabold text-frog-900 dark:text-white sm:text-2xl">{current.title}</h1>
            <span className="w-20" />
          </div>
        ) : (
          <>
            <Frog size={88} className="mx-auto" />
            <h1 className="mt-3 font-display text-2xl font-extrabold text-frog-900 dark:text-white sm:text-3xl">Let’s take a breath together.</h1>
            <p className="mt-2 text-slate-600 dark:text-frog-200">Pick whatever feels right. Everything here takes 5 minutes or less.</p>
          </>
        )}
      </div>

      {current ? (
        <Card className="p-5 sm:p-8 animate-fade-up">
          {tool === 'breathe' && <Breathe />}
          {tool === 'ground' && <Ground />}
          {tool === 'mindful' && <Mindful />}
          {tool === 'journal' && <QuickJournal />}
          {tool === 'break' && <Break />}
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {TOOLS.map((t, i) => (
            <button key={t.id} onClick={() => choose(t.id)}
              className={cn('group flex items-center gap-4 rounded-2xl border border-frog-100 bg-white p-5 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-frog-300 hover:shadow-lift focus-ring dark:border-frog-800 dark:bg-[#231436]', i === 0 && 'sm:col-span-2 sm:bg-gradient-to-r sm:from-frog-600 sm:to-frog-700 sm:text-white sm:border-transparent')}>
              <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-frog-100 text-frog-600 dark:bg-frog-800 dark:text-frog-200', i === 0 && 'sm:bg-white/20 sm:text-white')}><t.icon className="h-6 w-6" aria-hidden /></span>
              <span className="min-w-0 flex-1">
                <span className={cn('block font-display font-bold text-frog-900 dark:text-white', i === 0 && 'sm:text-white sm:text-lg')}>{t.title}</span>
                <span className={cn('block text-sm text-slate-500 dark:text-frog-300', i === 0 && 'sm:text-frog-100')}>{t.body}</span>
              </span>
              <span className={cn('shrink-0 rounded-full bg-lily-100 px-2.5 py-1 text-xs font-bold text-lily-700 dark:bg-lily-700/20 dark:text-lily-200', i === 0 && 'sm:bg-white/20 sm:text-white')}>{t.time}</span>
            </button>
          ))}
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-frog-100 bg-white/80 p-4 text-sm text-slate-600 dark:border-frog-800 dark:bg-frog-900/30 dark:text-frog-200">
        <p className="font-semibold text-frog-900 dark:text-white">These tools help in the moment — they aren’t a replacement for professional care or emergency support.</p>
        <p className="mt-1">If you’re in crisis or thinking about harming yourself, please reach out now:</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href="tel:988" className="inline-flex items-center gap-2 rounded-xl bg-frog-600 px-4 py-2 font-semibold text-white focus-ring"><Phone className="h-4 w-4" />Call or text 988</a>
          <a href="tel:8172577233" className="inline-flex items-center gap-2 rounded-xl border border-frog-200 px-4 py-2 font-semibold text-frog-800 focus-ring dark:border-frog-700 dark:text-frog-100"><Phone className="h-4 w-4" />TCU Counseling 24/7: 817-257-7233</a>
          <a href="tel:911" className="inline-flex items-center gap-2 rounded-xl border border-frog-200 px-4 py-2 font-semibold text-frog-800 focus-ring dark:border-frog-700 dark:text-frog-100">Emergency: 911</a>
        </div>
        <Link to="/app/resources" className="mt-3 inline-block text-xs font-semibold text-frog-600 underline-offset-2 hover:underline dark:text-frog-300">More campus resources →</Link>
      </div>
    </div>
  );
}
