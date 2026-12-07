import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ListChecks, Timer, NotebookPen, LineChart, LifeBuoy, GraduationCap, Zap, Moon, Clock, BookOpen, ShieldCheck } from 'lucide-react';
import { Frog, FrogMark } from '../components/Frog';
import { Button } from '../components/ui';
import { useStore } from '../lib/store';

const features = [
  { icon: ListChecks, title: 'Deadlines & breakdowns', body: 'Turn a scary assignment into small steps spread across your week.' },
  { icon: Timer, title: 'One-click focus timer', body: 'Pomodoro, 50-minute deep work, or custom — with calm ambient sound.' },
  { icon: NotebookPen, title: 'Guided journaling', body: 'Private prompts that help you get thoughts out of your head.' },
  { icon: LineChart, title: 'Stress patterns', body: 'Quick check-ins, trends and a heatmap so you can see what helps.' },
  { icon: LifeBuoy, title: 'Quick relief', body: 'Breathing, grounding and micro-breaks — all under 5 minutes.' },
  { icon: GraduationCap, title: 'Stress-enhancing mindset', body: 'Short lessons on using stress as energy instead of fighting it.' },
];

const stats = [
  { icon: Clock, value: '63.4%', label: 'of students we surveyed have 30 minutes or less a day for stress relief' },
  { icon: Moon, value: '95.8%', label: 'said stress has disrupted their sleep' },
  { icon: BookOpen, value: '73.2%', label: 'named exams as a top stressor (assignments: 67.6%)' },
  { icon: ListChecks, value: '71.8%', label: 'wanted task deadlines and breakdowns most' },
];

export default function Landing() {
  const { state, loadDemo } = useStore();
  const nav = useNavigate();
  const onboarded = state.profile?.onboarded;

  return (
    <div className="min-h-screen overflow-x-hidden bg-pond">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 rounded-xl focus-ring">
          <FrogMark size={40} />
          <span className="font-display text-xl font-extrabold tracking-tight text-frog-800 dark:text-white">Calm Frogs</span>
        </Link>
        <nav className="flex items-center gap-2">
          <a href="#learn" className="hidden sm:inline-flex rounded-lg px-3 py-2 text-sm font-semibold text-frog-700 hover:bg-frog-100 focus-ring dark:text-frog-200">Why stress?</a>
          <a href="#features" className="hidden sm:inline-flex rounded-lg px-3 py-2 text-sm font-semibold text-frog-700 hover:bg-frog-100 focus-ring dark:text-frog-200">Features</a>
          <Button size="sm" onClick={() => nav(onboarded ? '/app' : '/onboarding')}>{onboarded ? 'Open app' : 'Get started'}</Button>
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-8 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pt-14">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-frog-700 shadow-soft dark:bg-frog-900/60 dark:text-frog-200">
            <Zap className="h-3.5 w-3.5 text-lily-500" /> Built with TCU students, for college students
          </span>
          <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-frog-900 sm:text-5xl lg:text-6xl dark:text-white">
            Don’t fight your stress.<br />
            <span className="bg-gradient-to-r from-frog-600 to-frog-400 bg-clip-text text-transparent">Learn to redirect it.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600 dark:text-frog-200">
            Calm Frogs helps you understand your stress, organize your responsibilities, and find healthier ways to manage college life.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" onClick={() => nav(onboarded ? '/app' : '/onboarding')} icon={<ArrowRight className="h-5 w-5 order-last" />}>
              {onboarded ? 'Go to my dashboard' : 'Get started — it’s free'}
            </Button>
            <Button size="lg" variant="secondary" onClick={() => document.getElementById('learn')?.scrollIntoView({ behavior: 'smooth' })}>
              Learn about stress
            </Button>
          </div>
          {!onboarded && <button
            onClick={() => { loadDemo('Alex'); nav('/app'); }}
            className="mt-4 text-sm font-semibold text-frog-600 underline-offset-4 hover:underline focus-ring rounded dark:text-frog-300"
          >
            Or explore with sample data →
          </button>}
        </div>

        <div className="relative mx-auto flex aspect-square w-full max-w-md items-center justify-center">
          <div className="absolute inset-6 rounded-full bg-frog-200/60 animate-ripple dark:bg-frog-400/20" />
          <div className="absolute inset-10 rounded-full bg-gradient-to-br from-frog-100 to-lily-100 dark:from-frog-200 dark:to-lily-200" />
          <Frog size={320} className="relative animate-float drop-shadow-xl" />
          <div className="absolute left-0 top-16 hidden rounded-2xl bg-white px-4 py-3 text-sm shadow-lift sm:block dark:bg-[#231436]">
            <p className="font-bold text-frog-800 dark:text-white">Research paper</p>
            <p className="text-xs text-slate-500 dark:text-frog-300">3 of 7 steps done · due Fri</p>
            <div className="mt-2 h-1.5 w-36 rounded-full bg-frog-100"><div className="h-full w-[43%] rounded-full bg-frog-600" /></div>
          </div>
          <div className="absolute bottom-14 right-0 hidden rounded-2xl bg-white px-4 py-3 text-sm shadow-lift sm:block dark:bg-[#231436]">
            <p className="font-bold text-frog-800 dark:text-white">“Small progress is still progress.”</p>
          </div>
        </div>
      </section>

      <section id="learn" className="border-y border-frog-100 bg-white/70 py-16 dark:border-frog-800/60 dark:bg-[#1a0f29]/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-lily-700 dark:text-lily-300">The big idea</p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-frog-900 dark:text-white">Stress is energy you can use.</h2>
            <p className="mt-4 leading-relaxed text-slate-600 dark:text-frog-200">
              Stress is a normal response that shows up when something matters to you. In the right amount it sharpens focus and pushes you to prepare. Research on “stress mindsets” suggests that how you <em>interpret</em> stress can change how it affects you.
            </p>
            <p className="mt-3 leading-relaxed text-slate-600 dark:text-frog-200">
              Calm Frogs won’t try to make your stress disappear. It helps you notice it, organize what’s causing it, and point that energy somewhere useful — and rest when you need to.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-frog-50 p-4 dark:bg-frog-900/40">
                <p className="text-sm font-bold text-frog-800 dark:text-frog-100">Instead of…</p>
                <p className="mt-1 text-sm italic text-slate-600 dark:text-frog-300">“I’m stressed because I’m going to fail.”</p>
              </div>
              <div className="rounded-2xl bg-lily-100 p-4 dark:bg-lily-700/20">
                <p className="text-sm font-bold text-lily-700 dark:text-lily-200">Try…</p>
                <p className="mt-1 text-sm italic text-slate-700 dark:text-lily-100">“I’m stressed because this matters to me. I can use this energy to prepare.”</p>
              </div>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-frog-500">What our student survey found</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {stats.map((s) => (
                <div key={s.value} className="rounded-2xl border border-frog-100 bg-white p-5 shadow-soft dark:border-frog-800 dark:bg-[#231436]">
                  <s.icon className="h-5 w-5 text-frog-500" aria-hidden />
                  <p className="mt-3 font-display text-3xl font-extrabold text-frog-700 dark:text-frog-200">{s.value}</p>
                  <p className="mt-1 text-sm text-slate-600 dark:text-frog-300">{s.label}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-400">Source: Calm Frogs student survey (design research). Average weekly stress reported: 3.6 / 5.</p>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-frog-900 dark:text-white">Everything fits in under 10 minutes.</h2>
          <p className="mt-3 text-slate-600 dark:text-frog-200">Most students told us they have half an hour or less. So every tool is quick, calm, and built to replace a scroll session — not add another chore.</p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="group rounded-2xl border border-frog-100 bg-white p-6 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift dark:border-frog-800 dark:bg-[#231436]">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-frog-100 text-frog-600 transition group-hover:bg-frog-600 group-hover:text-white dark:bg-frog-800 dark:text-frog-200">
                <f.icon className="h-5 w-5" aria-hidden />
              </div>
              <h3 className="mt-4 font-bold text-frog-900 dark:text-white">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-frog-300">{f.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-center gap-4 rounded-3xl bg-gradient-to-br from-frog-700 to-frog-900 p-10 text-center text-white shadow-lift">
          <Frog size={88} framed />
          <h2 className="font-display text-2xl font-extrabold sm:text-3xl">Ready to take a breath?</h2>
          <p className="max-w-lg text-frog-100">A 2-minute optional check-in personalizes your dashboard. Everything stays private in your browser.</p>
          <Button size="lg" variant="secondary" onClick={() => nav(onboarded ? '/app' : '/onboarding')}>Start with Calm Frogs</Button>
        </div>
      </section>

      <footer className="border-t border-frog-100 py-8 dark:border-frog-800/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:text-frog-300">
          <p className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Calm Frogs is a student wellness & organization tool — not therapy, medical care, or a diagnostic tool.</p>
          <p>Need help now? Call or text <a href="tel:988" className="font-bold underline">988</a> · TCU Counseling 24/7: <a href="tel:8172577233" className="font-bold underline">817-257-7233</a></p>
        </div>
      </footer>
    </div>
  );
}
