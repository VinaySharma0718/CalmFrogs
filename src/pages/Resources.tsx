import { useState } from 'react';
import { ExternalLink, Phone, HeartHandshake, Users, UserPlus, Trash2, Sparkles, Info, Plus, Quote } from 'lucide-react';
import { PageHeader, Card, CardHeader, Button, Input, Field, Modal, EmptyState, IconButton, Badge, Segmented, cn } from '../components/ui';
import { useStore } from '../lib/store';
import { useToast } from '../components/Toast';
import { SUPPORT, CONNECT, SOCIAL_IDEAS, LAST_VERIFIED, type Resource } from '../data/resources';
import type { WallNote } from '../lib/types';

function ResourceCard({ r }: { r: Resource }) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-display font-bold text-frog-900 dark:text-white">{r.name}</h3>
        <Badge tone="purple" className="shrink-0">{r.tag}</Badge>
      </div>
      <p className="mt-2 flex-1 text-sm text-slate-600 dark:text-frog-200">{r.description}</p>
      {r.phones && (
        <div className="mt-3 flex flex-wrap gap-2">
          {r.phones.map((p) => (
            <a key={p.number} href={`tel:${p.number.replace(/\D/g, '')}`} className="inline-flex items-center gap-1.5 rounded-lg bg-frog-50 px-2.5 py-1.5 text-xs font-semibold text-frog-700 hover:bg-frog-100 focus-ring dark:bg-frog-900/40 dark:text-frog-200">
              <Phone className="h-3 w-3" aria-hidden />{p.label}: {p.number}
            </a>
          ))}
        </div>
      )}
      <a href={r.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-frog-600 hover:underline focus-ring rounded dark:text-frog-300">
        Visit official site <ExternalLink className="h-3.5 w-3.5" aria-hidden /><span className="sr-only">(opens in new tab)</span>
      </a>
    </Card>
  );
}

const WALL_KINDS: { id: WallNote['kind']; label: string; color: string }[] = [
  { id: 'value', label: 'My value / why', color: 'bg-frog-100 dark:bg-frog-800/60' },
  { id: 'encouragement', label: 'Encouragement', color: 'bg-lily-100 dark:bg-lily-700/20' },
  { id: 'win', label: 'Small win', color: 'bg-amber-50 dark:bg-amber-900/20' },
];

export default function Resources() {
  const { state, addPartner, removePartner, addWall, removeWall } = useStore();
  const toast = useToast();
  const [pOpen, setPOpen] = useState(false);
  const [p, setP] = useState({ name: '', focus: '', cadence: '' });
  const [pErr, setPErr] = useState('');
  const [wallText, setWallText] = useState('');
  const [wallKind, setWallKind] = useState<WallNote['kind']>('encouragement');

  const savePartner = () => {
    if (!p.name.trim()) { setPErr('Add a name (first name is fine).'); return; }
    addPartner({ name: p.name.trim(), focus: p.focus.trim(), cadence: p.cadence.trim() });
    setP({ name: '', focus: '', cadence: '' }); setPErr(''); setPOpen(false);
    toast('Accountability partner added. Now send them a text! 📱');
  };

  return (
    <div className="space-y-10">
      <PageHeader eyebrow="Connect" title="Campus resources & connection" subtitle="Real people and real places at TCU. Calm Frogs will never replace them with an AI chat." />

      <section aria-labelledby="now-h" className="rounded-3xl border border-frog-200 bg-gradient-to-br from-frog-50 to-white p-5 dark:border-frog-700 dark:from-frog-900/60 dark:to-[#1e1130] sm:p-6">
        <h2 id="now-h" className="flex items-center gap-2 font-display text-lg font-bold text-frog-900 dark:text-white"><HeartHandshake className="h-5 w-5 text-frog-500" />Need to talk to someone now?</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <a href="tel:8172577233" className="rounded-2xl bg-frog-600 p-4 text-white shadow-soft transition hover:bg-frog-700 focus-ring">
            <p className="text-xs font-bold uppercase tracking-wide text-frog-200">TCU Counseling · 24/7</p>
            <p className="mt-1 font-display text-xl font-extrabold">817-257-7233</p>
            <p className="text-xs text-frog-100">817-257-SAFE</p>
          </a>
          <a href="tel:988" className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-frog-100 transition hover:ring-frog-300 focus-ring dark:bg-[#231436] dark:ring-frog-800">
            <p className="text-xs font-bold uppercase tracking-wide text-frog-500">988 Suicide & Crisis Lifeline</p>
            <p className="mt-1 font-display text-xl font-extrabold text-frog-900 dark:text-white">Call or text 988</p>
            <p className="text-xs text-slate-500">Free, confidential, 24/7</p>
          </a>
          <a href="tel:8172577777" className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-frog-100 transition hover:ring-frog-300 focus-ring dark:bg-[#231436] dark:ring-frog-800">
            <p className="text-xs font-bold uppercase tracking-wide text-rose-500">Emergency</p>
            <p className="mt-1 font-display text-xl font-extrabold text-frog-900 dark:text-white">911</p>
            <p className="text-xs text-slate-500">TCU Police: 817-257-7777</p>
          </a>
        </div>
      </section>

      <section aria-labelledby="support-h">
        <h2 id="support-h" className="mb-4 font-display text-xl font-bold text-frog-900 dark:text-white">Student support</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{SUPPORT.map((r) => <ResourceCard key={r.name} r={r} />)}</div>
      </section>

      <section aria-labelledby="connect-h">
        <h2 id="connect-h" className="font-display text-xl font-bold text-frog-900 dark:text-white">Get involved & socialize</h2>
        <p className="mb-4 text-sm text-slate-500 dark:text-frog-300">Connection is one of the best stress buffers there is. Start small.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{CONNECT.map((r) => <ResourceCard key={r.name} r={r} />)}</div>
        <Card className="mt-4 flex items-start gap-3 border-dashed p-4">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-frog-500" />
          <p className="text-sm text-slate-600 dark:text-frog-200">
            <b>This week’s events:</b> Calm Frogs doesn’t pull a live event feed yet. <span className="rounded bg-amber-50 px-1 text-amber-700 dark:bg-amber-900/30 dark:text-amber-200">Placeholder</span> — check <a className="font-semibold text-frog-600 underline dark:text-frog-300" href="https://studentactivities.tcu.edu/" target="_blank" rel="noopener noreferrer">Student Activities</a> and <a className="font-semibold text-frog-600 underline dark:text-frog-300" href="https://campusrec.tcu.edu/" target="_blank" rel="noopener noreferrer">Campus Rec</a> for current events.
          </p>
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <CardHeader title="Accountability partners" icon={<UserPlus className="h-4 w-4" />} subtitle="A friend who checks in on your goals — and you on theirs."
            action={<Button size="sm" onClick={() => setPOpen(true)} icon={<Plus className="h-4 w-4" />}>Add</Button>} />
          {state.partners.length === 0 ? (
            <EmptyState icon={<Users className="h-6 w-6" />} title="No partners yet" body="Ask a classmate, roommate or friend. Agree on one goal and a weekly check-in time." />
          ) : (
            <ul className="space-y-2">
              {state.partners.map((x) => (
                <li key={x.id} className="flex items-center gap-3 rounded-xl border border-frog-100 p-3 dark:border-frog-800">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-frog-600 font-bold text-white">{x.name[0]?.toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-frog-900 dark:text-white">{x.name}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-frog-300">{[x.focus, x.cadence].filter(Boolean).join(' · ') || 'No details yet'}</p>
                  </div>
                  <IconButton label={`Remove ${x.name}`} onClick={() => removePartner(x.id)}><Trash2 className="h-4 w-4" /></IconButton>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 rounded-xl bg-frog-50 p-3 text-xs text-slate-600 dark:bg-frog-900/40 dark:text-frog-200">
            <p className="font-semibold text-frog-800 dark:text-frog-100">Ways to find one</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              <li>Ask someone from class to be study partners before the next exam</li>
              <li>Join a club or rec team with regular meetups</li>
              <li>Pair with a roommate on a shared goal (sleep by midnight, gym twice a week)</li>
            </ul>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">Partners are saved on your device only — Calm Frogs doesn’t contact anyone.</p>
        </Card>

        <Card className="p-5 sm:p-6">
          <CardHeader title="Social ideas" icon={<Sparkles className="h-4 w-4" />} subtitle="Low-pressure ways to swap a scroll for real connection." />
          <ul className="grid gap-2 sm:grid-cols-2">
            {SOCIAL_IDEAS.map((s) => (
              <li key={s.title} className="rounded-xl border border-frog-100 p-3 dark:border-frog-800">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-frog-900 dark:text-white">{s.title}</p>
                  <span className="text-[11px] font-bold text-frog-500">~{s.minutes}m</span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-frog-300">{s.body}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <section aria-labelledby="wall-h">
        <Card className="p-5 sm:p-6">
          <CardHeader title={<span id="wall-h">Encouragement wall</span>} icon={<Quote className="h-4 w-4" />} subtitle="Your values, small wins, and notes to future you. Private to this device." />
          <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); if (!wallText.trim()) return; addWall({ text: wallText.trim(), kind: wallKind }); setWallText(''); toast('Pinned to your wall.'); }}>
            <Segmented label="Note type" value={wallKind} onChange={setWallKind} options={WALL_KINDS.map((k) => ({ value: k.id, label: k.label }))} className="shrink-0 overflow-x-auto" />
            <Input value={wallText} onChange={(e) => setWallText(e.target.value)} placeholder={wallKind === 'value' ? 'e.g. I’m doing this to help my family' : wallKind === 'win' ? 'e.g. Turned in my lab on time' : 'e.g. You’ve done hard things before'} maxLength={140} aria-label="Wall note" />
            <Button type="submit" disabled={!wallText.trim()}>Pin</Button>
          </form>
          {state.wall.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-frog-300">Nothing here yet. Start with your “why” — the reason this semester matters to you.</p>
          ) : (
            <div className="mt-5 columns-1 gap-3 sm:columns-2 lg:columns-3">
              {state.wall.map((w) => (
                <div key={w.id} className={cn('group relative mb-3 break-inside-avoid rounded-2xl p-4', WALL_KINDS.find((k) => k.id === w.kind)?.color)}>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-frog-500">{WALL_KINDS.find((k) => k.id === w.kind)?.label}</p>
                  <p className="mt-1 pr-6 font-medium text-frog-900 dark:text-white">{w.text}</p>
                  <IconButton label="Remove from wall" className="absolute right-2 top-2 h-7 w-7 opacity-50 group-hover:opacity-100" onClick={() => removeWall(w.id)}><Trash2 className="h-3.5 w-3.5" /></IconButton>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>

      <p className="text-xs text-slate-400">Links and phone numbers were checked against official tcu.edu pages in {LAST_VERIFIED}. Calm Frogs is a student project and isn’t affiliated with or endorsed by TCU. Always confirm details on the official sites.</p>

      <Modal open={pOpen} onClose={() => setPOpen(false)} title="Add accountability partner" size="sm"
        footer={<><Button variant="secondary" onClick={() => setPOpen(false)}>Cancel</Button><Button onClick={savePartner}>Add partner</Button></>}>
        <div className="space-y-4">
          <Field label="Name *" htmlFor="p-name" error={pErr}><Input id="p-name" data-autofocus value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} maxLength={40} /></Field>
          <Field label="Shared goal" htmlFor="p-focus"><Input id="p-focus" value={p.focus} onChange={(e) => setP({ ...p, focus: e.target.value })} placeholder="e.g. Gym 2x a week" maxLength={80} /></Field>
          <Field label="When you check in" htmlFor="p-cad"><Input id="p-cad" value={p.cadence} onChange={(e) => setP({ ...p, cadence: e.target.value })} placeholder="e.g. Sunday nights" maxLength={60} /></Field>
        </div>
      </Modal>
    </div>
  );
}
