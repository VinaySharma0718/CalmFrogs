import { defineConfig, type Plugin, type Connect } from 'vite';
import react from '@vitejs/plugin-react';
import { fetchIcs } from './server/icsProxy';

/** Serves POST /api/ics during `npm run dev` and `npm run preview` (same logic as the Vercel/Netlify functions). */
function icsProxy(): Plugin {
  const handler: Connect.NextHandleFunction = (req, res, next) => {
    if (!req.url?.startsWith('/api/ics')) return next();
    if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
    let raw = '';
    req.on('data', (c) => { if (raw.length < 10000) raw += c; });
    req.on('end', async () => {
      let url: unknown;
      try { url = JSON.parse(raw).url; } catch { url = undefined; }
      const out = await fetchIcs(url);
      res.statusCode = out.status;
      res.setHeader('Content-Type', out.contentType);
      res.setHeader('Cache-Control', 'no-store');
      res.end(out.body);
    });
  };
  return {
    name: 'calm-frogs-ics-proxy',
    configureServer(server) { server.middlewares.use(handler); },
    configurePreviewServer(server) { server.middlewares.use(handler); },
  };
}

export default defineConfig({
  plugins: [react(), icsProxy()],
  server: { port: 5173 },
});
