import { describe, expect, it } from 'vitest';
import { MUSIC_PRESETS, parseMusicLink } from '../../src/lib/music';

describe('parseMusicLink', () => {
  it.each([
    ['https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ?si=abc', 'spotify', 'https://open.spotify.com/embed/playlist/37i9dQZF1DWZeKCadgRdKQ'],
    ['https://open.spotify.com/intl-es/track/4uLU6hMCjMI75M1A2tKUQC', 'spotify', 'https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC'],
    ['spotify:album:1DFixLWuPkv3KT3TnV35m3', 'spotify', 'https://open.spotify.com/embed/album/1DFixLWuPkv3KT3TnV35m3'],
    ['open.spotify.com/episode/abc123', 'spotify', 'https://open.spotify.com/embed/episode/abc123'],
    ['https://music.apple.com/us/playlist/pure-focus/pl.abc123', 'apple', 'https://embed.music.apple.com/us/playlist/pure-focus/pl.abc123'],
    ['https://www.youtube.com/watch?v=lTRiuFIWV54', 'youtube', 'https://www.youtube-nocookie.com/embed/lTRiuFIWV54?autoplay=1&rel=0'],
    ['https://youtu.be/lTRiuFIWV54?t=30', 'youtube', 'https://www.youtube-nocookie.com/embed/lTRiuFIWV54?autoplay=1&rel=0'],
    ['https://m.youtube.com/watch?v=lTRiuFIWV54', 'youtube', 'https://www.youtube-nocookie.com/embed/lTRiuFIWV54?autoplay=1&rel=0'],
    ['https://www.youtube.com/live/4xDzrJKXOOY', 'youtube', 'https://www.youtube-nocookie.com/embed/4xDzrJKXOOY?autoplay=1&rel=0'],
    ['https://youtube.com/shorts/abcdefghijk', 'youtube', 'https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1&rel=0'],
    ['https://www.youtube.com/playlist?list=PL123abc', 'youtube', 'https://www.youtube-nocookie.com/embed/videoseries?list=PL123abc&autoplay=1'],
    ['https://music.youtube.com/watch?v=lTRiuFIWV54&list=RD1', 'youtube', 'https://www.youtube-nocookie.com/embed/lTRiuFIWV54?autoplay=1&rel=0&list=RD1'],
  ])('%s', (link, kind, embed) => {
    const m = parseMusicLink(link)!;
    expect(m).not.toBeNull();
    expect(m.kind).toBe(kind);
    expect(m.embedUrl).toBe(embed);
    expect(m.url).toBe(link);
  });

  it('wraps SoundCloud links in the widget player', () => {
    const m = parseMusicLink('https://soundcloud.com/lofi-girl/sets/study')!;
    expect(m.kind).toBe('soundcloud');
    const u = new URL(m.embedUrl);
    expect(u.hostname).toBe('w.soundcloud.com');
    expect(u.searchParams.get('url')).toBe('https://soundcloud.com/lofi-girl/sets/study');
  });

  it.each(['', '   ', 'not a music link', 'https://example.com/song', 'https://open.spotify.com/', 'https://music.apple.com/us/browse', 'https://www.youtube.com/'])(
    'rejects %j',
    (link) => {
      expect(parseMusicLink(link)).toBeNull();
    },
  );

  it('uses a custom title or a friendly default', () => {
    expect(parseMusicLink('https://youtu.be/lTRiuFIWV54', '  Study  ')!.title).toBe('Study');
    expect(parseMusicLink('https://youtu.be/lTRiuFIWV54')!.title).toBe('YouTube music');
  });

  it('gives every preset a working embed', () => {
    expect(MUSIC_PRESETS.length).toBeGreaterThanOrEqual(4);
    for (const p of MUSIC_PRESETS) {
      const m = parseMusicLink(p.url, p.title);
      expect(m, p.title).not.toBeNull();
      expect(m!.embedUrl.startsWith('https://')).toBe(true);
    }
  });
});
