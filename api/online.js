import { banco } from '../online/banco.js';
import { atender } from '../online/servidor.js';

const NAME = 'bola', SMALL = 2000, BIG = 60000, YEAR = 400 * 24 * 3600;
const stamp = (secret, age) => `${NAME}=${secret}; Path=/api/online; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;
const kept = (request) => ((request.headers.get('cookie') || '').match(/(?:^|;\s*)bola=([0-9a-f]{32})(?:;|$)/) || [])[1];

export async function GET() { return Response.json({ listo: !!banco() }, { headers: { 'cache-control': 'no-store' } }); }
export async function POST(request) {
  const send = (status, value, more) => Response.json(value, { status, headers: { 'cache-control': 'no-store', ...more } }), db = banco(); if (!db) return send(503, { error: 'apagado' });
  try {
    const text = await request.text(); if (text.length > BIG) return send(413, { error: 'pedido' }); const body = JSON.parse(text); if (!body || typeof body != 'object' || (text.length > SMALL && body.do != 'guarda')) return send(body && typeof body == 'object' ? 413 : 400, { error: 'pedido' });
    const value = await atender(db, body, request.headers.get('x-real-ip') || 'local', kept(request)), mark = body.do == 'baja' ? stamp('', 0) : /^(alta|guarda|estado)$/.test(body.do) && !value.choque ? stamp(body.secret, YEAR) : null; return send(200, value, mark && { 'set-cookie': mark });
  }
  catch (error) { if (error.status) return send(error.status, { error: error.error }); if (error instanceof SyntaxError) return send(400, { error: 'pedido' }); if (/max\b.*\b(requests|commands)|limit exceeded/i.test(error.message)) return send(503, { error: 'descansa' }); console.error(error); return send(500, { error: 'servidor' }); }
}
