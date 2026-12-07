// Netlify function: POST /api/ics { "url": "https://…/feed.ics" }
import { fetchIcs } from '../../server/icsProxy';

export default async (req: Request) => {
  if (req.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  let url: unknown;
  try { url = ((await req.json()) as { url?: unknown }).url; } catch { url = undefined; }
  const out = await fetchIcs(url);
  return new Response(out.body, { status: out.status, headers: { 'Content-Type': out.contentType, 'Cache-Control': 'no-store' } });
};

export const config = { path: '/api/ics' };
