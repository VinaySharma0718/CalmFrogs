import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Lock, Trash2, Shuffle, ArrowLeft, Search, Pin, PinOff, StickyNote, NotebookPen, Save, Lightbulb } from 'lucide-react';
import { PageHeader, Card, Button, Input, Textarea, Segmented, Modal, ConfirmDialog, EmptyState, IconButton, cn } from '../components/ui';
import { useStore } from '../lib/store';
import { useToast } from '../components/Toast';
import { JOURNAL_PROMPTS, MOODS } from '../data/options';
import type { JournalEntry, MoodKey, Note } from '../lib/types';
import { todayISO, formatDate } from '../lib/date';

type Tab = 'journal' | 'notes';

interface Draft { id?: string; date: string; title: string; body: string; mood?: MoodKey; prompt?: string }
const blank = (prompt?: string): Draft => ({ date: todayISO(), title: '', body: '', prompt });

function JournalTab() {
  const { state, saveJournal, deleteJournal } = useStore();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [dirty, setDirty] = useState(false);
  const [q, setQ] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);
  const [showPrompts, setShowPrompts] = useState(false);

  useEffect(() => {
    if (params.get('new')) {
      setDraft(blank(params.get('prompt') ?? undefined));
      setDirty(false);
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const entries = useMemo(() => {
    const s = q.toLowerCase();
    return [...state.journal]
      .filter((e) => !s || `${e.title} ${e.body} ${e.prompt ?? ''}`.toLowerCase().includes(s))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [state.journal, q]);

  const upd = (p: Partial<Draft>) => { setDraft((d) => (d ? { ...d, ...p } : d)); setDirty(true); };
  const open = (e: JournalEntry) => { setDraft({ id: e.id, date: e.date, title: e.title, body: e.body, mood: e.mood, prompt: e.prompt }); setDirty(false); };
  const save = () => {
    if (!draft) return;
    if (!draft.body.trim()) { toast('Write a little something before saving.', 'error'); return; }
    const saved = saveJournal({ ...draft, body: draft.body });
    setDraft({ ...draft, id: saved.id });
    setDirty(false);
    toast('Saved privately to this device.');
  };
  const shuffle = () => {
    const opts = JOURNAL_PROMPTS.filter((p) => p !== draft?.prompt);
    upd({ prompt: opts[Math.floor(Math.random() * opts.length)] });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && draft) { e.preventDefault(); save(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const words = draft?.body.trim() ? draft.body.trim().split(/\s+/).length : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className={cn('space-y-3', draft && 'hidden lg:block')}>
        <Button className="w-full" onClick={() => { setDraft(blank()); setDirty(false); }} icon={<Plus className="h-4 w-4" />}>New entry</Button>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <Input className="!pl-9" placeholder="Search entries" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search journal entries" />
        </div>
        {entries.length === 0 ? (
          <EmptyState icon={<NotebookPen className="h-6 w-6" />} title={q ? 'No matches' : 'Your journal is empty'} body={q ? 'Try another word.' : 'Writing for even 3 minutes can help untangle a stressful day. No pressure, no rules.'} />
        ) : (
          <ul className="space-y-2" aria-label="Journal entries">
            {entries.map((e) => (
              <li key={e.id}>
                <button onClick={() => open(e)} className={cn('w-full rounded-2xl border p-3 text-left transition focus-ring', draft?.id === e.id ? 'border-frog-500 bg-frog-50 dark:bg-frog-800/50' : 'border-frog-100 bg-white hover:border-frog-300 dark:border-frog-800 dark:bg-[#231436]')}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-frog-500">{formatDate(e.date, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                    {e.mood && <span aria-label={`Mood: ${e.mood}`}>{MOODS.find((m) => m.id === e.mood)?.emoji}</span>}
                  </div>
                  <p className="mt-1 truncate font-semibold text-frog-900 dark:text-white">{e.title || e.prompt || 'Untitled entry'}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-frog-300">{e.body}</p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={cn(!draft && 'hidden lg:block')}>
        {!draft ? (
          <Card className="flex h-full min-h-[420px] flex-col items-center justify-center p-8 text-center">
            <NotebookPen className="h-10 w-10 text-frog-300" />
            <p className="mt-3 font-display text-lg font-bold text-frog-900 dark:text-white">A quiet place for your thoughts</p>
            <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-frog-300">Pick an entry, or start a new one. Prompts are optional — you can just write.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {JOURNAL_PROMPTS.slice(0, 3).map((p) => (
                <button key={p} onClick={() => { setDraft(blank(p)); setDirty(false); }} className="rounded-full border border-frog-200 px-3 py-1.5 text-xs font-medium text-frog-700 hover:bg-frog-50 focus-ring dark:border-frog-700 dark:text-frog-200">{p}</button>
              ))}
            </div>
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-frog-100 bg-frog-50/60 px-4 py-3 dark:border-frog-800 dark:bg-frog-900/30">
              <div className="flex items-center gap-2">
                <IconButton label="Back to entries" className="lg:hidden" onClick={() => setDraft(null)}><ArrowLeft className="h-4 w-4" /></IconButton>
                <input type="date" value={draft.date} max={todayISO()} onChange={(e) => upd({ date: e.target.value || todayISO() })} aria-label="Entry date"
                  className="rounded-lg border border-frog-200 bg-white px-2 py-1 text-sm dark:bg-frog-900/40 dark:border-frog-700 dark:text-white" />
                <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-frog-300"><Lock className="h-3 w-3" />Private</span>
              </div>
              <div className="flex items-center gap-1">
                {draft.id && <IconButton label="Delete entry" onClick={() => setConfirm(draft.id!)}><Trash2 className="h-4 w-4" /></IconButton>}
                <Button size="sm" onClick={save} icon={<Save className="h-4 w-4" />}>{dirty || !draft.id ? 'Save' : 'Saved'}</Button>
              </div>
            </div>
            <div className="space-y-4 p-4 sm:p-6">
              {draft.prompt ? (
                <div className="flex items-start justify-between gap-3 rounded-2xl bg-gradient-to-r from-frog-100 to-frog-50 p-4 dark:from-frog-800/60 dark:to-frog-900/40">
                  <p className="font-display text-lg font-bold leading-snug text-frog-800 dark:text-frog-100">{draft.prompt}</p>
                  <div className="flex shrink-0 gap-1">
                    <IconButton label="Different prompt" onClick={shuffle}><Shuffle className="h-4 w-4" /></IconButton>
                    <Button size="sm" variant="ghost" onClick={() => upd({ prompt: undefined })}>Remove</Button>
                  </div>
                </div>
              ) : (
                <div>
                  <Button size="sm" variant="soft" onClick={() => setShowPrompts(!showPrompts)} icon={<Lightbulb className="h-4 w-4" />}>Need a prompt?</Button>
                  {showPrompts && (
                    <div className="mt-3 flex flex-wrap gap-2 animate-fade-up">
                      {JOURNAL_PROMPTS.map((p) => (
                        <button key={p} onClick={() => { upd({ prompt: p }); setShowPrompts(false); }} className="rounded-full border border-frog-200 px-3 py-1.5 text-xs font-medium text-frog-700 hover:bg-frog-50 focus-ring dark:border-frog-700 dark:text-frog-200">{p}</button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <Input value={draft.title} onChange={(e) => upd({ title: e.target.value })} placeholder="Title (optional)" aria-label="Entry title" maxLength={100}
                className="!border-transparent !bg-transparent !px-0 font-display !text-xl font-bold focus:!ring-0" />
              <Textarea data-autofocus value={draft.body} onChange={(e) => upd({ body: e.target.value })} rows={12} aria-label="Journal entry"
                placeholder="Start anywhere. Nobody else will read this." className="!border-transparent !bg-transparent !px-0 text-base focus:!ring-0" autoFocus />
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-frog-100 pt-4 dark:border-frog-800">
                <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Mood (optional)">
                  <span className="mr-1 text-xs font-semibold text-slate-500">Mood:</span>
                  {MOODS.map((m) => (
                    <button key={m.id} role="radio" aria-checked={draft.mood === m.id} aria-label={m.label} title={m.label} onClick={() => upd({ mood: draft.mood === m.id ? undefined : m.id })}
                      className={cn('flex h-9 w-9 items-center justify-center rounded-full text-lg transition focus-ring', draft.mood === m.id ? 'bg-frog-200 ring-2 ring-frog-500 dark:bg-frog-700' : 'hover:bg-frog-100 dark:hover:bg-frog-800')}>
                      {m.emoji}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-slate-400">{words} words · Ctrl/⌘+S to save</span>
              </div>
            </div>
          </Card>
        )}
      </div>

      <ConfirmDialog open={!!confirm} title="Delete this entry?" body="This journal entry will be permanently removed from this device."
        onCancel={() => setConfirm(null)} onConfirm={() => { if (confirm) deleteJournal(confirm); setConfirm(null); setDraft(null); toast('Entry deleted.', 'info'); }} />
    </div>
  );
}

const NOTE_COLORS: Record<Note['color'], string> = {
  lavender: 'bg-frog-100 border-frog-200 dark:bg-frog-800/50 dark:border-frog-700',
  green: 'bg-lily-100 border-lily-200 dark:bg-lily-700/20 dark:border-lily-700/40',
  yellow: 'bg-amber-50 border-amber-100 dark:bg-amber-900/20 dark:border-amber-800/40',
  white: 'bg-white border-frog-100 dark:bg-[#231436] dark:border-frog-800',
};

function NotesTab() {
  const { state, saveNote, deleteNote } = useStore();
  const toast = useToast();
  const [editing, setEditing] = useState<Partial<Note> | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [q, setQ] = useState('');

  const notes = useMemo(() => {
    const s = q.toLowerCase();
    return state.notes
      .filter((n) => !s || `${n.title} ${n.body}`.toLowerCase().includes(s))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [state.notes, q]);

  const save = () => {
    if (!editing) return;
    if (!editing.title?.trim() && !editing.body?.trim()) { toast('Add a title or some text first.', 'error'); return; }
    saveNote(editing);
    setEditing(null);
    toast('Note saved.');
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button onClick={() => setEditing({ color: 'lavender', title: '', body: '' })} icon={<Plus className="h-4 w-4" />}>New note</Button>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <Input className="!w-56 !pl-9" placeholder="Search notes" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search notes" />
        </div>
      </div>
      {notes.length === 0 ? (
        <EmptyState icon={<StickyNote className="h-6 w-6" />} title={q ? 'No matches' : 'Clear your head'} body={q ? 'Try another word.' : 'Brain-dump to-dos, ideas, or anything taking up space in your mind.'} action={!q && <Button onClick={() => setEditing({ color: 'lavender', title: '', body: '' })}>Start a note</Button>} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {notes.map((n) => (
            <div key={n.id} className={cn('group relative flex min-h-[150px] flex-col rounded-2xl border p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift', NOTE_COLORS[n.color])}>
              <button onClick={() => setEditing(n)} className="flex-1 rounded-lg text-left focus-ring">
                <p className="pr-8 font-semibold text-frog-900 dark:text-white">{n.title || 'Untitled'}</p>
                <p className="mt-2 line-clamp-6 whitespace-pre-wrap text-sm text-slate-600 dark:text-frog-200">{n.body}</p>
              </button>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">{new Date(n.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                <div className="flex gap-0.5">
                  <IconButton className="h-8 w-8" label={n.pinned ? 'Unpin note' : 'Pin note'} onClick={() => saveNote({ id: n.id, pinned: !n.pinned })}>{n.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}</IconButton>
                  <IconButton className="h-8 w-8" label="Delete note" onClick={() => setConfirm(n.id)}><Trash2 className="h-4 w-4" /></IconButton>
                </div>
              </div>
              {n.pinned && <Pin className="absolute right-3 top-3 h-4 w-4 text-frog-500" aria-label="Pinned" />}
            </div>
          ))}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Edit note' : 'New note'}
        footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Save note</Button></>}>
        {editing && (
          <div className="space-y-3">
            <Input data-autofocus value={editing.title ?? ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} placeholder="Title" aria-label="Note title" maxLength={100} />
            <Textarea value={editing.body ?? ''} onChange={(e) => setEditing({ ...editing, body: e.target.value })} rows={10} placeholder="Write freely — lists, ideas, reminders…" aria-label="Note text" />
            <div className="flex items-center gap-2" role="radiogroup" aria-label="Note color">
              <span className="text-xs font-semibold text-slate-500">Color:</span>
              {(Object.keys(NOTE_COLORS) as Note['color'][]).map((c) => (
                <button key={c} role="radio" aria-checked={editing.color === c} aria-label={c} onClick={() => setEditing({ ...editing, color: c })}
                  className={cn('h-7 w-7 rounded-full border-2 focus-ring', NOTE_COLORS[c], editing.color === c ? '!border-frog-600' : '')} />
              ))}
            </div>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!confirm} title="Delete note?" body="This note will be permanently removed from this device."
        onCancel={() => setConfirm(null)} onConfirm={() => { if (confirm) deleteNote(confirm); setConfirm(null); toast('Note deleted.', 'info'); }} />
    </div>
  );
}

export default function Journal() {
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>(params.get('tab') === 'notes' ? 'notes' : 'journal');
  return (
    <div>
      <PageHeader eyebrow="Reflect" title="Journal & notes" subtitle="Get it out of your head and onto the page. Everything here stays on your device and is never sent to AI or any server."
        action={<Segmented label="Journal or notes" value={tab} onChange={setTab} options={[{ value: 'journal', label: <><NotebookPen className="h-4 w-4" />Journal</> }, { value: 'notes', label: <><StickyNote className="h-4 w-4" />Notes</> }]} />} />
      {tab === 'journal' ? <JournalTab /> : <NotesTab />}
    </div>
  );
}
