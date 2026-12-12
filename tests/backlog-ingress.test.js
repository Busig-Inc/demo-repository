import { afterEach, expect, it } from 'vitest';
import { createBacklogServer } from '../backlog/server.mjs';

const servers = [];
afterEach(async () => { for (const server of servers.splice(0)) await new Promise(resolve => server.close(resolve)); });
async function setup(fetcher = async (_url, init) => new Response(init.body, { status: 200 })) {
  const server = createBacklogServer({ bridgeToken: 'internal-test-token', n8nUrl: 'http://127.0.0.1:5678/webhook/backlog-sync', store: { handle: request => ({ ok: true, action: request.action }) }, fetcher });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); servers.push(server);
  return `http://127.0.0.1:${server.address().port}`;
}
it('публикует только вход бэклога, оставляя редактор n8n и внутренний API закрытыми', async () => {
  const url = await setup();
  expect((await fetch(url + '/')).status).toBe(404);
  expect((await fetch(url + '/rest/workflows')).status).toBe(404);
  expect((await fetch(url + '/internal', { method: 'POST', body: '{}' })).status).toBe(401);
  const valid = await fetch(url + '/internal', { method: 'POST', headers: { 'X-Backlog-Bridge': 'internal-test-token' }, body: '{"action":"read"}' });
  expect(await valid.json()).toEqual({ ok: true, action: 'read' });
});
it('передаёт запрос в n8n с внутренней авторизацией и разрешает GitHub Pages через CORS', async () => {
  let forwarded;
  const url = await setup(async (target, init) => { forwarded = { target, init }; return Response.json({ ok: true, revision: 1 }); });
  const response = await fetch(url + '/webhook/backlog-sync', { method: 'POST', headers: { Origin: 'https://busig-inc.github.io', 'Content-Type': 'text/plain' }, body: '{"action":"read","_clientIp":"spoof"}' });
  expect(response.headers.get('access-control-allow-origin')).toBe('https://busig-inc.github.io');
  expect((await response.json()).ok).toBe(true);
  expect(forwarded.target).toBe('http://127.0.0.1:5678/webhook/backlog-sync');
  expect(forwarded.init.headers['X-Backlog-Bridge']).toBe('internal-test-token');
  expect(JSON.parse(forwarded.init.body)._clientIp).not.toBe('spoof');
  expect((await fetch(url + '/webhook/backlog-sync', { method: 'POST', headers: { Origin: 'https://evil.example' }, body: '{}' })).status).toBe(403);
});
