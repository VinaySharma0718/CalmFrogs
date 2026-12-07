// Vercel serverless function: POST /api/ics { "url": "https://…/feed.ics" }
import type { IncomingMessage, ServerResponse } from 'node:http';
import { fetchIcs } from '../server/icsProxy';

async function readBody(req: IncomingMessage & { body?: unknown }): Promise<unknown> {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) { size += (c as Buffer).length; if (size > 10000) break; chunks.push(c as Buffer); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return {}; }
}

export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  if (req.method !== 'POST') { res.statusCode = 405; res.setHeader('Allow', 'POST'); res.end(); return; }
  const body = (await readBody(req)) as { url?: unknown };
  const out = await fetchIcs(body?.url);
  res.statusCode = out.status;
  res.setHeader('Content-Type', out.contentType);
  res.setHeader('Cache-Control', 'no-store');
  res.end(out.body);
}
