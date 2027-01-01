import { sano } from '../online/sano.js';
import { libro, KEY, abrir, cerrar, avisar } from './liga.js';
import { red, pedir, ID } from './red.js';

const WAIT = 5000, GAP = 20000, BIG = 58000, hex = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join('');
const firma = (one) => [one.level, one.step, one.w, one.l, one.obras, one.coins, one.won, one.round, one.best, one.remera, one.pelota, (one.tiene || []).join('.'), one.sponsor ? `${one.sponsor.level}${one.sponsor.kind}${one.sponsor.marca}` : '', one.dia ? one.dia.key : '', one.squad.reduce((sum, man) => sum + man.n, one.squad.length * 1000), Object.values(one.five).join('.')].join('|');
export const empezado = (one = libro) => one.level > 1 || one.step > 0 || one.won > 0 || one.round > 0 || one.step > 0;
export const copia = { choque: null, get hecha() { return !!(libro.copia && libro.copia.v); }, get sucia() { return empezado() && (!libro.copia || libro.copia.sum != firma(libro)); } };
const mark = () => (libro.copia ||= { v: 0, de: hex(), sum: '' });
const bare = () => { const { red: a, copia: b, lost, sound, curso, ...rest } = libro; return rest; };
const note = () => { try { localStorage.setItem(KEY, JSON.stringify(libro)); } catch { libro.lost = true; } };
export const hasta = async (test) => { while (!test()) await new Promise((done) => setTimeout(done, 300)); };
let timer = 0, last = -1e9, going = null, away = 0;

export const subir = async ({ fuerza, urgente } = {}) => {
  clearTimeout(timer); timer = 0; if (!red.listo || (!fuerza && (!copia.sucia || copia.choque))) return !copia.choque; if (going) { await going; return subir({ fuerza, urgente }); }
  const mine = mark(), sum = firma(libro), body = bare(); if (JSON.stringify(body).length > BIG || !sano(body)) return false; last = performance.now();
  going = pedir('guarda', { v: mine.v, de: mine.de, libro: body, ...(fuerza && { fuerza }) }, { keepalive: urgente }).then((got) => { if (got.choque) { copia.choque = sano(got.choque.libro) ? got.choque : null; return false; } Object.assign(mine, { v: got.v, sum }); copia.choque = null; note(); return true; }, () => false); const ok = await going; going = null; return ok;
};
const pronto = () => { if (timer || !red.listo || copia.choque || !copia.sucia) return; timer = setTimeout(() => { timer = 0; subir(); }, Math.max(WAIT, last + GAP - performance.now())); };
export const adoptar = ({ secret, alias, copia: got }) => {
  if (!sano(got.libro)) return false; const { sound, last: look, copia: old } = libro, next = { ...abrir(got.libro), sound, last: look || got.libro.last, red: { key: secret || libro.red.key, name: alias || (secret ? '' : libro.red.name) }, copia: { v: got.v, de: (old && old.de) || hex(), sum: '' } }; next.copia.sum = firma(next);
  try { if (empezado()) localStorage.setItem(`${KEY}.antes`, JSON.stringify(libro)); localStorage.setItem(KEY, JSON.stringify(next)); } catch { return false; } cerrar(); history.replaceState(null, '', `${location.pathname}#${next.last || 'potrero'}`); location.reload(); return true;
};
export const mirar = async (quiet) => {
  if (!red.listo || !copia.hecha) return; try { const got = await pedir('estado', { v: libro.copia.v }); if (got.v === 0) libro.copia.sum = ''; if (!got.copia || got.copia.v < libro.copia.v || !sano(got.copia.libro)) { pronto(); return; } if (!copia.sucia) await hasta(quiet); if (got.copia.v <= libro.copia.v) return; if (copia.sucia) copia.choque = got.copia; else adoptar({ copia: got.copia }); } catch { return; }
};
export const enlace = () => `${location.origin}/#club=${ID()}`;
export const llega = () => { const [, key] = location.hash.match(/^#club=([0-9a-f]{32})$/) || []; if (location.hash.startsWith('#club=')) history.replaceState(null, '', location.pathname + location.search); return key || null; };
export const traer = (secret) => pedir('trae', {}, { secret }).then(({ name, copia: got }) => ({ secret, alias: name, copia: got }));
export const recuperar = async () => { if (!red.listo || empezado() || copia.hecha || libro.seen.cero) return null; try { const got = await pedir('vuelve'); return got.copia && sano(got.copia.libro) && empezado(got.copia.libro) ? { secret: got.secret, alias: got.name, copia: got.copia } : null; } catch { return null; } };
export const vigilar = (quiet) => {
  avisar(pronto); addEventListener('visibilitychange', () => { if (document.hidden) { away = Date.now(); subir({ urgente: true }); } else if (Date.now() - away > 60000) mirar(quiet); }); addEventListener('online', pronto); pronto();
};
