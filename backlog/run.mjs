import { readFileSync, writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { BacklogStore } from './store.mjs';
import { createBacklogServer } from './server.mjs';
import { createEndpointPublisher } from './publisher.mjs';

const configPath = process.argv[2];
if (!configPath) throw new Error('Pass the private runtime config path');
const config = JSON.parse(readFileSync(configPath, 'utf8'));
const root = dirname(configPath);
mkdirSync(root, { recursive: true });
const store = new BacklogStore({ filename: join(root, 'state.sqlite'), seed: JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8')) });
const server = createBacklogServer({ bridgeToken: config.bridgeToken, n8nUrl: 'http://127.0.0.1:5678/webhook/backlog-sync', store });
let tunnel, stopping = false, candidate = '';
const state = { pid: process.pid, started: new Date().toISOString(), status: 'starting' };
const persist = () => writeFileSync(join(root, 'status.json'), JSON.stringify(state, null, 2));
const log = message => appendFileSync(join(root, 'service.log'), new Date().toISOString() + ' ' + message + '\n');
async function writeEndpoint(publishingCandidate) {
  try {
    const ready = await fetch('http://127.0.0.1:24987/ready', { signal: AbortSignal.timeout(2000) });
    if (!ready.ok) return;
    const probe = await fetch('http://127.0.0.1:5687/webhook/backlog-sync', { method: 'POST', body: JSON.stringify({ action: 'read', revision: -1 }), signal: AbortSignal.timeout(20000) });
    if (!probe.ok || !(await probe.json()).ok) return;
    const { readSecrets } = await import(pathToFileURL(config.secretLoader).href);
    const secrets = readSecrets(), token = secrets.BACKLOG_GITHUB_WRITE_TOKEN || secrets.GITHUB_WRITE_TOKEN || secrets.GITHUB_TOKEN;
    if (!token) throw new Error('GitHub runtime credential is missing');
    const endpoint = publishingCandidate + '/webhook/backlog-sync';
    const url = 'https://api.github.com/repos/Busig-Inc/demo-repository/contents/public/backlog/shared-config.json';
    const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' };
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
    if (!response.ok && response.status !== 404) throw new Error('Cannot read GitHub connection settings: ' + response.status);
    const old = response.ok ? await response.json() : null;
    let unchanged = false;
    if (old?.content) { try { unchanged = JSON.parse(Buffer.from(old.content, 'base64').toString('utf8')).endpoint === endpoint; } catch {} }
    if (!unchanged) {
      const body = { message: 'Update n8n backlog connection', branch: 'main', content: Buffer.from(JSON.stringify({ enabled: true, endpoint, updated: new Date().toISOString() }, null, 2) + '\n').toString('base64') };
      if (old?.sha) body.sha = old.sha;
      const updated = await fetch(url, { method: 'PUT', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
      if (!updated.ok) throw new Error('Cannot publish GitHub connection settings: ' + updated.status);
      state.configCommit = (await updated.json()).commit.sha;
    }
    log('Connection published: ' + endpoint); return true;
  } catch (error) { state.status = 'publishing'; state.error = error.message; persist(); log(error.message); }
}
const publishEndpoint = createEndpointPublisher({ current: () => candidate, publish: writeEndpoint, ready: value => { state.endpoint = value + '/webhook/backlog-sync'; state.status = 'ready'; delete state.error; persist(); } });
function startTunnel() {
  if (stopping) return;
  candidate = '';
  tunnel = spawn(config.cloudflared, ['tunnel', '--no-autoupdate', '--protocol', 'quic', '--url', 'http://127.0.0.1:5687', '--metrics', '127.0.0.1:24987'], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  state.tunnelPid = tunnel.pid; state.status = 'connecting'; persist();
  function output(chunk) {
    const text = chunk.toString(); appendFileSync(join(root, 'tunnel.log'), text);
    const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
    if (match) { candidate = match[0]; state.candidate = candidate; persist(); }
  }
  tunnel.stdout.on('data', output); tunnel.stderr.on('data', output);
  tunnel.on('error', error => log('Tunnel launch failed: ' + error.message));
  tunnel.on('exit', () => { if (!stopping) { state.status = 'reconnecting'; persist(); setTimeout(startTunnel, 10000); } });
}
server.listen(5687, '127.0.0.1', () => { state.localReady = true; persist(); startTunnel(); });
setInterval(publishEndpoint, 5000);
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { stopping = true; if (tunnel) tunnel.kill(); server.close(() => { store.close(); process.exit(0); }); });
persist();
