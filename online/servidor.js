import { createHash, randomInt } from 'node:crypto';
import { COPIA, copia } from './copia.js';
import { GONE, nuevaSala, arrancar, avanzar, leer, terminar, ataca, alcance, TIME, jugadorNuevo, temporada, puntaje, claveDuelo, dueloDe, anotar, meta, piso, mudar, marcador, terminados, SEASON, PER_DAY, MAQUINA } from './arbitro.js';
import { apodo } from './apodo.js';
import { finde, fichaCopa, jugados, sumar, puntos, cuenta, TOPE, DEBUT, MINIMO } from './finde.js';

const HOURS = 3600, ROOM = 6 * HOURS, YEAR = 400 * 24 * HOURS, MES = 30 * 24 * HOURS, LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', RUDE = /^(put[ao]s?|put[io]n|pvt[ao]|phut[ao]|mierda|pijas?|pijudo|conchas?|conchud[ao]|nazis?|cunt|sexo|pelotud[ao]s?|boludo de mierda|forr[ao]s?|culos?|vergas?|hdp|hdrmp|trol[ao]s?|cag[ao]n|mogolic[ao]|negro de mierda)$/i, DURA = /hitler|fuck|nigg|porn|mierda/i;
const LEE = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' }, HUIDAS = 3;
const random = () => randomInt(2 ** 30) / 2 ** 30, fail = (status, error) => Object.assign(new Error(error), { status, error });
const idOf = (secret) => { if (typeof secret != 'string' || !/^[0-9a-f]{32}$/.test(secret)) throw fail(400, 'clave'); return createHash('sha256').update(secret).digest('hex').slice(0, 14); };
export const nombre = (text) => {
  const name = String(text ?? '').normalize('NFC').replace(/[^A-Za-z\u00C0-\u024F0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12).trim(); if (name.length < 2) throw fail(400, 'nombre');
  const words = name.normalize('NFD').replace(/[0134578]/g, (n) => LEE[n]).replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean), whole = words.join(''), all = words.every((one) => one.length < 3) ? [...words, whole] : words; if (all.some((one) => RUDE.test(one)) || DURA.test(whole)) throw fail(400, 'nombre'); return name;
};
const plantel = (five) => (Array.isArray(five) && five.length == 5 && five.every((s) => Number.isInteger(s) && s >= 0 && s < 1e8) ? five : null);
const codeOf = (text) => { const code = String(text ?? '').toUpperCase(); if (!/^[A-Z2-9]{5}$/.test(code)) throw fail(404, 'sala'); return code; };
const today = () => new Date(Date.now() - 3 * HOURS * 1000).toISOString().slice(0, 10);
const ficha = ({ id, name, five }) => ({ id, name, five }), calle = ({ id, five }) => ({ id, five, ...apodo(id) }), marcha = (man) => ({ level: man.level, stars: man.stars, played: man.played, won: man.won, goal: meta(man.level), keep: piso(man.level), of: SEASON }), carne = (man) => ({ id: man.id, name: man.name, club: apodo(man.id).club, w: man.w, l: man.l, best: man.best, ...marcha(man) });

export async function atender(db, body, ip, cookie) {
  const me = idOf(body.secret), now = Date.now(), copa = finde(now + db.corre), room = (code) => `s:${code}`;
  const gente = async (...ids) => (await db.read(...ids.map((id) => `p:${id}`))).map(mudar), self = async () => { const [man] = await gente(me); if (!man) throw fail(401, 'registro'); return man; };
  const limit = async (what, most, seconds = HOURS, one = 1) => { if (one > 1 && random() * one >= 1) return; const key = `l:${what}:${createHash('sha256').update(`${db.sal}${ip}`).digest('hex').slice(0, 12)}`, [n] = await db.all([['INCRBY', key, one], ['EXPIRE', key, seconds, 'NX']]); if (n > most) throw fail(429, 'pausa'); };
  const ficharse = async (change) => { for (let i = 0; i < 8; i++) { const [text] = await db.raw(`p:${me}`), man = change(text ? mudar(JSON.parse(text)) : null); if (await db.junta({ [`p:${me}`]: text }, [['SET', `p:${me}`, JSON.stringify(man), 'EX', YEAR]])) return man; await new Promise((done) => setTimeout(done, 15 + random() * 40)); } throw fail(409, 'ocupada'); };
  const guardado = { amigo: (sala) => [claveDuelo(...sala.men.map((man) => man.id))], calle: (sala) => [`h:${claveDuelo(...sala.men.map((man) => man.id))}:${today()}`], copa: (sala) => sala.men.map((man) => `cf:${sala.copa}:${man.id}`) };
  const cuentas = {
    amigo(sala, men, [duel]) {
      if (!men[0] || !men[1]) return [{ duel: null }, []]; const [a, b] = sala.men, next = anotar(duel, a.id, b.id, sala.score, sala.winner);
      return [{ duel: next }, [['SET', claveDuelo(a.id, b.id), JSON.stringify(next), 'EX', YEAR], ...[a, b].map((man, i) => ['ZADD', `r:${man.id}`, now, sala.men[1 - i].id])]];
    },
    calle(sala, men, [past]) {
      const bot = sala.maquina, ids = sala.men.map((man) => man.id), times = bot == null ? (past || 0) + 1 : 0, levels = men.map((man, i) => (i === bot ? sala.men[i].level : man ? man.level : 1)), flee = sala.end == 'abandono' && bot == null ? `f:${ids[1 - sala.winner]}:${today()}` : null;
      const seasons = men.map((man, i) => {
        if (!man || i === bot) return null; const won = sala.winner == i, extra = times > PER_DAY ? 'repite' : bot != null && man.level > MAQUINA ? 'maquina' : bot == null && !won && levels[1 - i] - levels[i] > 1 ? 'arriba' : null, [mine, theirs] = marcador(sala, i); man.fin = terminados(man) + (won || sala.end == 'juego' ? 1 : 0);
        if (extra != 'maquina') { man[won ? 'w' : 'l']++; man.gf += mine; man.gc += theirs; } const season = extra ? { from: man.level, to: man.level, extra } : temporada(man, won); return { ...season, ...marcha(man) };
      });
      return [{ seasons }, [...men.flatMap((man, i) => (man && i !== bot ? [['SET', `p:${man.id}`, JSON.stringify(man), 'EX', YEAR], ['ZADD', 'tabla', puntaje(man), man.id]] : [])), ...(bot == null ? [['SET', guardado.calle(sala)[0], times, 'EX', 2 * 24 * HOURS]] : []), ...(flee ? [['INCR', flee], ['EXPIRE', flee, 2 * 24 * HOURS]] : [])]];
    },
    copa(sala, men, pages) {
      const { copa: key } = sala, ids = sala.men.map((man) => man.id), start = Date.parse(`${key}T21:00:00Z`); if (!cuenta(key, copa)) return [{ tarde: true }, []];
      const list = pages.map((page, i) => { const one = page || fichaCopa(); return !men[i] ? null : jugados(one) < TOPE ? sumar(one, sala.winner == i, marcador(sala, i), ids[1 - i]) : one; });
      return [{ copa: list.map((one) => one && { w: one.w, l: one.l, res: one.res, left: TOPE - jugados(one) }) }, [...list.flatMap((one, i) => (one ? [['SET', `cf:${key}:${ids[i]}`, JSON.stringify(one), 'EX', MES], ['ZADD', `copa:${key}`, puntos(one, copa.now - start), ids[i]]] : [])), ['EXPIRE', `copa:${key}`, MES]]];
    },
  };
  const cerrar = async (code) => {
    for (let i = 0; i < 8; i++) {
      const [text] = await db.raw(room(code)), sala = text ? JSON.parse(text) : null; if (!sala) throw fail(404, 'sala'); if (sala.fase != 'fin' || sala.saved) return sala;
      const ids = sala.men.map((man) => man.id), kind = sala.copa ? 'copa' : sala.calle ? 'calle' : 'amigo', never = sala.end == 'nunca', keys = never ? [] : [...ids.map((id) => `p:${id}`), ...guardado[kind](sala)], texts = keys.length ? await db.raw(...keys) : [], values = texts.map((one) => (one ? JSON.parse(one) : null)), [saved, list] = never ? [{}, []] : cuentas[kind](sala, values.slice(0, 2).map(mudar), values.slice(2));
      Object.assign(sala, { v: sala.v + 1, saved: { duel: null, seasons: [null, null], ...saved } }); const free = sala.calle && sala.maquina == null ? [['HDEL', 'enjuego', ...ids]] : [];
      if (await db.junta({ [room(code)]: text, ...Object.fromEntries(keys.map((key, k) => [key, texts[k]])) }, [['SET', room(code), JSON.stringify(sala), 'EX', ROOM], ...list, ...free])) return sala; await new Promise((done) => setTimeout(done, 15 + random() * 40));
    }
    throw fail(409, 'ocupada');
  };
  const sorteo = () => Array.from({ length: 5 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
  const abrir = async (hacer) => { for (let i = 0; i < 5; i++) { const code = sorteo(); if (await db.one('SET', room(code), JSON.stringify(hacer(code)), 'EX', ROOM, 'NX')) return code; } throw fail(503, 'sala'); };
  const enfrentar = (men, more) => (code) => { const sala = { ...nuevaSala(code, men[0]), calle: true, ...more }; sala.men[1] = men[1]; sala.first = randomInt(2); arrancar(sala, now, random); return sala; };
  const cruzar = async (mine, line, more) => {
    const [what, got, age] = await db.busca(now, me, mine, sorteo(), line); if (what == 'espera') return null;
    if (what == 'sala') { const [sala] = await db.read(room(got)); if (sala && sala.fase == 'juega') return got; if (sala && sala.fase == 'fin' && !sala.saved) await cerrar(got); else if (sala ? sala.saved : age > 8000) await db.one('HDEL', 'enjuego', me); return null; }
    const pair = JSON.parse(got), sala = enfrentar([calle(pair), calle({ id: me, five: mine.five })], more)(age); if (await db.one('SET', room(age), JSON.stringify(sala), 'EX', ROOM, 'NX')) return age; await db.one('HDEL', 'enjuego', me, pair.id); return null;
  };
  const tocar = async (code, change) => {
    for (let i = 0; i < 6; i++) {
      const [sala] = await db.read(room(code)); if (!sala) throw fail(404, 'sala'); if (sala.fase == 'fin' && !sala.saved) { await cerrar(code); continue; } const v = sala.v, was = sala.fase; let dirty = change(sala) === true; for (let k = 0; k < 3 && avanzar(sala, now, random); k++) dirty = true;
      if (!dirty) return sala; sala.v++; if (!(await db.swap(room(code), v, sala, ROOM))) { await new Promise((done) => setTimeout(done, 20 + random() * 60)); continue; }
      if (was == 'juega' && sala.fase == 'fin') return cerrar(code); if (was == 'fin' && sala.fase == 'juega' && sala.calle && sala.maquina == null) { const seat = JSON.stringify({ code, at: now }); await db.one('HSET', 'enjuego', ...sala.men.flatMap((man) => [man.id, seat])); } return sala;
    }
    throw fail(409, 'ocupada');
  };
  const vista = (sala) => {
    const i = sala.men.findIndex((man) => man && man.id == me), turn = ([p, q]) => (i ? [q, p] : [p, q]), rival = sala.men[1 - i]; if (i < 0) throw fail(403, 'sala');
    const base = { v: sala.v, code: sala.code, fase: sala.fase, rival, calle: !!sala.calle, copa: !!sala.copa, maquina: sala.maquina != null, now }; if (sala.fase == 'espera') return base; const { last } = sala, limit = TIME[sala.stage];
    Object.assign(base, { games: sala.games, turn: sala.turn, attack: sala.attack, stage: sala.stage, set: sala.set, kind: sala.kind, x: sala.x, side: sala.side, reach: alcance(sala), mine: ataca(sala) == i, score: turn(sala.score), ready: turn(sala.ready), chose: turn(sala.pick.map((one) => one != null)), left: sala.open == null ? null : Math.max(0, sala.open + limit - now), away: now - sala.seen[1 - i] > 8000, last: last && { ...last, mine: last.by == i, idle: turn(last.idle) } });
    if (sala.fase == 'fin') Object.assign(base, { won: sala.winner == i, end: sala.end, again: turn(sala.again), listo: !!sala.saved, duel: sala.saved && sala.saved.duel && dueloDe(sala.saved.duel, me), season: sala.saved && sala.saved.seasons[i], ficha: sala.saved && sala.saved.copa && sala.saved.copa[i], tarde: !!(sala.saved && sala.saved.tarde) }); return base;
  };
  const who = (sala) => { const i = sala.men.findIndex((man) => man && man.id == me); if (i < 0) throw fail(403, 'sala'); return i; };
  const beat = (sala, i) => { if (sala.fase == 'espera') { if (i || !sala.men[1]) return false; arrancar(sala, now, random); return true; } if (now - sala.seen[i] < 5000) return false; if (now - sala.seen[i] > GONE && now - sala.seen[1 - i] > GONE) sala.seen[1 - i] = now; sala.seen[i] = now; return true; };

  if (COPIA.test(body.do)) return copia(db, body, { me, year: YEAR, limit, cookie });
  if (body.do == 'alta') { const name = nombre(body.name), five = plantel(body.five), [old] = await gente(me); if (!old) await limit('alta', 300); const man = old && old.name == name && JSON.stringify(old.five) == JSON.stringify(five) ? old : await ficharse((one) => Object.assign(one || jugadorNuevo(me, name), { name, five })); return { yo: carne(man) }; }
  if (body.do == 'inicio') {
    const [man] = await gente(me); if (!man) return { yo: null }; const [ids, call, place, five] = await db.all([['ZREVRANGE', `r:${me}`, 0, 19], ['GET', `i:${me}`], ['ZREVRANK', 'tabla', me], ['ZCARD', 'tabla']]), rows = ids.length ? await db.read(...ids.flatMap((id) => [`p:${id}`, claveDuelo(me, id)])) : [];
    let llamada = null; if (call) { const [sala] = await db.read(room(call)); if (sala && sala.fase == 'espera') llamada = { code: call, name: sala.men[0].name }; }
    return { yo: { ...carne(man), place: place == null ? null : place + 1, all: five }, copa, llamada, rivales: ids.map((id, i) => ({ id, name: rows[i * 2] ? rows[i * 2].name : 'Alguien', duel: dueloDe(rows[i * 2 + 1], me) })) };
  }
  if (body.do == 'baja') {
    const [man, kept] = await db.read(`p:${me}`, `c:${me}`); if (!man && !kept) throw fail(401, 'registro'); const ids = await db.one('ZRANGE', `r:${me}`, 0, -1);
    await db.all([['HDEL', 'cola', me], ['HDEL', 'cola:copa', me], ['HDEL', 'enjuego', me], ['ZREM', `copa:${copa.key}`, me], ['ZREM', `copa:${copa.last}`, me], ['DEL', `cf:${copa.key}:${me}`, `cf:${copa.last}:${me}`, `ct:${me}`, `c:${me}`, `p:${me}`, `r:${me}`, `i:${me}`, ...ids.map((id) => claveDuelo(me, id))], ['ZREM', 'tabla', me], ...ids.map((id) => ['ZREM', `r:${id}`, me])]); return { yo: null };
  }
  if (body.do == 'tabla') { const [ids, place] = await db.all([['ZREVRANGE', 'tabla', 0, 49], ['ZREVRANK', 'tabla', me]]), men = ids.length ? await gente(...ids) : [], mine = men.find((man) => man && man.id == me) || (await gente(me))[0]; return { tabla: men.flatMap((man, i) => (man && man.w + man.l > 0 ? [{ place: i + 1, club: apodo(man.id).club, level: man.level, stars: man.stars, w: man.w, l: man.l, me: man.id == me }] : [])), yo: mine && { place: place + 1, ...carne(mine) } }; }
  if (body.do == 'crea') {
    await limit('crea', 200); const man = await self(), code = await abrir((code) => nuevaSala(code, ficha(man)));
    if (/^[0-9a-f]{14}$/.test(body.to || '') && (await db.one('ZSCORE', `r:${me}`, body.to)) != null) await db.one('SET', `i:${body.to}`, code, 'EX', 900); return { code };
  }
  if (/^(finde|inicio|tabla|mira)$/.test(body.do)) await limit('mira', 6000, HOURS, 4);
  if (body.do == 'finde') {
    const man = await self(), shown = copa.over ? copa.last : copa.key, [ids, place, all, crown, first, many] = await db.all([['ZREVRANGE', `copa:${shown}`, 0, 9], ['ZREVRANK', `copa:${shown}`, me], ['ZCARD', `copa:${shown}`], ['GET', `cc:${copa.last}`], ['ZREVRANGE', `copa:${copa.last}`, 0, 0], ['ZCARD', `copa:${copa.last}`]]);
    let champ = crown; if (!champ && copa.firme && many >= MINIMO) { champ = first[0]; if (await db.one('SET', `cc:${copa.last}`, champ, 'EX', MES, 'NX')) await db.all([['INCR', `ct:${champ}`], ['EXPIRE', `ct:${champ}`, YEAR]]); else champ = await db.one('GET', `cc:${copa.last}`); }
    const titles = await db.one('GET', `ct:${me}`), pages = await db.read(`cf:${shown}:${me}`, ...ids.map((id) => `cf:${shown}:${id}`)), row = (id, i, one) => ({ place: i + 1, club: apodo(id).club, w: one.w, l: one.l, dif: one.gf - one.gc, me: id == me }), [mine] = pages;
    return { copa, faltan: Math.max(0, DEBUT - terminados(man)), ficha: mine && { ...row(me, place, mine), res: mine.res, left: TOPE - jugados(mine) }, tope: TOPE, minimo: MINIMO, all, tabla: ids.flatMap((id, i) => (pages[i + 1] ? [row(id, i, pages[i + 1])] : [])), campeon: champ ? { club: apodo(champ).club, me: champ == me } : null, titulos: Number(titles) || 0 };
  }
  if (body.do == 'busca') {
    await limit('busca', 20000, HOURS, 8); const [man, page, flee] = await db.read(`p:${me}`, body.copa ? `cf:${copa.key}:${me}` : `p:${me}`, `f:${me}:${today()}`); if (!man) throw fail(401, 'registro');
    if (!body.copa) return flee >= HUIDAS ? { pausa: true } : { code: await cruzar({ level: mudar(man).level, five: man.five }, 'cola', {}) };
    const mine = page || fichaCopa(), stop = !copa.open ? { cerrada: true } : terminados(man) < DEBUT ? { faltan: DEBUT - terminados(man) } : jugados(mine) >= TOPE ? { completa: true } : null, held = stop && (await db.one('HGET', 'enjuego', me));
    if (held) { const { code } = JSON.parse(held), [sala] = await db.read(room(code)); if (sala && sala.copa && sala.fase == 'juega') return { code }; } return stop || { code: await cruzar({ level: mine.w, five: man.five, vs: mine.vs }, 'cola:copa', { copa: copa.key }) };
  }
  if (body.do == 'nobusca') { await db.one('HDEL', body.copa ? 'cola:copa' : 'cola', me); return {}; }
  if (body.do == 'maquina') {
    await limit('crea', 200); const man = await self(), ids = (await db.one('ZRANDMEMBER', 'tabla', 6)).filter((id) => id != me), clubs = ids.length ? (await gente(...ids)).filter((one) => one && one.five) : [], near = clubs.sort((a, b) => Math.abs(a.level - man.level) - Math.abs(b.level - man.level))[0] || { id: Array.from({ length: 14 }, () => randomInt(16).toString(16)).join(''), five: Array.from({ length: 5 }, () => 1 + randomInt(9e6)), level: man.level };
    const code = await abrir(enfrentar([calle(man), { ...calle(near), name: 'Máquina', level: near.level }], { maquina: 1 })); await db.one('HDEL', 'cola', me); return { code };
  }
  if (body.do == 'mira') { const [sala] = await db.read(room(codeOf(body.code))); if (!sala) throw fail(404, 'sala'); return { host: sala.men[0].name, llena: !!sala.men[1] && !sala.men.some((man) => man.id == me), mia: sala.men.some((man) => man && man.id == me) }; }
  if (body.do == 'entra') { const code = codeOf(body.code), man = await self(); const sala = await tocar(code, (one) => { if (one.men.some((other) => other && other.id == me)) return false; if (one.men[1]) throw fail(409, 'llena'); one.men[1] = ficha(man); one.first = randomInt(2); return true; }); await db.one('DEL', `i:${me}`); return vista(sala); }
  if (body.do == 've') { const sala = await tocar(codeOf(body.code), (one) => { const i = who(one), alive = beat(one, i); if (one.fase == 'juega' && body.listo === one.turn && !one.ready[i]) { one.ready[i] = true; return true; } return alive; }); return vista(sala); }
  if (body.do == 'juega') { const sala = await tocar(codeOf(body.code), (one) => { const i = who(one); if (one.fase != 'juega' || body.turn !== one.turn || one.pick[i] != null || one.open == null) return false; const pick = leer(one, i, body.pick); if (pick == null) throw fail(400, 'jugada'); one.pick[i] = pick; one.seen[i] = now; return true; }); return vista(sala); }
  if (body.do == 'otra') { const sala = await tocar(codeOf(body.code), (one) => { const i = who(one); if (one.fase != 'fin' || one.copa || one.again[i]) return false; one.again[i] = true; if (one.maquina != null) one.again[one.maquina] = true; if (one.again.every(Boolean)) { one.games++; one.first = 1 - one.first; arrancar(one, now, random); } return true; }); return vista(sala); }
  if (body.do == 'chau') { const sala = await tocar(codeOf(body.code), (one) => { const i = who(one); if (one.fase == 'espera') { if (i) one.men[1] = null; else one.sola = true; return true; } if (one.fase == 'juega') { terminar(one, 1 - i, !one.turn ? 'nunca' : 'abandono'); return true; } if (one.fase == 'fin' && !one.gone) { one.gone = true; one.again[i] = false; return true; } return false; }); if (sala.sola) await db.one('DEL', room(sala.code)); return { fase: sala.fase }; }
  throw fail(400, 'pedido');
}
