import { createHash, randomInt } from 'node:crypto';
import { sano } from './sano.js';

const TEN = 600, ALL = 2000, SOFT = 'BCDFGHJKMNPQRSTVWXYZ', fail = (status, error) => Object.assign(new Error(error), { status, error });
const hash = (text) => createHash('sha256').update(text).digest('hex'), whole = (n) => Number.isInteger(n) && n >= 0 && n < 1e9;
const show = (one) => one && { v: one.v, at: one.at, libro: one.libro };
export const COPIA = /^(guarda|estado|trae|pasa|recibe|vuelve)$/;

export async function copia(db, body, { me, year, limit, cookie }) {
  const read = async (id) => { const [man, kept] = await db.read(`p:${id}`, `c:${id}`); return kept ? { copia: show(kept), name: man ? man.name : '' } : null; };
  if (body.do == 'guarda') {
    if (!whole(body.v) || !/^[0-9a-f]{12}$/.test(body.de || '') || !sano(body.libro)) throw fail(400, 'copia'); await limit('guarda', 400);
    for (let i = 0; i < 4; i++) {
      const [old] = await db.read(`c:${me}`); if (old && old.v != body.v && old.de != body.de && body.fuerza !== old.v) return { choque: show(old) };
      const v = Math.max(old ? old.v : 0, body.v) + 1; if (await db.swap(`c:${me}`, old ? old.v : 0, { v, de: body.de, at: Date.now(), libro: body.libro }, year)) return { v };
    }
    throw fail(409, 'ocupada');
  }
  if (body.do == 'estado') { const [old] = await db.read(`c:${me}`); return old && old.v != body.v ? { copia: show(old) } : { v: old ? old.v : 0 }; }
  if (body.do == 'trae') { await limit('trae', 60); const got = await read(me); if (!got) throw fail(404, 'club'); return got; }
  if (body.do == 'pasa') {
    await limit('pasa', 30); if (!(await read(me))) throw fail(404, 'club');
    for (let i = 0; i < 5; i++) { const code = Array.from({ length: 6 }, () => SOFT[randomInt(SOFT.length)]).join(''); if (await db.one('SET', `t:${hash(code)}`, body.secret, 'EX', TEN, 'NX')) return { codigo: code, dura: TEN }; }
    throw fail(503, 'servidor');
  }
  if (body.do == 'recibe') {
    const code = String(body.codigo ?? '').toUpperCase(); if (!new RegExp(`^[${SOFT}]{6}$`).test(code)) throw fail(404, 'codigo'); await limit('recibe', 10, TEN); const [tries] = await db.all([['INCR', 'l:recibe:todos'], ['EXPIRE', 'l:recibe:todos', TEN, 'NX']]); if (tries > ALL) throw fail(429, 'pausa');
    const secret = await db.one('GETDEL', `t:${hash(code)}`); if (!secret) throw fail(404, 'codigo'); const got = await read(hash(secret).slice(0, 14)); if (!got) throw fail(404, 'club'); return { secret, ...got };
  }
  if (!cookie || !/^[0-9a-f]{32}$/.test(cookie)) return { copia: null }; const got = await read(hash(cookie).slice(0, 14)); return got ? { secret: cookie, ...got } : { copia: null };
}
