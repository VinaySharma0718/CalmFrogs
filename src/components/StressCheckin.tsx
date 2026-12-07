import { useState } from 'react';
import { Button, Chip, Textarea, cn } from './ui';
import { MoodFace } from './Illustrations';
import { MOODS, STRESS_SCALE, CHECKIN_TAGS } from '../data/options';
import type { MoodKey } from '../lib/types';
import { useStore } from '../lib/store';
import { useToast } from './Toast';
import { todayISO } from '../lib/date';

const RESPONSES: Record<number, string> = {
  1: 'Love that. Enjoy the calm — it’s a good time to get ahead on something small.',
  2: 'Nice and steady. Small progress is still progress.',
  3: 'Busy but manageable. One step at a time.',
  4: 'That’s a lot. You don’t have to finish everything today — try a 2-minute breather.',
  5: 'Thanks for being honest. Let’s slow down for a minute. Quick Relief is one tap away.',
};

export function StressCheckin({ compact = false, onSaved }: { compact?: boolean; onSaved?: (stress: number) => void }) {
  const { addCheckin } = useStore();
  const toast = useToast();
  const [stress, setStress] = useState<number | null>(null);
  const [mood, setMood] = useState<MoodKey | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const showMore = !compact;
  const [date, setDate] = useState(todayISO());

  const save = () => {
    if (!stress) return;
    const m = mood ?? (['great', 'good', 'okay', 'low', 'rough'] as MoodKey[])[stress - 1];
    addCheckin({ stress, mood: m, tags, note: note.trim(), date });
    toast('Check-in saved. ' + (stress >= 4 ? 'Be gentle with yourself today.' : 'Keep it up!'));
    onSaved?.(stress);
    setStress(null); setMood(null); setTags([]); setNote(''); setDate(todayISO());
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-semibold text-frog-900 dark:text-frog-100" id="stress-label">How stressed do you feel right now?</p>
        <div role="radiogroup" aria-labelledby="stress-label" className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {STRESS_SCALE.map((s) => (
            <button
              key={s.value}
              type="button"
              role="radio"
              aria-checked={stress === s.value}
              aria-label={`${s.value} of 5, ${s.label}: ${s.hint}`}
              onClick={() => setStress(s.value)}
              title={s.hint}
              className={cn(
                'group flex flex-col items-center rounded-xl border-2 px-1 py-2.5 transition focus-ring',
                stress === s.value ? 'border-frog-600 bg-frog-600 text-white shadow-soft' : 'border-frog-100 bg-white text-frog-800 hover:border-frog-300 dark:bg-frog-900/30 dark:border-frog-800 dark:text-frog-100',
              )}
            >
              <span className="font-display text-lg font-extrabold">{s.value}</span>
              <span className="text-[10px] sm:text-[11px] font-semibold opacity-80">{s.label}</span>
            </button>
          ))}
        </div>
      </div>

      {stress && (
        <p className="rounded-xl bg-frog-50 p-3 text-sm text-frog-800 animate-fade-up dark:bg-frog-900/40 dark:text-frog-100">{RESPONSES[stress]}</p>
      )}

      {(showMore || stress) && (
        <div className="space-y-4 animate-fade-up">
          <div>
            <p className="mb-2 text-sm font-semibold text-frog-900 dark:text-frog-100" id="mood-label">Mood <span className="font-normal text-slate-400">(optional)</span></p>
            <div role="radiogroup" aria-labelledby="mood-label" className="flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <button key={m.id} type="button" role="radio" aria-checked={mood === m.id} onClick={() => setMood(mood === m.id ? null : m.id)}
                  className={cn('flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition focus-ring', mood === m.id ? 'border-frog-600 bg-frog-100 text-frog-900 dark:bg-frog-700 dark:text-white' : 'border-frog-200 bg-white text-slate-700 hover:border-frog-400 dark:bg-frog-900/30 dark:border-frog-700 dark:text-frog-100')}>
                  <MoodFace mood={m.id} size={22} />{m.label}
                </button>
              ))}
            </div>
          </div>
          {!compact && (
            <>
              <div>
                <p className="mb-2 text-sm font-semibold text-frog-900 dark:text-frog-100">What’s going on? <span className="font-normal text-slate-400">(optional — helps spot patterns)</span></p>
                <div className="flex flex-wrap gap-2">
                  {CHECKIN_TAGS.map((t) => <Chip key={t} selected={tags.includes(t)} onClick={() => setTags((x) => (x.includes(t) ? x.filter((i) => i !== t) : [...x, t]))}>{t}</Chip>)}
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                <Textarea rows={2} placeholder="Anything else? (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} aria-label="Optional note" />
                <div>
                  <label htmlFor="ci-date" className="mb-1 block text-xs font-semibold text-slate-500">Date</label>
                  <input id="ci-date" type="date" max={todayISO()} value={date} onChange={(e) => setDate(e.target.value || todayISO())} className="rounded-xl border border-frog-200 bg-white px-3 py-2 text-sm dark:bg-frog-900/40 dark:border-frog-700 dark:text-white" />
                </div>
              </div>
            </>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        {compact && !showMore && !stress ? <span className="text-xs text-slate-400">Takes 5 seconds.</span> : <span />}
        <Button onClick={save} disabled={!stress}>Save check-in</Button>
      </div>
    </div>
  );
}
