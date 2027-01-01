import { clamp, lerp, calm } from '../src/gfx/core.js';

const side = () => (Math.random() < 0.5 ? -1 : 1), ease = (k) => k * k * (3 - 2 * k);
const gol = ({ kind }) => kind == 'gol', robar = ({ kind }) => kind == 'quite', atajar = ({ kind }) => kind == 'ataja', bien = ({ kind }) => kind == 'bien';
const CAMBIA = 'Cambiá de lado cuando se tira';

export const GRUPOS = [
  { id: 'tiros', name: 'Tiros', pic: 'atacar', drills: [
    { id: 'palo', name: 'Al palo libre', line: 'Buscá el palo libre', pic: 'target', enseña: 'tiros', open: 'suelto', vale: gol, tiro: { far: 27, corre: 3.6 } },
    { id: 'comba', name: 'Con comba', line: 'Dibujá una curva', pic: 'comba', open: 'suelto', vale: (tail) => gol(tail) && Math.abs(tail.plan.bend) > 1, porque: (tail) => (gol(tail) ? 'Salió derecha' : tail.kind == 'barrera' ? 'Más curva' : ''), tiro: { far: 27, corre: 3.2, tapan: true } },
    { id: 'lejos', name: 'De lejos', line: 'Bien a la punta', pic: 'lejos', open: 'suelto', vale: gol, tiro: { far: 38, corre: 0, punta: [7.9, 5.1] } },
    { id: 'penal', name: 'Penal', line: 'Pateá al otro lado', pic: 'penal', open: 'penal', vale: gol },
  ] },
  { id: 'pases', name: 'Pases', pic: 'libre1', drills: [
    { id: 'libre', name: 'Al libre', line: 'Tocá al que está solo', pic: 'solo', enseña: 'correr', open: 'campo', vale: bien },
    { id: 'alto', name: 'Por arriba', line: 'Si lo tapan, va por arriba', pic: 'subir', open: 'campo', vale: bien },
    { id: 'pared', name: 'Pared', line: 'Tocá y pedila de nuevo', pic: 'pared', open: 'campo', vale: bien },
  ] },
  { id: 'gambeta', name: 'Gambeta', pic: 'correr', drills: [
    { id: 'cambio', name: 'Cambio de lado', line: 'Cuando se agacha, cambiá', pic: 'cambio', enseña: 'correr', open: 'campo', vale: bien },
    { id: 'dos', name: 'Dos seguidos', line: 'Pasaste uno, viene otro', pic: 'dos', open: 'campo', vale: bien },
    { id: 'encarar', name: 'Encarar y patear', line: 'Acercate y pateá', pic: 'atacar', open: 'campo', vale: gol },
  ] },
  { id: 'quites', name: 'Quites', pic: 'quitar', drills: [
    { id: 'barrida', name: 'Barrida', line: 'Deslizá a la pelota', pic: 'quitar', enseña: 'quites', open: 'quita', more: { trampa: 0 }, vale: robar },
    { id: 'amague', name: 'El que amaga', line: 'No te comas el amague', pic: 'amagan', open: 'quita', more: { trampa: 1 }, vale: robar },
    { id: 'corte', name: 'Cortar el pase', line: 'Metete en el camino', pic: 'corta', enseña: 'cortes', open: 'corte', vale: robar },
  ] },
  { id: 'atajadas', name: 'Atajadas', pic: 'atajar', drills: [
    { id: 'volar', name: 'Volar', line: 'Mirá la pelota y volá', pic: 'atajar', enseña: 'atajadas', open: 'remate', more: { dobla: false }, vale: atajar },
    { id: 'efecto', name: 'Con efecto', line: 'Esperá que doble', pic: 'efecto', open: 'remate', more: { dobla: true }, vale: atajar },
    { id: 'penales', name: 'De penal', line: 'Elegí un palo y volá', pic: 'penal', open: 'tiran', vale: atajar },
  ] },
  { id: 'parada', name: 'Pelota parada', pic: 'corner', drills: [
    { id: 'corner', name: 'Córner', line: 'Soltá cuando llega', pic: 'corner', enseña: 'centros', open: 'corner', vale: gol },
    { id: 'tiro-libre', name: 'Tiro libre', line: 'Por arriba o por afuera', pic: 'libre', open: 'libre', vale: gol },
  ] },
];
const TODOS = GRUPOS.flatMap((group) => group.drills.map((one) => ({ ...one, group })));
const TECLAS = { 'Dibujá una curva': 'A y D dan comba', 'Buscá el palo libre': 'Flechas al palo libre, y Enter', 'Tocá al que está solo': '1, 2 o 3 para pasarla', 'Tocá y pedila de nuevo': 'Enter, y Enter de nuevo', 'Acercate y pateá': 'Flechas, y Espacio para patear', 'Deslizá a la pelota': 'Flecha a la pelota', 'Soltá cuando llega': 'Flechas, y Enter cuando llega' };

export const practica = (K) => {
  const { libro, game, wipe, show, round, main, door, px, start, sound, field, ball, body = document.body } = K, sabe = (id) => !!libro.practica[id], hechos = (group) => group.drills.filter(({ id }) => sabe(id)).length;
  const hand = document.createElement('div'); hand.id = 'mano'; hand.innerHTML = K.icon('dedo'); hand.setAttribute('aria-hidden', 'true'); body.append(hand);
  const point = (x, y) => { hand.style.visibility = 'visible'; hand.style.transform = `translate(${x}px,${y}px)`; }, quita = () => { hand.style.visibility = 'hidden'; };
  const siguiente = (one) => { const at = TODOS.findIndex(({ id }) => id == one.id), rest = [...TODOS.slice(at + 1), ...TODOS.slice(0, at)]; return rest.find(({ id }) => !sabe(id)) || rest[0]; };

  const D = {
    one: null, good: 0, mirando: false, fallas: 0, h: 0.1, pasos: 0,
    get ayuda() { return this.mirando || this.good < 2 || this.fallas > 2; },
    empieza(id, { h = 0.1, mira = true } = {}) { Object.assign(this, { one: TODOS.find((one) => one.id == id), good: 0, fallas: 0, h, mirando: mira }); this.arma(); },
    arma() { const { one } = this; body.classList.toggle('mira', this.mirando); this.pasos = 0; this.cerrado = false; quita(); K.solo(one.id == 'encarar' ? 'carrera' : one.open, this); if (one.open == 'campo') K.campo(one.id); else K.open(one.open, one.more); if (!this.mirando && !this.fallas && this.good != 1) K.shout(this.good ? 'Sin ayuda' : 'Te toca', 'blanco'); },
    marca() {
      const { one, good, mirando } = this, word = mirando ? 'Mirá' : one.name, dots = Array.from({ length: 3 }, (_, i) => `<i class="${i < good ? 'on' : ''}"></i>`).join('');
      return `<div class="prueba" role="status" aria-label="${one.name}, ${mirando ? 'mirá' : `${good} de 3`}"><b>${K.pixel ? px(word.toUpperCase(), { lean: false, rim: false, deep: 0 }) : word}</b>${mirando ? '' : `<span class="dots">${dots}</span>`}</div>${mirando ? `<button class="skip ve" data-do="salta" aria-label="Saltar y jugar"><i>${K.pixel ? K.stamp(K.ICONS.salta, K.block()) : K.icon('salta')}</i></button>` : ''}`;
    },
    dice(words) { const { one } = this, at = K.phase; if (at && (at.name == 'final' || [at.lost, at.loose, at.miss, at.over, at.ya].some((flag) => flag && typeof flag != 'function'))) return this.mirando ? '' : words; return this.ayuda ? (words == '¡Ahora!' ? words : (K.keyed() && TECLAS[one.line]) || one.line) : ''; },
    nota(tail) { const { one } = this; if (this.mirando || one.vale(tail)) return ''; return (one.porque && one.porque(tail)) || (tail.kind == 'robada' ? CAMBIA : tail.note || ''); },
    salta() { if (!this.mirando || this.cerrado) return; this.cerrado = true; sound.pop(); this.mirando = false; quita(); wipe(() => this.arma(), true); },
    sigue(tail) {
      if (this.cerrado) return; this.cerrado = true; quita(); const { one } = this, go = () => { if (this.good == 3) start('lograda', { one }); else this.arma(); };
      if (this.mirando) this.mirando = false; else if (one.vale(tail)) { this.good++; this.fallas = 0; if (this.good == 3) { libro.practica[one.id] = 1; if (one.enseña) libro.seen[one.enseña] = Math.max(2, libro.seen[one.enseña] || 0); K.guardar(); } } else this.fallas++;
      if (tail.suelto) wipe(go); else go();
    },
    mira(at) {
      const { one } = this, { sim } = K, { owner } = sim.ball; if (one.id == 'encarar' || at.ya) return; const ends = (ok, why = '') => at.cierra({ kind: ok ? 'bien' : 'mal', mine: true, suelto: true, note: why }, ok);
      if (one.id == 'cambio' || one.id == 'dos') { const need = one.id == 'dos' ? 2 : 1, foes = sim.side(1).filter((foe) => !foe.gk); if (owner && owner.t == 0 && (this.pasos >= need || foes.every((foe) => foe.z > owner.z + 5))) ends(true); return; }
      if (!owner || owner.t || owner.gk) return; const { meta, sale } = game.cancha;
      if (one.id == 'pared') { if (owner.id != sale) this.toco = true; else if (this.toco) { ends(owner.z < game.cancha.linea, 'Dejalo correr un poco más'); } else if (owner.z < game.cancha.linea - 3) ends(false, 'Primero tocala'); return; }
      if (owner.id != sale) ends(owner.id == meta, one.id == 'alto' ? 'El de arriba estaba solo' : 'Ese estaba marcado'); else if (owner.z < 34) ends(false, 'Acá se pasa');
    },
    actua(dt, real) {
      const at = K.phase, { W, H, clock } = K; if (!this.mirando || at.gone) return; const g = (at.guia1 ||= { t: 0 });
      if (at.name == 'tiro') {
        g.t += real; at.guide = true; if (at.hand) at.hand.style.visibility = 'hidden'; const from = K.project(at.x, K.R, K.SHOT.far); if (!g.to) { const { muro } = K.team, { tiro } = this.one, way = (game.sesgo ? -Math.sign(game.sesgo) : -Math.sign(muro.x) || 1); g.curve = tiro && tiro.tapan ? 0.24 * way : 0; const [px1, py1] = (tiro && tiro.punta) || [7, game.wall && !tiro ? 6.1 : 4.2]; g.to = [way * px1, py1]; }
        const [bx, by] = K.project(...g.to, 0), k = ease(clamp((g.t - 0.6) / 0.95, 0, 1)), long = Math.hypot(bx - from[0], by - from[1]) || 1, nx = -(by - from[1]) / long, ny = (bx - from[0]) / long, off = Math.sin(k * Math.PI) * g.curve * long, x = lerp(from[0], bx, k) + nx * off, y = lerp(from[1], by, k) + ny * off; point(x, y);
        if (!g.down) { g.down = true; at.down(...from); } if (k > 0) at.move(x, y); if (k >= 1 && g.t > 1.7) { quita(); at.up(); } return;
      }
      if (at.name == 'remate') { const go = at.hit && at.s > at.late0 + 0.12 && !at.want; if (!at.wound || at.want) { if (!at.want) point(W / 2, H * 0.62); g.out = at.want ? (g.out || 0) + real : 0; if (g.out > 0.35) quita(); return; } g.t = go ? g.t + real : 0; const x = W / 2 + at.side * at.turned * Math.min(90, g.t * 260); point(x, H * 0.62); if (go) { if (!g.down) { g.down = true; at.down(W / 2, H * 0.62); } at.move(x, H * 0.62); } return; }
      if (at.name == 'quita' || at.name == 'corte') {
        if (at.want != null) { g.t += real; point(W / 2 - at.want * Math.min(90, 27 + g.t * 300), H * 0.62); if (g.t > 0.4) quita(); return; } if (!at.asked) return; point(W / 2, H * 0.62); const ready = at.name == 'quita' ? at.early() < 0.06 && clock > 0.3 : clock > at.calls + at.fake + 0.3; if (ready) { at.down(W / 2, H * 0.62); at.move(W / 2 - at.side * 27, H * 0.62); } return;
      }
      if (at.name == 'corner') { if (!at.air || at.mark) { if (at.mark) quita(); return; } const { muro } = K.team, to = (g.to ||= [muro.x > 0 ? -7.2 : 7.2, 2]), [bx, by] = K.project(...to, 0), from = [W / 2, H * 0.8], k = ease(clamp(at.u < 0.3 ? 0 : (at.u - 0.3) / 0.35, 0, 1)), x = lerp(from[0], bx, k), y = lerp(from[1], by, k); point(x, y); if (!g.down) { g.down = true; at.down(...from); } at.move(x, y); if (at.early() <= 0.03) { quita(); at.up(); } return; }
      if (at.name == 'lleva') this.corre(at, g, real);
    },
    corre(at, g, real) {
      const { sim } = K, { man } = at, { owner } = sim.ball, toca = (x, y) => { point(x, y); g.hide = 0.45; }; g.t += real; sim.seguro = true; sim.squeeze = -9; if (g.hide) { g.hide -= real; if (g.hide <= 0) { g.hide = 0; quita(); } } if (at.ya) { at.dir = null; if (!g.hide) quita(); return; }
      const pass = (id) => { const i = at.mates.findIndex((one) => one.id == id), mate = at.mates[i]; toca(...K.project(mate.x, 3, mate.z)); at.pass(i); };
      if (this.one.group.id == 'pases') { const { meta, sale, linea, par } = game.cancha; if (this.one.id != 'pared') { if (!g.done && g.t > 1) { g.done = true; pass(meta); } return; } if (!g.done && g.t > 1) { g.done = true; pass(par); } const back = sim.man(sale); if (g.done && !g.two && owner && owner.id == par) { K.easeTempo(1); if (back.z < linea - 1) { g.two = true; pass(sale); } } return; }
      if (!owner || owner != man) return; if (this.one.id == 'encarar' && man.z < 34) { if (!g.done) { g.done = true; const boot = document.querySelector('.patea:not(.anda)'), box = boot && boot.getBoundingClientRect(); at.dir = null; if (box) toca(box.left + box.width / 2, box.top + box.height / 2); g.wait = 0.35; } g.wait -= real; if (g.wait <= 0) { quita(); at.shoot(); } return; }
      const foe = sim.men.find((one) => one.tell != null || one.dive); if (!foe) g.side = 0; else g.side ||= Math.abs(man.x) > 19 ? -Math.sign(man.x) : foe.x > man.x ? -1 : 1; if (g.t < 0.5) return; const to = g.side ? [g.side, -0.3] : [clamp(-man.x * 0.04, -0.4, 0.4), -1], [ax, ay] = K.project(man.x, 0, man.z), [bx, by] = K.project(man.x + to[0] * 5, 0, man.z + to[1] * 5), d = Math.hypot(bx - ax, by - ay) || 1, cx = K.W / 2, cy = K.H * 0.74; at.dir = to; g.x = lerp(g.x ?? cx, cx + ((bx - ax) / d) * 46, 0.25); g.y = lerp(g.y ?? cy, cy + ((by - ay) / d) * 46, 0.25); if (!g.hide) point(g.x, g.y);
    },
    quita,
  };

  const lista = (name, back) => ({ ...K.LOBBY, back, draw() { show(`${K.top(name(this))}<div class="dock doors lista">${this.doors()}</div>`); this.fit(); } });
  const phases = {
    practica: { ...lista(() => 'Práctica', 'modos'), yes: 'tiros', doors: () => GRUPOS.map((group) => { const n = hechos(group); return door(group.id, group.pic, group.name, { ok: n == group.drills.length, sub: n && n < group.drills.length ? `${n} de ${group.drills.length}` : '' }); }).join(''), press(what) { if (!GRUPOS.some(({ id }) => id == what)) { K.LOBBY.press.call(this, what); return; } if (this.gone) return; this.gone = true; sound.wake(); sound.pop(); start('grupo', { g: what, soft: true }); if (K.keyed()) document.querySelector('#ui .lista .door').focus({ preventScroll: true }); } },
    grupo: { ...lista((me) => GRUPOS.find(({ id }) => id == me.g).name, 'practica'), g: 'tiros', doors() { return GRUPOS.find(({ id }) => id == this.g).drills.map((one) => door(one.id, one.pic, one.name, { ok: sabe(one.id) })).join(''); }, press(what) { if (what == 'vuelve') { K.LOBBY.press.call(this, what); return; } if (this.gone) return; this.gone = true; sound.wake(); sound.pop(); wipe(() => D.empieza(what)); }, key(code) { if (code == 'Escape') this.press('vuelve'); if (code == 'Enter') this.press(GRUPOS.find(({ id }) => id == this.g).drills[0].id); } },
    lograda: {
      enter() {
        const { one } = this, all = TODOS.every(({ id }) => sabe(id)); this.next = siguiente(one); this.all = all; K.reset(); K.hush(); K.solo(null, null); body.classList.remove('mira'); const { arce, sosa, luna, vega } = K.team; this.cast = one.group.id == 'atajadas' ? [vega] : one.group.id == 'quites' ? [arce, luna].filter(Boolean) : [sosa, arce]; this.star = this.cast[0]; K.lineup(this.cast); K.world.happy = true; sound.crowd(0.25, 2);
        show(`<div class="end" role="status">${K.pixel ? K.big(all ? 'Las tenés todas' : 'Ya la tenés', 'oro', 5) : `<b>${all ? 'Las tenés todas' : 'Ya la tenés'}</b>`}<span class="told">${K.line(one.name)}</span></div>${K.dock('sigue', 'play', all ? 'A jugar' : 'Siguiente', round('otra', 'again', 'Otra vez') + round('lista', 'lista', 'Ver ejercicios'))}`); K.see(this.view()); K.cut();
      },
      view() { return K.PHASES.fin.view.call(this); },
      step() { this.cast.forEach((man, i) => { man.face = 0; man.state = { cheer: 1, lead: i ? 0 : 1, face: 'joy' }; }); K.see(this.view(), 3); },
      press(what) { if (this.gone) return; this.gone = true; sound.pop(); const { one, next, all } = this; wipe(() => { if (what == 'otra') D.empieza(one.id, { h: Math.min(0.9, D.h + 0.3), mira: false }); else if (what == 'lista') start('grupo', { g: one.group.id }); else if (all) start('modos'); else D.empieza(next.id); }); },
      key(code) { if (/Enter|Space/.test(code)) this.press('sigue'); if (code == 'Escape') this.press('lista'); },
    },
  };

  const SPOT = { libre: [['arce', -15, 50], ['luna', 15, 47], ['paz', 0, 36]], alto: [['arce', -9, 36], ['luna', 15, 52]], pared: [['arce', 12, 53]], cambio: [], dos: [] };
  const scene = (id) => {
    const flip = side(), sale = 'sosa', mates = SPOT[id].map(([who, x, z]) => [who, x * flip, z]), from = id == 'pared' ? [-3 * flip, 62] : id == 'cambio' || id == 'dos' ? [0, 74] : [0, 64]; let foes = [], meta = null, par = null, linea = 0;
    if (id == 'libre') { const free = Math.floor(Math.random() * mates.length); meta = mates[free][0]; foes = mates.filter((_, i) => i != free).map(([, x, z], i) => [['rios', 'ledesma'][i], lerp(x, from[0], 0.16), lerp(z, from[1], 0.16)]); }
    if (id == 'alto') { meta = mates[0][0]; foes = [['rios', lerp(mates[0][1], from[0], 0.5), lerp(mates[0][2], from[1], 0.5)], ['ledesma', lerp(mates[1][1], from[0], 0.14), lerp(mates[1][2], from[1], 0.14)]]; }
    if (id == 'pared') { par = mates[0][0]; meta = sale; foes = [['toledo', -2 * flip, 52]]; linea = 51; }
    if (id == 'cambio') foes = [['toledo', 0, 50]]; if (id == 'dos') foes = [['toledo', 2 * flip, 56], ['rios', -5 * flip, 33]];
    return { sale, from, mates, foes, meta, par, linea };
  };
  const campo = (id) => {
    if (id == 'encarar') { K.flow({ from: 'robo', id: 'sosa' }); return; } const plan = (game.cancha = scene(id)), { sale, from, mates, foes } = plan, still = id != 'cambio' && id != 'dos'; D.toco = false; K.reset(); K.kick('atk', { from: 'robo', id: sale }); const { sim } = K, names = [sale, ...mates.map(([who]) => who), ...foes.map(([who]) => who), 'vega', 'muro']; sim.men = sim.men.filter((one) => names.includes(one.id));
    const post = Object.fromEntries([...mates, ...foes].map(([who, x, z]) => [who, [x, z]])); [[sale, ...from], ...mates, ...foes].forEach(([who, x, z]) => sim.put(sim.man(who), x, z)); sim.give(sim.man(sale));
    if (still) sim.guion = (all) => { all.wait = 9; all.squeeze = -9; all.men.forEach((one, i) => { const home = post[one.id]; if (!home || one == all.ball.owner || one == all.ball.to || one.pared > 0) return; one.goal = { x: home[0] + Math.sin(all.time * 1.3 + i) * 0.7, z: home[1] + Math.cos(all.time * 1.1 + i) * 0.5 }; one.fast = 7; }); };
    sim.men.forEach((one) => K.place(K.team[one.id], one.x, one.z, one.face)); field(...names); K.live(); K.eye.track = { x: ball.x, z: ball.z }; K.live(); start('lleva'); K.cut();
  };
  const SET = {
    suelto() {
      const { tiro } = D.one, { arce, sosa, muro } = K.team, x = side() * (tiro.tapan ? 3.5 : 1.5 + Math.random() * 3), { far } = tiro, men = ['cabrera', 'rios']; K.SHOT.far = far; game.flip = x > 0 ? 1 : -1; game.sesgo = tiro.corre * side(); Object.assign(game, { taker: 'sosa', giver: 'arce' }); field('sosa', 'arce', 'muro', ...(tiro.tapan ? men : []));
      K.place(sosa, x + 5, far + 11); K.place(arce, x - 13, far + 3); K.place(muro, game.sesgo, 1, 0); if (tiro.tapan) { const zone = far - 10, post = -Math.sign(game.sesgo) * 6.6, mid = lerp(x, post, 1 - zone / far); game.wall = { men, z: zone, arc: 0.9 }; men.forEach((id, i) => K.place(K.team[id], mid + (i - 0.5) * 2.05, zone, 0)); }
      Object.assign(ball, { x, y: K.R, z: far }); K.see(K.aimView(x)); return x;
    },
  };
  const fallo = () => { const { facts, them } = game, missed = facts.tiros - facts.gol, score = { atajadas: them, quites: facts.pasa * 0.9, tiros: missed * 0.5 }; return Object.entries(score).sort((a, b) => b[1] - a[1])[0][0]; };
  return { D, phases, campo, SET, fallo };
};
