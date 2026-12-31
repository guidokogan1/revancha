import * as T from 'three';
import { CAST } from './gente.js';
import { STORY } from './datos.js';
import { TAPAS } from './tapas.js';
import { red } from './red.js';
import { empezado } from './copia.js';
import { SEDES, obra, sedeOf, TOPE } from './sedes.js';
import { OURS, habil, JOB, TITLE, GIVES, TRAITS, libro, guardar, rivalOf, starter, plays, force, beatOf, train, trainCost, figura, market, buy, sale, precio, obraCost, abierta, construir, donde, propia, nombre, NEED, FINAL, shownBody, traitOf, LOOKS, WHY, carta } from './liga.js';

export const menus = (K) => {
  const { $, wrap, ui, px, big, icon, stamp, show, main, round, dock, start, wipe, reset, hush, field, place, see, cut, seat, ball, game, team, sound, ICONS, block, PHASES, shout } = K;
  const fine = (text, more) => px(text.toUpperCase(), { lean: false, deep: 1, size: K.wide ? 2 : 1, ...more });
  const line = (text) => (K.pixel ? wrap(text.toUpperCase(), K.wide ? 2 : 1).map((row) => fine(row)).join('') : `<em>${text}</em>`);
  const sign = (name) => (K.pixel ? stamp(ICONS[name], block()) : icon(name));
  const few = (n) => (n < 10000 ? String(n) : `${Math.floor(n / 1000)}K`);
  const purse = () => `<div class="purse" aria-label="${libro.coins} monedas"><i class="coin"></i>${K.pixel ? px(few(libro.coins), { lean: false, rim: false, deep: 0, tone: 'oro' }) : `<b>${few(libro.coins)}</b>`}</div>`;
  const lineup = (cast, z = K.row()) => { field(...cast.map((one) => one.name)); cast.forEach((one, i) => place(one, [0, 3.6, -3.7][i], z - i * 1.6, 0)); Object.assign(ball, { x: 1.9, y: K.R, z: z + 2, free: false, last: null }); seat(); };
  const loading = async (work) => { K.busy = true; const load = $('#carga'), bar = load.querySelector('i'); load.className = 'on'; bar.style.transform = 'scaleX(.1)'; await work((k) => { bar.style.transform = `scaleX(${k})`; return new Promise((done) => setTimeout(done, 20)); }); load.className = ''; K.busy = false; };
  const fresh = () => rivalOf(libro.level, libro.step);
  const canGrow = () => OURS.some((slot) => !figura(starter(slot)) && trainCost(starter(slot)) <= libro.coins), canBuild = () => abierta() && obraCost() <= libro.coins;
  const hub = () => `<div class="bar">${round('vuelve', 'izq', 'Volver')}<h1 class="head">${K.pixel ? px('MI CLUB', { lean: false, rim: false, deep: 0 }) : 'Mi club'}</h1>${purse()}</div>${red.listo ? `<div class="salva">${round('guarda', 'nube', 'Guardar mi club', !libro.seen.guarda && empezado())}</div>` : ''}<div class="dock doors">${K.door('equipo', 'plantel', 'Equipo', { gold: true, sub: `Fuerza ${force()}`, news: canGrow() })}${K.door('estadio', 'estadio', 'Estadio', { sub: SEDES[sedeOf(libro.obras)], news: canBuild() })}</div>`;

  const cuento = {
    enter() { this.i = -1; this.aviso = libro.seen.escala === 1; this.later = this.aviso || libro.level > 1; this.tale = this.aviso ? ['Cambió la escala. Tu equipo vale lo mismo.', 'Y ahora tenés estadio propio.'] : this.later ? [beatOf(libro.level)] : STORY; reset(); hush(); this.next(); cut(); },
    next() {
      this.i++; if (this.i >= this.tale.length) { this.leave(); return; } this.since = 0; const { later } = this, ours = later || this.i == 2; this.cast = ours ? [team.arce, team.sosa, team.vega] : [team.toledo, team.cabrera, team.rios]; this.star = this.cast[0]; lineup(this.cast); K.trophy(!this.aviso && (!ours || later));
      show(`<div class="end tale" role="status">${later && !this.aviso ? line(`Nivel ${libro.level}, ${nombre(libro.level)}`) : ''}${K.pixel ? wrap(this.tale[this.i].toUpperCase(), 2).map((row) => px(row, { lean: false, deep: 1, size: 2 })).join('') : `<b>${this.tale[this.i]}</b>`}</div><button class="skip" data-do="sigue" aria-label="Seguir"></button><div class="dots" aria-hidden="true">${later ? '' : STORY.map((_, i) => `<i${i == this.i ? ' class="on"' : ''}></i>`).join('')}</div>`); see(this.view()); if (this.i == 2) { cut(); sound.crowd(0.2, 2); }
    },
    view() { return PHASES.fin.view.call(this); },
    step(dt) { this.since += dt; const { later } = this, ours = later || this.i == 2; this.cast.forEach((one, i) => { one.face = 0; one.state = later ? { face: 'smile' } : ours ? { face: 'grit', brace: 0.2 } : { cheer: this.i == 0 ? 1 : 0, lead: i ? 0 : 1, face: 'joy' }; }); see(this.view(), 3); if (this.since > (ours ? 2.6 : 3.4)) this.next(); },
    leave() { if (this.gone) return; this.gone = true; const straight = !libro.seen.cuento; libro.seen.cuento = true; libro.seen.torneo = libro.level; if (this.aviso) libro.seen.escala = 2; guardar(); wipe(() => { K.trophy(false); start('copa', { straight }); }); },
    press() { sound.pop(); this.next(); }, down() { this.press(); }, key(code) { if (/Enter|Space|ArrowRight/.test(code)) this.press(); if (code == 'Escape') this.leave(); },
  };

  const copa = {
    enter() {
      Object.assign(game, { us: 0, them: 0, solo: null, pens: null, watch: false }); if (libro.seen.escala === 1 || (libro.level > 1 && !libro.step && libro.seen.torneo != libro.level)) { start('cuento'); return; } if (!libro.obras && libro.round && canBuild() && !libro.seen.obra) { start('estadio', { from: 'copa' }); return; }
      reset(); hush(); K.paint(); const foes = fresh(); if (!game.rival || game.rival.key != foes.key) { loading((tell) => K.enlist(foes, tell)).then(() => { if (!this.straight) { start('copa'); return; } K.begin(); shout(foes.name); }); return; }
      this.cast = [team.toledo, team.cabrera, team.rios]; this.star = this.cast[0]; lineup(this.cast); const { level, w, l, espina } = libro, trait = traitOf(foes), dark = foes.ink == '#23222e', letter = K.pixel ? px(foes.name[0], { lean: false, rim: false, deep: 0, size: 2, tone: dark ? 'tinta' : 'blanco' }) : foes.name[0];
      const steps = Array.from({ length: NEED + 1 }, (_, i) => { const what = i < w ? 'won' : i == w ? 'now' : 'far', cup = i == NEED; return `<li class="${what}${cup ? ' cup' : ''}" style="--hue:${i == w ? foes.hue : '#23222e'};--on:${i == w ? foes.ink : '#f6f0e2'}"><i>${i < w ? sign('listo') : cup ? sign('copa') : i == w ? letter : ''}</i></li>`; }).join(''), falls = Array.from({ length: NEED }, (_, i) => `<i class="${i < l ? 'on' : ''}">${sign('cruz')}</i>`).join('');
      const head = foes.last ? `Final, ${SEDES[sedeOf(donde())]}` : `Nivel ${level}, ${nombre(level)}`, ours = force(), chip = (label, n, cls) => `<span class="chip ${cls}">${K.pixel ? px(`${label} ${n}`.toUpperCase(), { lean: false, rim: false, deep: 0, tone: cls == 'they' && dark ? 'tinta' : 'blanco' }) : `${label} <b>${n}</b>`}</span>`;
      const said = espina && espina.key == foes.key ? `Nos dejó afuera ${espina.them} a ${espina.us}` : level == 1 && !foes.last && libro.round < 3 ? 'Ganá 3 y jugás la final' : `“${foes.said}”`;
      show(`<div class="bar">${round('casa', 'izq', 'Volver al inicio')}<i class="gap"></i>${purse()}</div><div class="end road">${line(head)}${K.pixel ? big(foes.name, 'oro', 5) : `<b>${foes.name}</b>`}<span class="quote">${line(said)}</span><div class="chips2" aria-label="Fuerza">${chip('Ellos', foes.force, 'they')}${chip('Nosotros', ours, 'we')}<span class="chip trait">${sign(trait)}${K.pixel ? px(TRAITS[trait][0].toUpperCase(), { lean: false, rim: false, deep: 0 }) : TRAITS[trait][0]}</span></div></div>${dock('vamos', 'play', 'Jugar', round('equipo', 'plantel', 'Tu equipo', canGrow()) + round('estadio', 'estadio', 'Estadio', canBuild()), `<div class="tramo"><ol class="steps" role="img" aria-label="${foes.last ? 'La final' : `${w} de ${NEED} triunfos para la final`}">${steps}</ol><div class="falls" role="img" aria-label="${l} de ${NEED} derrotas">${falls}</div></div>`)}`); see(this.view()); cut();
    },
    view() { return this.star ? PHASES.fin.view.call(this) : K.eye.want; },
    step() { if (!this.cast) return; this.cast.forEach((one, i) => { one.face = 0.1 - i * 0.2; one.state = { face: i ? 'grit' : 'smile' }; }); see(this.view(), 3); },
    press(what) { if (this.gone) return; this.gone = true; sound.wake(); sound.pop(); wipe(() => (what == 'casa' ? start('inicio') : /^(equipo|estadio)$/.test(what) ? start(what, { from: 'copa' }) : K.begin())); },
    key(code) { if (code == 'Enter' || code == 'Space') this.press('vamos'); if (code == 'Escape') this.press('casa'); },
  };

  const equipo = {
    enter() { reset(); hush(); K.paint(true); this.turn = 0; this.tab = this.tab || 'mio'; this.i = 0; K.wantTempo(1); this.draw(); cut(); },
    list() { return this.tab == 'mio' ? OURS.map(starter) : market(); },
    five(list) { return `<div class="five" role="group" aria-label="Jugadores">${list.map((one, i) => `<button data-do="ver${i}" aria-pressed="${i == this.i}" aria-label="${shownBody(one, plays(one.id) || one.slot).name}, ${TITLE[JOB[one.slot]]}, ${one.n}">${K.pixel ? px(String(one.n), { lean: false, rim: false, deep: 0, tone: i == this.i ? 'tinta' : 'blanco' }) : one.n}</button>`).join('')}</div>`; },
    draw(mood = 'smile') {
      const list = this.list(); this.i = Math.min(this.i, Math.max(0, list.length - 1)); const one = (this.one = list[this.i]); this.since = 0; this.mood = mood;
      const tabs = `<div class="tabs" role="group" aria-label="Ver">${[['mio', 'Equipo'], ['fichajes', 'Fichajes']].map(([id, text]) => `<button data-do="${id}" aria-pressed="${this.tab == id}">${K.pixel ? px(text.toUpperCase(), { lean: false, rim: false, deep: 0, tone: this.tab == id ? 'tinta' : 'blanco' }) : text}</button>`).join('')}</div>`, bar = `<div class="bar">${round('vuelve', 'izq', 'Volver')}${tabs}${purse()}</div>`;
      if (!one) { show(`${bar}<div class="end road">${line('Nadie te mejora. Jugá y vienen más.')}</div>`); return; }
      const slot = plays(one.id), who = slot || 'prueba', job = JOB[one.slot]; if (!slot) K.guest(shownBody(one, one.slot)); this.star = team[who]; if (this.shown != who + one.id) { this.shown = who + one.id; field(who); place(this.star, 0, K.row(), 0); Object.assign(ball, { x: 2, y: K.R, z: K.row() + 1.4, free: false, last: null }); seat(); } const { name } = CAST[who];
      const mine = this.tab == 'mio', top = mine && figura(one), out = mine ? null : sale(one), leaves = out && shownBody(out, plays(out.id)).name, sure = this.sure == one.id, cost = top ? 0 : mine ? trainCost(one) : precio(one), poor = top || libro.coins < cost, act = mine ? ['entrena', 'subir', 'Entrenar'] : ['ficha', 'fichar', sure ? 'Sí, fichar' : 'Fichar'], left = cost - libro.coins, note = top ? 'Ya es figura acá. Subí y sale menos.' : sure ? `${leaves} se va del club` : poor ? (left == 1 ? 'Te falta 1 moneda' : `Te faltan ${left} monedas`) : mine ? GIVES[job] : `Por ${leaves}, ${out.n}`;
      show(`${bar}<div class="end road">${line(`${TITLE[job]}${habil(one) ? ' hábil' : ''}`)}${K.pixel ? big(name, 'oro', 3) : `<b>${name}</b>`}<div class="level">${K.pixel ? px(String(one.n), { size: 3, tone: 'blanco', lean: false }) : `<b>${one.n}</b>`}</div><span>${line(note)}</span></div><div class="dock">${this.five(list)}<div class="go">${round('izq', 'izq', 'Anterior')}${main(act[0], act[1], act[2], { cost, off: poor })}${round('der', 'der', 'Siguiente')}</div></div>`); see(this.view(), 6);
    },
    view() { return this.star ? PHASES.fin.view.call({ ...this, cast: [1], solo: true }) : K.eye.want; },
    step(dt) { this.since += dt; if (!this.star) return; if (!this.drag) this.turn *= Math.exp(-dt * 2); this.star.face = null; this.star.body.face = this.star.body.group.rotation.y = this.turn; this.star.state = this.mood == 'joy' && this.since < 1.3 ? { cheer: 1, face: 'joy' } : { face: this.since % 6 > 4 ? 'grit' : 'smile' }; see(this.view(), 6); },
    press(what) {
      const { one } = this, now = performance.now(), deal = /^(entrena|ficha)$/.test(what); if (this.gone || (deal && now - (this.done || -1e4) < (what == this.last && what == 'entrena' ? 0 : 450))) return; if (deal) { this.last = what; this.done = now; } if (what != 'ficha') this.sure = null;
      if (what == 'vuelve') { this.gone = true; sound.pop(); wipe(() => { K.guest(null); start(this.from || 'inicio'); }); return; }
      if (what == 'izq' || what == 'der') { sound.pop(); const n = this.list().length; this.i = (this.i + (what == 'der' ? 1 : n - 1)) % n; this.draw(); }
      if (/^ver/.test(what)) { sound.pop(); this.i = +what.slice(3); this.draw(); }
      if (what == 'mio' || what == 'fichajes') { sound.pop(); this.tab = what; this.i = 0; this.draw(); }
      if (what == 'entrena') { if (train(one)) { sound.pop(); sound.crowd(0.06, 0.8); K.buzz(12); this.draw('joy'); const node = ui.querySelector('.level'); if (!K.calm && node) node.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); } else this.deny(); }
      if (what == 'ficha') { if (libro.coins < precio(one)) { this.deny(); return; } if (OURS.includes(sale(one).id) && this.sure != one.id) { this.sure = one.id; sound.pop(); this.draw(); } else { const slot = buy(one); if (!slot) { this.deny(); return; } this.sure = null; sound.crowd(0.2, 1.6); K.dress(slot); this.tab = 'mio'; this.land(one); } }
      const next = ui.querySelector(`[data-do=${what}]`); if (next && K.keyed()) next.focus({ preventScroll: true });
    },
    land(one) { this.shown = null; this.i = this.list().findIndex((other) => other.id == one.id); this.turn = 0; sound.pop(); this.draw('joy'); },
    deny() { sound.tone(240, 150, 0.1, 0.16); const node = ui.querySelector('.purse'); if (!K.calm) node.animate([0, -5, 5, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 240 }); },
    down(x) { this.drag = { x, turn: this.turn }; }, move(x) { if (this.drag) this.turn = this.drag.turn + (x - this.drag.x) * 0.012; }, up() { this.drag = null; }, cancel() { this.drag = null; },
    key(code) { if (code == 'ArrowLeft') this.press('izq'); if (code == 'ArrowRight') this.press('der'); if (code == 'Escape') this.press('vuelve'); },
  };

  const estadio = {
    enter() { reset(); hush(); K.wantTempo(1); K.paint(true); this.t = 0; this.first = !libro.seen.obra; libro.seen.obra = true; guardar(); field(); this.draw(); see(this.view()); cut(); },
    draw() {
      const next = obra(libro.obras + 1), now = obra(libro.obras), open = abierta(), cost = obraCost(), left = cost - libro.coins, bar = `<div class="bar">${round('vuelve', 'izq', 'Volver')}<h1 class="head">${K.pixel ? px(SEDES[sedeOf(libro.obras)].toUpperCase(), { lean: false, rim: false, deep: 0 }) : SEDES[sedeOf(libro.obras)]}</h1>${purse()}</div>`, many = (n) => n.toLocaleString('es-AR'); this.built = 0;
      const note = !open ? `Se abre en el nivel ${libro.level + 1}` : left > 0 ? (left == 1 ? 'Te falta 1 moneda' : `Te faltan ${left} monedas`) : this.first ? 'Más gente, más monedas' : '';
      show(`${bar}<div class="end road">${K.pixel ? big(next.name, 'oro', 3) : `<b>${next.name}</b>`}<span class="told">${line(`Entran ${many(next.gente - now.gente)} más`)}${note ? line(note) : ''}</span></div>${open ? `<div class="dock"><div class="go">${main('construye', 'construir', 'Construir', { cost, off: left > 0 })}</div></div>` : dock('juega', 'play', 'Jugar')}`);
    },
    view() { const a = Math.sin(this.t * 0.16) * 4; return K.pixel ? { at: new T.Vector3((K.wide ? 46 : 42) + a, K.wide ? 44 : 56, K.wide ? 84 : 100), look: new T.Vector3(K.wide ? -4 : -7, K.wide ? 6 : 8, 8), fov: K.wide ? 40 : 58 } : { at: new T.Vector3((K.wide ? 17 : 19) + a, K.wide ? 9 : 10, K.wide ? 36 : 40), look: new T.Vector3(K.wide ? -13 : -10, K.wide ? 8 : 9, -8), fov: K.wide ? 50 : 72, blur: 0, focus: new T.Vector3(0, 4, 0) }; },
    step(dt) { this.t += dt; K.world.happy = this.built > 0; if (this.built > 0) { this.built -= dt; if (this.built <= 0) { K.world.happy = false; this.draw(); } } see(this.view(), 3); },
    press(what) {
      if (this.gone) return; if (what == 'vuelve' || what == 'juega') { this.gone = true; K.world.happy = false; sound.pop(); wipe(() => start(what == 'juega' ? 'copa' : this.from || 'miclub')); return; }
      if (what != 'construye' || this.built > 0) return; if (!construir()) { equipo.deny(); return; } const done = obra(libro.obras); this.first = false; this.built = 2.4; sound.pop(); K.buzz(30);
      show(''); wipe(() => { if (K.phase != this) return; K.paint(true); sound.crowd(0.35, 2.4); shout(done.muda ? `¡${done.name}!` : done.name, 'oro'); this.built = 2.4; });
    },
    key(code) { if (/Enter|Space/.test(code)) { const node = ui.querySelector('.main'); if (node) this.press(node.dataset.do); } if (code == 'Escape') this.press('vuelve'); },
  };

  const voto = {
    enter() { hush(); libro.seen.voto = true; guardar(); this.ask(); },
    view() { return PHASES.fin.view.call(this); },
    ask() { const card = (id) => `<button class="card" data-do="${id}" aria-label="${LOOKS[id]}"><img alt="" src="${TAPAS[id]}"><span>${LOOKS[id]}</span></button>`; show(`<div class="ballot">${K.title('¿Cuál te gusta más?')}<div class="pair">${['potrero', 'pixel'].sort(() => Math.random() - 0.5).map(card).join('')}</div><button class="other" data-do="ambos">Me gustan los dos</button><button class="later" data-do="seguir">Ahora no</button></div>`); },
    why() { show(`<div class="ballot">${K.title('¿Qué te gustó?')}<div class="chips" role="group" aria-label="Motivos">${WHY.map((text, i) => `<button data-do="por${i}" aria-pressed="${libro.why.includes(text)}">${text}</button>`).join('')}</div>${main('mandar', 'mandar', 'Compartir')}<button class="other" data-do="seguir">Seguir jugando</button></div>`); },
    step() { this.cast.forEach((one) => { one.state = { face: 'smile' }; }); },
    press(what) {
      sound.pop(); if (/potrero|pixel|ambos/.test(what)) { libro.vote = what; guardar(); this.why(); ui.querySelector('.chips button').focus({ preventScroll: true }); return; }
      if (/^por/.test(what)) { const text = WHY[+what[3]]; libro.why = libro.why.includes(text) ? libro.why.filter((one) => one != text) : [...libro.why, text]; guardar(); ui.querySelector(`[data-do=${what}]`).setAttribute('aria-pressed', libro.why.includes(text)); return; }
      if (what == 'mandar') { this.send(); return; } if (!this.gone) { this.gone = true; wipe(() => start('copa')); }
    },
    key(code) { if (code == 'Escape') this.press('seguir'); },
    async send() { const text = carta(), done = (word) => { const node = ui.querySelector('.main'); if (node && K.phase == this) node.outerHTML = main('mandar', 'listo', word); }; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ text }); done('Listo'); return; } } catch (e) { if (e.name == 'AbortError') return; } try { await navigator.clipboard.writeText(text); done('Copiado'); } catch { if (ui.querySelector('textarea')) return; ui.querySelector('.ballot').insertAdjacentHTML('beforeend', '<textarea readonly rows="6" aria-label="Tu voto para copiar"></textarea>'); const box = ui.querySelector('textarea'); box.value = text; box.select(); } },
  };
  return { cuento, copa, equipo, estadio, voto, hub, canBuild, canGrow, fresh, purse, lineup, loading, line };
};
