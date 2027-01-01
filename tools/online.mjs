import { createServer } from 'node:http';
import { connect } from 'node:net';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const port = +(process.argv[2] || 3100), store = port + 1, base = port + 2, token = 'local', redis = spawn('redis-server', ['--port', String(base), '--bind', '127.0.0.1', '--save', '', '--appendonly', 'no', '--dir', mkdtempSync(join(tmpdir(), 'bola-'))], { stdio: 'ignore' });
process.on('exit', () => redis.kill()); ['SIGINT', 'SIGTERM'].forEach((name) => process.on(name, () => process.exit()));
await new Promise((done) => setTimeout(done, 500));
let held = Buffer.alloc(0); const waits = [], line = connect(base, '127.0.0.1');
const parse = (at) => { const end = held.indexOf('\r\n', at); if (end < 0) return null; const head = held.toString('utf8', at + 1, end), next = end + 2; switch (String.fromCharCode(held[at])) { case '+': return [head, next]; case '-': return [{ error: head }, next]; case ':': return [Number(head), next]; case '$': { const n = +head; if (n < 0) return [null, next]; return held.length < next + n + 2 ? null : [held.toString('utf8', next, next + n), next + n + 2]; } default: { const list = []; let i = next; for (let k = 0; k < +head; k++) { const one = parse(i); if (!one) return null; list.push(one[0]); i = one[1]; } return [list, i]; } } };
line.on('data', (chunk) => { held = Buffer.concat([held, chunk]); for (let one; held.length && (one = parse(0)); ) { held = held.subarray(one[1]); waits.shift()(one[0]); } });
const ask = (command) => new Promise((done) => { waits.push(done); line.write(`*${command.length}\r\n${command.map((part) => `$${Buffer.byteLength(String(part))}\r\n${part}\r\n`).join('')}`); });
const read = async (req) => { const parts = []; for await (const part of req) parts.push(part); return Buffer.concat(parts).toString(); };
createServer(async (req, res) => { if (req.headers.authorization != `Bearer ${token}` || req.url != '/pipeline') { res.writeHead(401).end(); return; } const replies = await Promise.all(JSON.parse(await read(req)).map(ask)); res.end(JSON.stringify(replies.map((one) => (one && one.error ? one : { result: one })))); }).listen(store, '127.0.0.1');
Object.assign(process.env, { KV_REST_API_URL: `http://127.0.0.1:${store}`, KV_REST_API_TOKEN: token });
const { GET, POST } = await import('../api/online.js'); let calls = 0;
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'); if (url.pathname == '/reloj') { process.env.COPA_CORRE = String(Date.parse(url.searchParams.get('a')) - Date.now()); res.end('listo'); return; } if (url.pathname == '/llamadas') { res.end(String(calls)); return; }
  if (url.pathname == '/api/online') { calls++; const reply = req.method == 'GET' ? await GET() : await POST(new Request('http://x/api/online', { method: 'POST', body: await read(req), headers: { 'x-real-ip': req.headers['x-real-ip'] || 'local', cookie: req.headers.cookie || '' } })); const mark = reply.headers.get('set-cookie'); res.writeHead(reply.status, { 'content-type': 'application/json', ...(mark && { 'set-cookie': mark }) }).end(await reply.text()); return; }
  if (url.pathname != '/') { res.writeHead(404).end(); return; } res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(readFileSync(new URL('../dist/potrero.html', import.meta.url)));
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`));
