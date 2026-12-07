import type { MusicKind, MusicSource } from './types';
import { uid } from './date';

export const MUSIC_KINDS: Record<MusicKind, { label: string; color: string; height: number }> = {
  spotify: { label: 'Spotify', color: '#1DB954', height: 152 },
  apple: { label: 'Apple Music', color: '#FA2D48', height: 175 },
  youtube: { label: 'YouTube', color: '#FF0033', height: 180 },
  soundcloud: { label: 'SoundCloud', color: '#FF5500', height: 166 },
};

/**
 * Presets checked by embedding them in Chrome (Dec 2026).
 * Note: YouTube live streams get new IDs when they restart, so prefer regular videos/playlists.
 */
export const MUSIC_PRESETS: { title: string; url: string; vibe: string }[] = [
  { title: '1 A.M Study Session', url: 'https://www.youtube.com/watch?v=lTRiuFIWV54', vibe: 'Lofi Girl · YouTube' },
  { title: 'lofi beats', url: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn', vibe: 'Spotify playlist' },
  { title: 'Deep Focus', url: 'https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ', vibe: 'Spotify playlist' },
  { title: 'Peaceful Piano', url: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO', vibe: 'Spotify playlist' },
  { title: 'chill lofi study beats', url: 'https://open.spotify.com/playlist/37i9dQZF1DX8Uebhn9wzrS', vibe: 'Spotify playlist' },
  { title: 'synthwave radio', url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY', vibe: 'Lofi Girl · live' },
];

/** Turn a share link from Spotify, Apple Music, YouTube or SoundCloud into an embeddable player. */
export function parseMusicLink(raw: string, title?: string): MusicSource | null {
  const input = raw.trim();
  if (!input) return null;

  // spotify:playlist:ID URIs
  const uri = input.match(/^spotify:(track|album|playlist|episode|show|artist):([A-Za-z0-9]+)$/);
  if (uri) return make('spotify', input, `https://open.spotify.com/embed/${uri[1]}/${uri[2]}`, title);

  let u: URL;
  try {
    u = new URL(input.startsWith('http') ? input : `https://${input}`);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, '');

  if (host === 'open.spotify.com') {
    const m = u.pathname.match(/^\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/);
    if (m) return make('spotify', input, `https://open.spotify.com/embed/${m[1]}/${m[2]}`, title);
    return null;
  }

  if (host === 'music.apple.com' || host === 'embed.music.apple.com') {
    if (!/\/(album|playlist|song|station)\//.test(u.pathname)) return null;
    return make('apple', input, `https://embed.music.apple.com${u.pathname}${u.search}`, title);
  }

  if (host === 'youtube.com' || host === 'youtu.be' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
    const list = u.searchParams.get('list');
    let id: string | null = null;
    if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
    else if (u.searchParams.get('v')) id = u.searchParams.get('v');
    else {
      const m = u.pathname.match(/^\/(?:embed|live|shorts|v)\/([A-Za-z0-9_-]{6,})/);
      if (m) id = m[1];
    }
    if (id && /^[A-Za-z0-9_-]{6,}$/.test(id)) {
      return make('youtube', input, `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${list ? `&list=${encodeURIComponent(list)}` : ''}`, title);
    }
    if (list) return make('youtube', input, `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}&autoplay=1`, title);
    return null;
  }

  if (host === 'soundcloud.com' || host === 'on.soundcloud.com') {
    return make('soundcloud', input, `https://w.soundcloud.com/player/?url=${encodeURIComponent(u.href)}&auto_play=true&visual=false&hide_related=true`, title);
  }
  return null;
}

function make(kind: MusicKind, url: string, embedUrl: string, title?: string): MusicSource {
  return { id: uid(), kind, url, embedUrl, title: title?.trim() || `${MUSIC_KINDS[kind].label} music` };
}
