import { libro, guardar, cinco } from './liga.js';

const URL0 = '/api/online', web = /^https?:$/.test(location.protocol), hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const red = { listo: false, sala: null };
export const ID = () => key();
const key = () => { if (!libro.red || !/^[0-9a-f]{32}$/.test(libro.red.key || '')) { libro.red = { key: hex(16), name: '' }; guardar(); } return libro.red.key; };
export const pedir = (what, data, how) => mandar(what, data, how).catch((error) => { if (error.code != 'red' || !/^(mira|inicio|tabla|finde|estado|trae|vuelve)$/.test(what)) throw error; return mandar(what, data, how); });
async function mandar(what, data = {}, { secret, keepalive = false } = {}) {
  let reply; try { reply = await fetch(URL0, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ secret: secret || key(), do: what, ...data }), keepalive, signal: AbortSignal.timeout(8000), cache: 'no-store' }); } catch { throw Object.assign(new Error('red'), { code: 'red', status: 0 }); }
  const value = await reply.json().catch(() => null); if (!value) throw Object.assign(new Error('red'), { code: 'red', status: reply.ok ? 0 : reply.status }); if (!reply.ok) throw Object.assign(new Error(value.error || 'red'), { code: value.error || 'red', status: reply.status }); return value;
}
export const conocido = () => !!(libro.red && libro.red.name);
export const sondear = async () => { if (!web) return false; try { const reply = await fetch(URL0, { cache: 'no-store', signal: AbortSignal.timeout(6000) }); red.listo = reply.ok && (await reply.json()).listo === true; } catch { red.listo = false; } return red.listo; };
export const presentar = async (name) => { const { yo } = await pedir('alta', { name, five: cinco() }); libro.red.name = yo.name; guardar(); return yo; };
export const FALLAS = { red: 'Sin señal. Probá de nuevo.', servidor: 'Falló algo. Probá de nuevo.', nombre: 'Probá con otro nombre.', sala: 'Ese partido ya no existe.', llena: 'Ese partido ya está completo.', pausa: 'Muchos intentos. Esperá un rato.', ocupada: 'Probá de nuevo.', descansa: 'El online descansa hasta el mes que viene.', apagado: 'El online está apagado. Probá más tarde.', registro: 'Tu club no está online. Volvé a entrar.' };

const nota = (name, value) => { try { if (value) sessionStorage.setItem(name, value); else if (value === null) sessionStorage.removeItem(name); return sessionStorage.getItem(name); } catch { return null; } };
export const enSala = (code) => nota('bola-sala', code);
const recarga = () => { if (Date.now() - Number(nota('bola-filtro') || 0) < 60000) return; nota('bola-filtro', String(Date.now())); location.reload(); };

export class Mesa {
  constructor(code, news) { this.code = code; this.news = news; this.v = null; this.pick = null; this.ready = -1; this.fails = 0; this.open = true; this.turns = 0; this.poke(); }
  pace() {
    const { v } = this; if (this.fails) return Math.min(4000, 600 * this.fails); if (!v) return 500; if (v.fase == 'espera') return this.turns < 120 ? 1500 : this.turns < 400 ? 4000 : 15000; if (v.fase == 'fin') return this.turns < 60 ? 1500 : this.turns < 90 || (v.again[0] && this.turns < 300) ? 5000 : 0; if (this.ready == v.turn && !v.ready[0]) return 60;
    if (v.left == null) return this.ready == v.turn ? 650 : 4000; if (v.chose[0]) return 650; const left = this.limit - performance.now(); return left > 0 ? Math.min(3500, left + 1700) : 700;
  }
  left() { return this.v && this.v.left != null ? Math.max(0, this.limit - performance.now()) : null; }
  take(v) { if (!this.open || !v || !v.v || (this.v && v.v < this.v.v)) return; const was = this.v; this.v = v; this.turns = was && was.fase == v.fase ? this.turns + 1 : 0; if (v.left != null) this.limit = performance.now() + v.left; this.news(v, was); }
  async poke() {
    clearTimeout(this.timer); if (!this.open) return; if (this.busy) { this.again = true; return; } this.busy = true;
    try { const { pick } = this; this.take(pick ? await pedir('juega', { code: this.code, ...pick }) : await pedir('ve', { code: this.code, ...(this.ready >= 0 && { listo: this.ready }) })); if (this.pick == pick) this.pick = null; this.fails = 0; }
    catch (error) { if (error.code != 'red' && (error.status == 404 || error.status == 403 || /^(descansa|apagado)$/.test(error.code))) { this.close(); this.news(null); return; } if (error.status == 400) this.pick = null; this.fails++; if (error.code == 'red' && error.status == 403 && this.fails > 1) recarga(); }
    finally { this.busy = false; } if (!this.open) return; if (this.again || this.pick) { this.again = false; this.timer = setTimeout(() => this.poke(), this.fails ? 500 : 0); return; } const wait = this.pace(); if (wait) this.timer = setTimeout(() => this.poke(), wait);
  }
  estoy(turn) { if (this.ready == turn) return; this.ready = turn; this.poke(); }
  juega(turn, pick) { this.pick = { turn, pick }; this.poke(); }
  async otra() { this.turns = 0; try { this.take(await pedir('otra', { code: this.code })); } catch { this.fails++; } this.poke(); }
  chau() { const { code } = this; this.close(); pedir('chau', { code }).catch(() => {}); }
  close() { this.open = false; clearTimeout(this.timer); }
}
