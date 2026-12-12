import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';

export function createBacklogServer({ bridgeToken, n8nUrl, store, fetcher = fetch }) {
  const target = new URL(n8nUrl);
  if (!['localhost', '127.0.0.1'].includes(target.hostname) || target.protocol !== 'http:') throw new Error('The n8n upstream must stay local');
  if (!bridgeToken) throw new Error('Missing internal bridge token');
  const expected = Buffer.from(bridgeToken);
  return createServer(async (req, res) => {
    const origin = req.headers.origin;
    const allowed = origin === 'https://busig-inc.github.io' || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin' };
    if (allowed) Object.assign(headers, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' });
    const reply = (status, data) => { res.writeHead(status, headers); res.end(JSON.stringify(data)); };
    if (req.url === '/healthz' && req.method === 'GET') return reply(200, { ok: true, service: 'backlog-sync' });
    if (!['/webhook/backlog-sync', '/internal'].includes(req.url)) return reply(404, { ok: false });
    if (req.url === '/webhook/backlog-sync' && origin && !allowed) return reply(403, { ok: false, code: 'ORIGIN' });
    if (req.method === 'OPTIONS' && req.url === '/webhook/backlog-sync') return reply(200, { ok: true });
    if (req.method !== 'POST') return reply(405, { ok: false });
    if (req.url === '/internal') {
      if (req.headers['cf-ray'] || req.headers['cf-connecting-ip']) return reply(404, { ok: false });
      const supplied = Buffer.from(String(req.headers['x-backlog-bridge'] || ''));
      if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return reply(401, { ok: false });
    }
    try {
      let raw = '';
      for await (const chunk of req) { raw += chunk; if (Buffer.byteLength(raw) > 2_000_000) return reply(413, { ok: false, code: 'TOO_LARGE' }); }
      let body;
      try { body = JSON.parse(raw); } catch { return reply(400, { ok: false, code: 'INVALID' }); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400, { ok: false, code: 'INVALID' });
      if (req.url === '/internal') return reply(200, store.handle(body, String(body._clientIp || 'unknown')));
      body._clientIp = String(req.headers['cf-connecting-ip'] || req.socket.remoteAddress || 'unknown');
      const response = await fetcher(target.href, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Backlog-Bridge': bridgeToken }, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000), redirect: 'error' });
      if (!response.ok) return reply(503, { ok: false, code: 'UNAVAILABLE', error: 'n8n временно недоступен.' });
      return reply(200, await response.json());
    } catch { return reply(503, { ok: false, code: 'UNAVAILABLE', error: 'Нет связи с общей базой.' }); }
  });
}
