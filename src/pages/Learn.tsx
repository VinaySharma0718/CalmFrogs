import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, CheckCircle2, ArrowRight, ArrowLeft, Sparkles, RefreshCcw, Clock, Footprints, Timer, ListChecks, Users, Wind } from 'lucide-react';
import { PageHeader, Card, Button, Modal, ProgressBar, Textarea, Chip, Badge, cn } from '../components/ui';
import { Frog } from '../components/Frog';
import { useStore } from '../lib/store';
import { useToast } from '../components/Toast';
import { LESSONS, REFRAME_EXAMPLES, type Lesson } from '../data/lessons';

function LessonPlayer({ lesson, onDone }: { lesson: Lesson; onDone: () => void }) {
  const { completeLesson, saveJournal } = useStore();
  const toast = useToast();
  const steps = lesson.cards.length + (lesson.check ? 1 : 0) + (lesson.reflect ? 1 : 0);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [reflection, setReflection] = useState('');
  const isCard = i < lesson.cards.length;
  const isCheck = !isCard && lesson.check && i === lesson.cards.length;
  const isReflect = !isCard && !isCheck && !!lesson.reflect;
  const last = i === steps - 1;

  const finish = () => {
    completeLesson(lesson.id);
    if (reflection.trim()) {
      saveJournal({ body: reflection.trim(), prompt: lesson.reflect, title: `Reflection: ${lesson.title}` });
      toast('Lesson complete — reflection saved to your journal.');
    } else toast('Lesson complete. Nice! 🐸');
    onDone();
  };

  return (
    <div>
      <ProgressBar value={((i + 1) / steps) * 100} label="Lesson progress" />
      <p className="mt-2 text-xs font-semibold text-slate-500">{i + 1} of {steps}</p>
      <div key={i} className="mt-4 min-h-[200px] animate-fade-up">
        {isCard && (
          <>
            <h3 className="font-display text-xl font-extrabold text-frog-900 dark:text-white">{lesson.cards[i].heading}</h3>
            <p className="mt-3 leading-relaxed text-slate-700 dark:text-frog-100">{lesson.cards[i].body}</p>
          </>
        )}
        {isCheck && lesson.check && (
          <>
            <p className="text-xs font-bold uppercase tracking-wide text-frog-500">Quick check</p>
            <h3 className="mt-1 font-display text-lg font-bold text-frog-900 dark:text-white">{lesson.check.question}</h3>
            <div className="mt-4 space-y-2" role="radiogroup">
              {lesson.check.options.map((o, idx) => {
                const chosen = pick === idx;
                const correct = idx === lesson.check!.answer;
                return (
                  <button key={o} role="radio" aria-checked={chosen} disabled={pick !== null} onClick={() => setPick(idx)}
                    className={cn('w-full rounded-xl border-2 px-4 py-3 text-left text-sm font-medium transition focus-ring',
                      pick === null ? 'border-frog-100 hover:border-frog-300 dark:border-frog-800' : correct ? 'border-lily-500 bg-lily-100 dark:bg-lily-700/20' : chosen ? 'border-amber-400 bg-amber-50 dark:bg-amber-900/20' : 'border-frog-100 opacity-60 dark:border-frog-800')}>
                    {o}
                  </button>
                );
              })}
            </div>
            {pick !== null && (
              <p className="mt-4 rounded-xl bg-frog-50 p-3 text-sm text-frog-800 animate-fade-up dark:bg-frog-900/40 dark:text-frog-100">
                {pick === lesson.check.answer ? '✅ Exactly. ' : '💡 Good thinking — here’s another way to see it. '}{lesson.check.explain}
              </p>
            )}
          </>
        )}
        {isReflect && (
          <>
            <p className="text-xs font-bold uppercase tracking-wide text-frog-500">Small reflection (optional)</p>
            <h3 className="mt-1 font-display text-lg font-bold text-frog-900 dark:text-white">{lesson.reflect}</h3>
            <Textarea className="mt-4" rows={4} value={reflection} onChange={(e) => setReflection(e.target.value)} placeholder="A sentence or two is plenty. Saved privately to your journal." aria-label="Reflection" />
          </>
        )}
      </div>
      <div className="mt-6 flex justify-between">
        <Button variant="ghost" disabled={i === 0} onClick={() => setI(i - 1)} icon={<ArrowLeft className="h-4 w-4" />}>Back</Button>
        {last ? (
          <Button onClick={finish} disabled={!!isCheck && pick === null}>Finish lesson</Button>
        ) : (
          <Button onClick={() => setI(i + 1)} disabled={!!isCheck && pick === null}>Next <ArrowRight className="h-4 w-4" /></Button>
        )}
      </div>
    </div>
  );
}

const BODY = ['Racing heart', 'Tight chest', 'Tense shoulders', 'Restless', 'Can’t focus', 'Stomach knots', 'Tired', 'Irritable'];
const ACTIONS = [
  { id: 'focus', label: 'Start a 25-min focus block', icon: Timer, to: '/app/focus' },
  { id: 'tasks', label: 'Break the task into steps', icon: ListChecks, to: '/app/tasks?new=1' },
  { id: 'people', label: 'Reach out to someone', icon: Users, to: '/app/resources' },
  { id: 'breathe', label: 'Breathe for 2 minutes first', icon: Wind, to: '/app/relief?tool=breathe' },
  { id: 'move', label: 'Take a short walk', icon: Footprints, to: '/app/habits' },
];

function MindsetWalkthrough({ onClose }: { onClose: () => void }) {
  const { addReframe, saveJournal, completeLesson } = useStore();
  const toast = useToast();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [stressor, setStressor] = useState('');
  const [body, setBody] = useState<string[]>([]);
  const [why, setWhy] = useState('');
  const [use, setUse] = useState('');
  const [action, setAction] = useState('');
  const reframe = `I’m stressed about ${stressor.trim() || 'this'} because ${why.trim() || 'it matters to me'}. I can use this energy to ${use.trim() || 'take one small step'}.`;
  const STEPS = 5;

  const finish = (saveToJournal: boolean) => {
    addReframe({ stressor: stressor.trim(), thought: body.join(', '), reframe });
    completeLesson('walkthrough');
    if (saveToJournal) saveJournal({ title: 'Stress-enhancing mindset', body: `What’s stressing me: ${stressor}\nWhat I noticed in my body: ${body.join(', ') || '—'}\nWhy it matters: ${why}\n\nMy reframe: ${reframe}`, prompt: 'Walk Through the Stress-Enhancing Mindset' });
    toast(saveToJournal ? 'Reframe saved to your journal.' : 'Reframe saved.');
    const a = ACTIONS.find((x) => x.id === action);
    onClose();
    if (a) nav(a.to);
  };

  return (
    <div>
      <ProgressBar value={((step + 1) / STEPS) * 100} label="Walkthrough progress" />
      <div key={step} className="mt-5 min-h-[260px] animate-fade-up">
        {step === 0 && (
          <>
            <p className="text-xs font-bold uppercase tracking-wide text-frog-500">Step 1 · Notice</p>
            <h3 className="mt-1 font-display text-xl font-extrabold text-frog-900 dark:text-white">What’s stressing you right now?</h3>
            <Textarea data-autofocus className="mt-4" rows={3} value={stressor} onChange={(e) => setStressor(e.target.value)} placeholder="e.g. my organic chemistry exam on Thursday" maxLength={200} aria-label="What's stressing you" />
          </>
        )}
        {step === 1 && (
          <>
            <p className="text-xs font-bold uppercase tracking-wide text-frog-500">Step 1 · Notice</p>
            <h3 className="mt-1 font-display text-xl font-extrabold text-frog-900 dark:text-white">Where do you feel it?</h3>
            <p className="mt-1 text-sm text-slate-500">Naming body signals helps you see stress as information.</p>
            <div className="mt-4 flex flex-wrap gap-2">{BODY.map((b) => <Chip key={b} selected={body.includes(b)} onClick={() => setBody((x) => (x.includes(b) ? x.filter((y) => y !== b) : [...x, b]))}>{b}</Chip>)}</div>
            {body.length > 0 && <p className="mt-4 rounded-xl bg-frog-50 p-3 text-sm text-frog-800 dark:bg-frog-900/40 dark:text-frog-100">Those are signs your body is mobilizing energy for something important. That energy can be used.</p>}
          </>
        )}
        {step === 2 && (
          <>
            <p className="text-xs font-bold uppercase tracking-wide text-frog-500">Step 2 · Own it</p>
            <h3 className="mt-1 font-display text-xl font-extrabold text-frog-900 dark:text-white">Why does this matter to you?</h3>
            <p className="mt-1 text-sm text-slate-500">We usually stress about things connected to our goals and values.</p>
            <Textarea className="mt-4" rows={3} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="e.g. I want to get into nursing school and help people" maxLength={200} aria-label="Why it matters" />
          </>
        )}
        {step === 3 && (
          <>
            <p className="text-xs font-bold uppercase tracking-wide text-frog-500">Step 3 · Use it</p>
            <h3 className="mt-1 font-display text-xl font-extrabold text-frog-900 dark:text-white">What could this energy fuel?</h3>
            <Textarea className="mt-4" rows={2} value={use} onChange={(e) => setUse(e.target.value)} placeholder="e.g. do one practice set tonight" maxLength={150} aria-label="What the energy could fuel" />
            <div className="mt-4 rounded-2xl bg-gradient-to-br from-lily-100 to-frog-50 p-4 dark:from-lily-700/20 dark:to-frog-900/40">
              <p className="text-xs font-bold uppercase tracking-wide text-lily-700 dark:text-lily-200">Your reframe</p>
              <p className="mt-1 font-display text-lg font-bold leading-snug text-frog-900 dark:text-white">“{reframe}”</p>
            </div>
          </>
        )}
        {step === 4 && (
          <>
            <p className="text-xs font-bold uppercase tracking-wide text-frog-500">Step 3 · Use it</p>
            <h3 className="mt-1 font-display text-xl font-extrabold text-frog-900 dark:text-white">Pick one small next step</h3>
            <div className="mt-4 grid gap-2">
              {ACTIONS.map((a) => (
                <button key={a.id} onClick={() => setAction(a.id)} aria-pressed={action === a.id}
                  className={cn('flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition focus-ring', action === a.id ? 'border-frog-600 bg-frog-50 dark:bg-frog-800/60' : 'border-frog-100 hover:border-frog-300 dark:border-frog-800')}>
                  <a.icon className="h-4 w-4 text-frog-500" aria-hidden />{a.label}
                </button>
              ))}
            </div>
            <p className="mt-4 text-xs text-slate-500">Reframing is a tool, not a fix for everything. If stress feels unmanageable, reaching out to a counselor is a strong move, not a weak one.</p>
          </>
        )}
      </div>
      <div className="mt-6 flex flex-wrap justify-between gap-2">
        <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)} icon={<ArrowLeft className="h-4 w-4" />}>Back</Button>
        {step < STEPS - 1 ? (
          <Button onClick={() => setStep(step + 1)} disabled={step === 0 && !stressor.trim()}>Next <ArrowRight className="h-4 w-4" /></Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => finish(false)}>Save reframe{action ? ' & go' : ''}</Button>
            <Button onClick={() => finish(true)}>Save to journal{action ? ' & go' : ''}</Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Learn() {
  const { state } = useStore();
  const [open, setOpen] = useState<Lesson | null>(null);
  const [walk, setWalk] = useState(false);
  const [flipped, setFlipped] = useState<number[]>([]);
  const done = LESSONS.filter((l) => state.lessonsDone.includes(l.id)).length;

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Learn" title="Stress education" subtitle="Short, 2–3 minute lessons on how stress works — and how to make it work for you." />

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-frog-700 to-frog-900 p-6 text-white shadow-lift sm:p-8">
        <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10" aria-hidden />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="shrink-0 rounded-full bg-white p-1"><Frog size={100} /></div>
          <div className="flex-1">
            <Badge tone="green" className="!bg-lily-300/30 !text-lily-100">Guided · ~4 minutes</Badge>
            <h2 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">Walk Through the Stress-Enhancing Mindset</h2>
            <p className="mt-2 max-w-xl text-frog-100">Take something stressing you right now and walk it through three steps — <b>notice it, own it, use it</b> — to turn it into a plan.</p>
            <Button size="lg" variant="secondary" className="mt-5" onClick={() => setWalk(true)} icon={<Sparkles className="h-4 w-4" />}>Start the walkthrough</Button>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-frog-900 dark:text-white">Lessons</h2>
            <p className="text-sm text-slate-500 dark:text-frog-300">{done} of {LESSONS.length} complete</p>
          </div>
          <ProgressBar value={(done / LESSONS.length) * 100} className="max-w-[200px]" tone="green" label="Lessons completed" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LESSONS.map((l, idx) => {
            const complete = state.lessonsDone.includes(l.id);
            return (
              <button key={l.id} onClick={() => setOpen(l)} className="group flex flex-col rounded-2xl border border-frog-100 bg-white p-5 text-left shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift focus-ring dark:border-frog-800 dark:bg-[#231436]">
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-frog-100 font-display font-extrabold text-frog-600 dark:bg-frog-800 dark:text-frog-200">{idx + 1}</span>
                  {complete ? <span className="flex items-center gap-1 text-xs font-bold text-lily-700 dark:text-lily-300"><CheckCircle2 className="h-4 w-4" />Done</span> : <span className="flex items-center gap-1 text-xs text-slate-400"><Clock className="h-3.5 w-3.5" />{l.minutes} min</span>}
                </div>
                <h3 className="mt-4 font-display font-bold text-frog-900 dark:text-white">{l.title}</h3>
                <p className="mt-1 flex-1 text-sm text-slate-500 dark:text-frog-300">{l.summary}</p>
                <span className="mt-4 flex items-center gap-1 text-sm font-semibold text-frog-600 group-hover:gap-2 transition-all dark:text-frog-300">{complete ? 'Review' : 'Start'} <ArrowRight className="h-4 w-4" /></span>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-frog-900 dark:text-white">Reframe practice</h2>
        <p className="mb-4 text-sm text-slate-500 dark:text-frog-300">Tap a stressful thought to see one way to reframe it. Reframes don’t deny the problem — they point the energy at it.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {REFRAME_EXAMPLES.map((r, i) => {
            const f = flipped.includes(i);
            return (
              <button key={i} onClick={() => setFlipped((x) => (f ? x.filter((y) => y !== i) : [...x, i]))} aria-pressed={f}
                className={cn('min-h-[120px] rounded-2xl border p-5 text-left transition focus-ring', f ? 'border-lily-300 bg-lily-100 dark:border-lily-700/40 dark:bg-lily-700/20' : 'border-frog-100 bg-white hover:border-frog-300 dark:border-frog-800 dark:bg-[#231436]')}>
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-400">{f ? <><RefreshCcw className="h-3 w-3" />Reframed</> : 'Stressful thought'}</p>
                <p className={cn('mt-2 italic', f ? 'font-semibold text-lily-700 dark:text-lily-100' : 'text-frog-900 dark:text-white')}>“{f ? r.reframe : r.stress}”</p>
              </button>
            );
          })}
        </div>
        {state.reframes.length > 0 && (
          <Card className="mt-6 p-5">
            <h3 className="flex items-center gap-2 font-display font-bold text-frog-900 dark:text-white"><BookOpen className="h-4 w-4 text-frog-500" />Your reframes</h3>
            <ul className="mt-3 space-y-2">
              {state.reframes.slice(0, 5).map((r) => (
                <li key={r.id} className="rounded-xl bg-frog-50 p-3 text-sm italic text-frog-800 dark:bg-frog-900/40 dark:text-frog-100">“{r.reframe}”</li>
              ))}
            </ul>
          </Card>
        )}
      </section>

      <p className="rounded-2xl border border-frog-100 bg-white/70 p-4 text-xs text-slate-500 dark:border-frog-800 dark:bg-frog-900/30 dark:text-frog-300">
        Educational content only — not medical or psychological advice. Ideas draw on research on stress mindsets (e.g., Crum, Salovey & Achor, 2013; Keller et al., 2012) and conversations with TCU campus counseling staff during our design research. Stress isn’t always beneficial, and positive thinking alone can’t solve serious problems. If stress is affecting your health, please reach out to a professional.
      </p>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.title ?? ''}>
        {open && <LessonPlayer lesson={open} onDone={() => setOpen(null)} />}
      </Modal>
      <Modal open={walk} onClose={() => setWalk(false)} title="Stress-enhancing mindset">
        {walk && <MindsetWalkthrough onClose={() => setWalk(false)} />}
      </Modal>
    </div>
  );
}
