import { banco } from '../online/banco.js';
import { atender } from '../online/servidor.js';

export async function GET() { return Response.json({ listo: !!banco() }, { headers: { 'cache-control': 'no-store' } }); }
export async function POST(request) {
  const send = (status, value) => Response.json(value, { status, headers: { 'cache-control': 'no-store' } }), db = banco(); if (!db) return send(503, { error: 'apagado' });
  try { const text = await request.text(); if (text.length > 2000) return send(413, { error: 'pedido' }); const body = JSON.parse(text); if (!body || typeof body != 'object') return send(400, { error: 'pedido' }); return send(200, await atender(db, body, request.headers.get('x-real-ip') || 'local')); }
  catch (error) { if (error.status) return send(error.status, { error: error.error }); if (error instanceof SyntaxError) return send(400, { error: 'pedido' }); console.error(error); return send(500, { error: 'servidor' }); }
}
