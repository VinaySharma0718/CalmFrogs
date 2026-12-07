import { useState } from 'react';
import { Music2, X, ChevronDown, ChevronUp, Link2, Trash2, Play, Info } from 'lucide-react';
import { cn } from './ui';
import { useStore } from '../lib/store';
import { MUSIC_KINDS, MUSIC_PRESETS, parseMusicLink } from '../lib/music';
import { musicUi, useDockMode, usePickerOpen } from '../lib/musicUi';
import type { MusicSource } from '../lib/types';
import { useToast } from './Toast';

function KindDot({ kind }: { kind: MusicSource['kind'] }) {
  return <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: MUSIC_KINDS[kind].color }} aria-hidden />;
}

/** Background music from Spotify, Apple Music, YouTube or SoundCloud — persists across pages. */
export function MusicDock() {
  const { state, playMusic, saveMusic, removeMusic } = useStore();
  const mode = useDockMode();
  const picker = usePickerOpen();
  const current = state.music.current;
  const toast = useToast();
  const [link, setLink] = useState('');
  const [err, setErr] = useState('');

  if (mode === 'closed' && !current) return null;

  const play = (m: MusicSource) => {
    playMusic(m);
    saveMusic(m);
    musicUi.closePicker();
    musicUi.set('open');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const m = parseMusicLink(link);
    if (!m) {
      setErr('Paste a share link from Spotify, Apple Music, YouTube or SoundCloud.');
      return;
    }
    setErr('');
    setLink('');
    play(m);
    toast(`Now playing from ${MUSIC_KINDS[m.kind].label}`);
  };

  const stop = () => {
    playMusic(null);
    musicUi.set('closed');
  };

  const showPicker = picker || !current;
  const visible = mode === 'open';

  return (
    <aside
      aria-label="Background music"
      className={cn(
        'fixed bottom-20 right-3 z-40 w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl bg-white shadow-lift ring-1 ring-frog-100 lg:bottom-5 lg:right-5 dark:bg-[#1f1332] dark:ring-frog-800/60',
        mode === 'closed' && 'hidden',
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-2 bg-gradient-to-r from-plum-800 to-frog-700 px-3 py-2 text-white">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15">
          <Music2 className={cn('h-4 w-4', current && 'animate-pulse')} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{current ? current.title : 'Background music'}</p>
          <p className="truncate text-[11px] text-white/70">{current ? MUSIC_KINDS[current.kind].label : 'Spotify · Apple Music · YouTube · SoundCloud'}</p>
        </div>
        {current && (
          <button
            type="button"
            onClick={() => (picker ? musicUi.closePicker() : musicUi.openPicker())}
            className="rounded-lg px-2 py-1 text-xs font-semibold text-white/90 hover:bg-white/10 focus-ring"
          >
            {picker ? 'Player' : 'Change'}
          </button>
        )}
        <button type="button" onClick={() => musicUi.toggle()} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/10 focus-ring" aria-label={visible ? 'Minimize player' : 'Expand player'}>
          {visible ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </button>
        <button type="button" onClick={stop} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/10 focus-ring" aria-label={current ? 'Stop music and close' : 'Close'}>
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Player stays mounted while minimized so audio keeps playing */}
      {current && (
        <div className={cn(!visible || showPicker ? 'h-0 overflow-hidden' : 'p-2')} aria-hidden={!visible || showPicker}>
          <iframe
            key={current.embedUrl}
            title={`${MUSIC_KINDS[current.kind].label} player: ${current.title}`}
            src={current.embedUrl}
            width="100%"
            height={MUSIC_KINDS[current.kind].height}
            className="block rounded-xl border-0"
            allow="autoplay; encrypted-media; clipboard-write; fullscreen; picture-in-picture"
            loading="lazy"
          />
        </div>
      )}

      {visible && showPicker && (
        <div className="max-h-[60vh] space-y-4 overflow-y-auto p-4">
          <form onSubmit={submit} className="space-y-1.5">
            <label htmlFor="music-link" className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-frog-300">Paste a link</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                <input
                  id="music-link"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="open.spotify.com/playlist/…"
                  className="h-10 w-full rounded-xl border border-frog-100 bg-frog-50/60 pl-9 pr-3 text-sm text-frog-900 placeholder:text-slate-400 focus-ring dark:border-frog-800 dark:bg-white/5 dark:text-white"
                  aria-describedby={err ? 'music-err' : undefined}
                  aria-invalid={!!err}
                />
              </div>
              <button type="submit" className="h-10 rounded-xl bg-frog-600 px-4 text-sm font-semibold text-white hover:bg-frog-700 focus-ring">Play</button>
            </div>
            {err && <p id="music-err" className="text-xs font-medium text-rose-600 dark:text-rose-300">{err}</p>}
            <p className="text-[11px] leading-snug text-slate-500 dark:text-frog-300">
              Tracks, albums, playlists, videos and live streams all work. Use “Share → Copy link” in the app.
            </p>
          </form>

          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-frog-300">Study picks</p>
            <ul className="grid grid-cols-2 gap-2">
              {MUSIC_PRESETS.map((p) => {
                const m = parseMusicLink(p.url, p.title)!;
                return (
                  <li key={p.url}>
                    <button
                      type="button"
                      onClick={() => play(m)}
                      className="flex w-full items-start gap-2 rounded-xl bg-frog-50 p-2.5 text-left transition hover:bg-frog-100 focus-ring dark:bg-white/5 dark:hover:bg-white/10"
                    >
                      <KindDot kind={m.kind} />
                      <span className="min-w-0 -mt-0.5">
                        <span className="block truncate text-[13px] font-semibold text-frog-900 dark:text-white">{p.title}</span>
                        <span className="block truncate text-[11px] text-slate-500 dark:text-frog-300">{p.vibe}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {state.music.saved.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-frog-300">Recently played</p>
              <ul className="space-y-1">
                {state.music.saved.map((m) => (
                  <li key={m.id} className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-frog-50 dark:hover:bg-white/5">
                    <KindDot kind={m.kind} />
                    <span className="min-w-0 flex-1 truncate text-sm text-frog-900 dark:text-frog-100">{m.title}</span>
                    <button type="button" onClick={() => play(m)} className="flex h-8 w-8 items-center justify-center rounded-lg text-frog-600 hover:bg-frog-100 focus-ring dark:text-frog-200 dark:hover:bg-white/10" aria-label={`Play ${m.title}`}>
                      <Play className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => removeMusic(m.id)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 focus-ring dark:hover:bg-white/10" aria-label={`Remove ${m.title}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="flex gap-2 rounded-xl bg-lily-100 p-2.5 text-[11px] leading-snug text-lily-700 dark:bg-lily-500/15 dark:text-lily-200">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            Music plays inside the official Spotify, Apple, YouTube or SoundCloud player. Spotify and Apple Music play full songs when you’re signed in to them in this browser (otherwise 30-second previews). Keep volume low — it’s background energy, not a distraction.
          </p>
        </div>
      )}
    </aside>
  );
}
