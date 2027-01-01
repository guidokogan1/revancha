import * as T from 'three';
import { CAST } from './gente.js';
import { STORY } from './datos.js';
import { TAPAS } from './tapas.js';
import { red } from './red.js';
import { empezado } from './copia.js';
import { SEDES, obra, sedeOf, llena } from './sedes.js';
import { OURS, habil, JOB, TITLE, GIVES, TRAITS, libro, guardar, rivalOf, starter, plays, force, beatOf, train, trainCost, figura, market, buy, sale, precio, obraCost, abierta, construir, donde, propia, nombre, NEED, FINAL, shownBody, traitOf, LOOKS, WHY, carta, visten, tengo, comprar, usar, ropaCost, tratos, sponsor, faltaSponsor, cambiable, firmar, NIVEL, hoy, delDia, ficha, quedo, diceQuedo } from './liga.js';
import { REMERAS, PELOTAS, remera, pelota } from './ropa.js';

export const menus = (K) => {
  const { $, wrap, ui, px, big, icon, stamp, show, main, round, dock, start, wipe, reset, hush, field, place, see, cut, seat, ball, game, team, sound, ICONS, block, PHASES, shout } = K;
  const fine = (text, more) => px(text.toUpperCase(), { lean: false, deep: 1, size: K.wide ? 2 : 1, ...more }).replace('class="px"', 'class="px nota"');
  const line = (text) => (K.pixel ? `<span class="renglon">${wrap(text.toUpperCase(), K.wide ? 2 : 1).map((row) => fine(row)).join('')}</span>` : `<em>${text}</em>`);
  const sign = (name) => (K.pixel ? stamp(ICONS[name], block()) : icon(name));
  const few = (n) => (n < 10000 ? n.toLocaleString('es-AR') : `${Math.floor(n / 1000)}K`);
  const purse = () => `<div class="purse" aria-label="${libro.coins} ${libro.coins == 1 ? 'moneda' : 'monedas'}"><i class="coin"></i>${K.pixel ? px(few(libro.coins), { lean: false, rim: false, deep: 0, tone: 'oro' }) : `<b>${few(libro.coins)}</b>`}</div>`;
  const lineup = (cast, z = K.row()) => { field(...cast.map((one) => one.name)); cast.forEach((one, i) => place(one, [0, 3.6, -3.7][i], z - i * 1.6, 0)); Object.assign(ball, { x: 1.9, y: K.R, z: z + 2, free: false, last: null }); seat(); };
  const loading = async (work) => { K.busy = true; const load = $('#carga'), bar = load.querySelector('i'); load.className = 'on'; bar.style.transform = 'scaleX(.1)'; await work((k) => { bar.style.transform = `scaleX(${k})`; return new Promise((done) => setTimeout(done, 20)); }); load.className = ''; K.busy = false; };
  const fresh = () => visten(rivalOf(libro.level, libro.step));
  const says = (text, tone = 'blanco') => (K.pixel ? px(text.toUpperCase(), { lean: false, rim: false, deep: 0, tone }) : text), head = (text) => `<div class="bar">${round('vuelve', 'izq', 'Volver')}<h1 class="head">${says(text)}</h1>${purse()}</div>`;
  const canGrow = () => OURS.some((slot) => !figura(starter(slot)) && trainCost(starter(slot)) <= libro.coins), canBuild = () => abierta() && obraCost() <= libro.coins;
  const hub = () => `<div class="bar">${round('vuelve', 'izq', 'Volver')}<h1 class="head">${K.pixel ? px('MI CLUB', { lean: false, rim: false, deep: 0 }) : 'Mi club'}</h1>${purse()}</div>${red.listo ? `<div class="salva">${round('guarda', 'nube', 'Guardar mi club', !libro.seen.guarda && empezado())}</div>` : ''}<div class="dock doors">${K.door('equipo', 'plantel', 'Equipo', { gold: true, sub: `Fuerza ${force()}`, news: canGrow() })}${K.door('estadio', 'estadio', 'Estadio', { sub: SEDES[sedeOf(libro.obras)], news: canBuild() })}${K.door('vestuario', 'remera', 'Vestuario', { sub: remera(libro.remera).name })}</div>`;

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
      Object.assign(game, { us: 0, them: 0, solo: null, pens: null, watch: false }); if (libro.seen.escala === 1 || (libro.level > 1 && !libro.step && libro.seen.torneo != libro.level)) { start('cuento'); return; } if (faltaSponsor()) { start('sponsor', { from: 'copa' }); return; } if (!libro.obras && libro.round && canBuild() && !libro.seen.obra) { start('estadio', { from: 'copa' }); return; }
      reset(); hush(); K.paint(); const foes = fresh(); if (!game.rival || game.rival.key != foes.key || game.rival.vs != foes.vs) { loading((tell) => K.enlist(foes, tell)).then(() => { if (!this.straight) { start('copa'); return; } K.begin(); shout(foes.name); }); return; }
      this.cast = [team.toledo, team.cabrera, team.rios]; this.star = this.cast[0]; lineup(this.cast); const { level, w, l, espina } = libro, trait = traitOf(foes), dark = foes.ink == '#23222e', letter = K.pixel ? px(foes.name[0], { lean: false, rim: false, deep: 0, size: 2, tone: dark ? 'tinta' : 'blanco' }) : foes.name[0];
      const steps = Array.from({ length: NEED + 1 }, (_, i) => { const what = i < w ? 'won' : i == w ? 'now' : 'far', cup = i == NEED; return `<li class="${what}${cup ? ' cup' : ''}" style="--hue:${i == w ? foes.hue : '#23222e'};--on:${i == w ? foes.ink : '#f6f0e2'}"><i>${i < w ? sign('listo') : cup ? sign('copa') : i == w ? letter : ''}</i></li>`; }).join(''), falls = Array.from({ length: NEED }, (_, i) => `<i class="${i < l ? 'on' : ''}">${sign('cruz')}</i>`).join('');
      const head = foes.last ? `Final, ${SEDES[sedeOf(donde())]}` : `Nivel ${level}, ${nombre(level)}`, ours = force(), chip = (label, n, cls) => `<span class="chip ${cls}">${K.pixel ? px(`${label} ${n}`.toUpperCase(), { lean: false, rim: false, deep: 0, tone: cls == 'they' && dark ? 'tinta' : 'blanco' }) : `${label} <b>${n}</b>`}</span>`;
      const half = quedo(ficha()), said = half ? diceQuedo(half) : espina && espina.key == foes.key ? `Nos dejó afuera ${espina.them} a ${espina.us}` : level == 1 && !foes.last && libro.round < 3 ? 'Ganá 3 y jugás la final' : `“${foes.said}”`;
      show(`<div class="bar">${round('casa', 'izq', 'Volver al inicio')}<i class="gap"></i>${purse()}</div><div class="end road">${line(head)}${K.pixel ? big(foes.name, 'oro', 5) : `<b>${foes.name}</b>`}<span class="quote">${line(said)}</span><div class="chips2" aria-label="Fuerza">${chip('Ellos', foes.force, 'they')}${chip('Nosotros', ours, 'we')}<span class="chip trait">${sign(trait)}${K.pixel ? px(TRAITS[trait][0].toUpperCase(), { lean: false, rim: false, deep: 0 }) : TRAITS[trait][0]}</span></div></div>${dock('vamos', 'play', half ? 'Seguir' : 'Jugar', round('equipo', 'plantel', 'Tu equipo', canGrow()) + round('estadio', 'estadio', 'Estadio', canBuild()), `<div class="tramo"><ol class="steps" role="img" aria-label="${foes.last ? 'La final' : `${w} de ${NEED} triunfos para la final`}">${steps}</ol><div class="falls" role="img" aria-label="${l} de ${NEED} derrotas">${falls}</div></div>`)}`); see(this.view()); cut();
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
      const mine = this.tab == 'mio', top = mine && figura(one), out = mine ? null : sale(one), leaves = out && shownBody(out, plays(out.id)).name, sure = this.sure == one.id, cost = top ? 0 : mine ? trainCost(one) : precio(one), poor = top || libro.coins < cost, act = mine ? ['entrena', 'subir', 'Entrenar'] : ['ficha', 'fichar', sure ? 'Sí, fichar' : 'Fichar'], left = cost - libro.coins, less = poor && !top && !sure ? (left == 1 ? 'Te falta 1 moneda' : `Te faltan ${left.toLocaleString('es-AR')} monedas`) : '', note = top ? 'Ya es figura acá. Subí y sale menos.' : sure ? `${leaves} se va del club` : mine ? GIVES[job] : `Por ${leaves}, ${out.n}`;
      show(`${bar}<div class="end road">${line(`${TITLE[job]}${habil(one) ? ' hábil' : ''}`)}${K.pixel ? big(name, 'oro', 3) : `<b>${name}</b>`}<div class="level">${K.pixel ? px(String(one.n), { size: 3, tone: 'blanco', lean: false }) : `<b>${one.n}</b>`}</div><span class="told">${line(note)}${less && line(less)}</span></div><div class="dock">${this.five(list)}<div class="go">${round('izq', 'izq', 'Anterior')}${main(act[0], act[1], act[2], { cost, off: poor })}${round('der', 'der', 'Siguiente')}</div></div>`); see(this.view(), 6);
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
      const deal = libro.level > 1 ? round('sponsor', 'sponsor', 'Sponsor', faltaSponsor()) : ''; const note = !open ? `Se abre en el nivel ${libro.level + 1}` : left > 0 ? (left == 1 ? 'Te falta 1 moneda' : `Te faltan ${left.toLocaleString('es-AR')} monedas`) : this.first ? 'Más gente, más monedas' : '';
      show(`${bar}<div class="end road">${K.pixel ? big(next.name, 'oro', 3) : `<b>${next.name}</b>`}<span class="told">${line(`Entran ${many(next.gente - now.gente)} más`)}${note ? line(note) : ''}</span></div>${open ? `<div class="dock"><div class="go">${main('construye', 'construir', 'Construir', { cost, off: left > 0 })}${deal}</div></div>` : dock('juega', 'play', 'Jugar', deal)}`);
    },
    view() { const a = Math.sin(this.t * 0.16) * 4; return K.pixel ? { at: new T.Vector3((K.wide ? 46 : 42) + a, K.wide ? 44 : 56, K.wide ? 84 : 100), look: new T.Vector3(K.wide ? -4 : -7, K.wide ? 6 : 8, 8), fov: K.wide ? 40 : 58 } : { at: new T.Vector3((K.wide ? 17 : 19) + a, K.wide ? 9 : 10, K.wide ? 36 : 40), look: new T.Vector3(K.wide ? -13 : -10, K.wide ? 8 : 9, -8), fov: K.wide ? 50 : 72, blur: 0, focus: new T.Vector3(0, 4, 0) }; },
    step(dt) { this.t += dt; K.world.happy = this.built > 0; if (this.built > 0) { this.built -= dt; if (this.built <= 0) { K.world.happy = false; this.draw(); } } see(this.view(), 3); },
    press(what) {
      if (this.gone) return; if (what == 'sponsor') { this.gone = true; sound.pop(); wipe(() => start('sponsor', { from: 'estadio', luego: this.from })); return; } if (what == 'vuelve' || what == 'juega') { this.gone = true; K.world.happy = false; sound.pop(); wipe(() => start(what == 'juega' ? 'copa' : this.from || 'miclub')); return; }
      if (what != 'construye' || this.built > 0) return; if (!construir()) { equipo.deny(); return; } const done = obra(libro.obras); this.first = false; this.built = 2.4; sound.pop(); K.buzz(30);
      show(''); wipe(() => { if (K.phase != this) return; K.paint(true); sound.crowd(0.35, 2.4); shout(done.muda ? `¡${done.name}!` : done.name, 'oro'); this.built = 2.4; });
    },
    key(code) { if (/Enter|Space/.test(code)) { const node = ui.querySelector('.main'); if (node) this.press(node.dataset.do); } if (code == 'Escape') this.press('vuelve'); },
  };

  const manda = async (phase, text) => {
    const done = (word) => { const node = ui.querySelector('.main'); if (node && K.phase == phase) node.outerHTML = main('comparte', 'listo', word); };
    try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ text }); done('Listo'); return; } } catch (e) { if (e.name == 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); done('Copiado'); } catch { if (ui.querySelector('.field')) return; ui.querySelector('.dock').insertAdjacentHTML('afterbegin', `<input class="field" readonly aria-label="Tu resultado para copiar" value="${text.replace(/\n/g, ' ')}">`); ui.querySelector('.field').select(); }
  };

  const sponsor1 = {
    enter() { reset(); hush(); K.paint(true); this.cast = [team.arce, team.sosa, team.vega]; this.star = this.cast[0]; lineup(this.cast); this.draw(); see(this.view()); cut(); },
    draw() {
      const now = sponsor(), open = cambiable(), first = !libro.seen.sponsor; this.list = tratos();
      if (!open) { show(`${head('Sponsor')}<div class="end road">${K.pixel ? big(now.name, 'oro', 3) : `<b>${now.name}</b>`}<span class="told">${line(now.dice)}${line('Firmado por este nivel')}</span></div>${dock('vuelve', 'listo', 'Listo')}`); return; }
      show(`${this.from == 'copa' ? `<div class="bar"><h1 class="head">${says('Sponsor')}</h1><i class="gap"></i>${purse()}</div>` : head('Sponsor')}<div class="end road"><span class="told">${line(first ? 'Dos marcas quieren tu cartel' : '¿Quién te banca este nivel?')}</span></div><div class="dock doors">${this.list.map((one, i) => K.door(`firma${i}`, now && now.kind == one.kind ? 'listo' : one.pic, one.name, { sub: one.dice, gold: now ? now.kind == one.kind : false })).join('')}</div>`);
    },
    view() { return PHASES.fin.view.call(this); },
    step() { this.cast.forEach((one, i) => { one.face = 0.1 - i * 0.2; one.state = this.done ? { cheer: 1, face: 'joy' } : { face: 'smile' }; }); see(this.view(), 3); },
    leave() { if (this.gone) return; this.gone = true; const { from = 'miclub', luego } = this; wipe(() => start(from, from == 'estadio' ? { from: luego } : {})); },
    press(what) {
      if (this.gone || this.done) return; if (what == 'vuelve') { sound.pop(); this.leave(); return; } if (!/^firma/.test(what) || !firmar(this.list[+what[5]])) return;
      libro.seen.sponsor = true; guardar(); this.done = true; sound.pop(); sound.crowd(0.2, 1.6); K.buzz(20); shout('¡Firmado!', 'oro'); K.paint(true); ui.querySelectorAll('.door').forEach((node) => { node.disabled = true; node.classList.toggle('gold', node.dataset.do == what); }); setTimeout(() => K.phase == this && this.leave(), K.calm ? 500 : 1100);
    },
    key(code) { if (code == 'Escape' && this.from != 'copa') this.press('vuelve'); if (code == 'Escape' && !cambiable()) this.press('vuelve'); },
  };

  const vestuario = {
    enter() { reset(); hush(); K.paint(true); this.turn = 0; this.tab = this.ver || 'remera'; this.i = this.ver ? PELOTAS.findIndex((one) => one.id == 'copera') : REMERAS.indexOf(remera(libro.remera)); this.first = !libro.seen.vestuario; libro.seen.vestuario = true; guardar(); K.wantTempo(1); this.draw(); cut(); },
    list() { return this.tab == 'remera' ? REMERAS : PELOTAS; },
    draw(mood = 'smile') {
      const list = this.list(), one = (this.one = list[this.i]), shirt = this.tab == 'remera', { arce } = team; this.since = 0; this.mood = mood; this.star = arce;
      if (shirt) { K.viste('arce', one.id); field('arce'); } else { field(); K.world.pelota(one); } place(arce, 0, K.row(), 0); ball.mesh.scale.setScalar(shirt ? 1 : K.pixel ? 2.6 : 3.1); Object.assign(ball, shirt ? { x: 2, y: K.R, z: K.row() + 1.4 } : { x: 0, y: 3.4, z: K.row() }, { free: false, last: null }); if (shirt) seat();
      const mine = tengo(one), on = libro[this.tab] == one.id, cost = mine || one.gana ? 0 : ropaCost(), left = cost - libro.coins, poor = left > 0, note = on ? (this.first ? 'Cambia cómo se ve, no cómo juega' : shirt ? 'La que usan hoy' : 'La que usás hoy') : mine ? 'Ya es tuya' : one.gana || (poor ? (left == 1 ? 'Te falta 1 moneda' : `Te faltan ${left.toLocaleString('es-AR')} monedas`) : shirt ? 'Para todo el equipo' : 'Para todos tus partidos');
      const tabs = `<div class="tabs" role="group" aria-label="Ver">${[['remera', 'Camiseta'], ['pelota', 'Pelota']].map(([id, text]) => `<button data-do="${id}" aria-pressed="${this.tab == id}">${says(text, this.tab == id ? 'tinta' : 'blanco')}</button>`).join('')}</div>`, act = on ? main('usa', 'listo', shirt ? 'Puesta' : 'En juego', { off: true }) : mine ? main('usa', 'listo', 'Usar') : one.gana ? main('usa', 'cerrado', 'Cerrada', { off: true }) : main('compra', this.tab, 'Comprar', { cost, off: poor });
      show(`<div class="bar">${round('vuelve', 'izq', 'Volver')}${tabs}${purse()}</div><div class="end road">${K.pixel ? big(one.name, 'oro', 3) : `<b>${one.name}</b>`}<span class="told">${line(note)}</span></div><div class="dock"><div class="dots" role="img" aria-label="${this.i + 1} de ${list.length}">${list.map((other, i) => `<i class="${i == this.i ? 'on' : ''}${tengo(other) ? ' mia' : ''}"></i>`).join('')}</div><div class="go">${round('izq', 'izq', 'Anterior')}${act}${round('der', 'der', 'Siguiente')}</div></div>`); see(this.view(), 6);
    },
    view() { return PHASES.fin.view.call({ ...this, cast: [1], solo: true }); },
    step(dt) { this.since += dt; if (this.tab == 'remera') equipo.step.call(this, 0); else { if (!this.drag) this.turn += dt * 0.9; ball.y = 3.4 + (K.calm ? 0 : Math.sin(this.since * 1.6) * 0.12); ball.turn.setFromEuler(new T.Euler(0.45, this.turn, 0.2)); see(this.view(), 6); } },
    press(what) {
      if (this.gone) return; const { one } = this, n = this.list().length; if (what == 'vuelve') { this.gone = true; sound.pop(); wipe(() => { OURS.forEach((slot) => K.viste(slot)); K.paint(true); start(this.from || 'miclub'); }); return; }
      if (what == 'izq' || what == 'der') { sound.pop(); this.i = (this.i + (what == 'der' ? 1 : n - 1)) % n; this.draw(); }
      if (what == 'remera' || what == 'pelota') { sound.pop(); this.tab = what; this.turn = 0; this.i = this.list().findIndex((other) => other.id == libro[what]); this.draw(); }
      if (what == 'usa') { if (libro[this.tab] == one.id || !usar(one)) { equipo.deny(); return; } sound.pop(); K.buzz(12); this.draw('joy'); }
      if (what == 'compra') { if (!comprar(one)) { equipo.deny(); return; } sound.pop(); sound.crowd(0.15, 1.2); K.buzz(20); this.draw('joy'); }
      const next = ui.querySelector(`[data-do=${what}]`) || ui.querySelector('.main'); if (next && K.keyed()) next.focus({ preventScroll: true });
    },
    down: equipo.down, move: equipo.move, up: equipo.up, cancel: equipo.cancel, key: equipo.key,
  };

  const ROWS = [['min', 'Duración', [[1, '1 minuto'], [2, '2 minutos'], [3, '3 minutos']]], ['sede', 'Cancha', [[-1, 'Sorpresa'], ...SEDES.map((name, i) => [i, name])]], ['pelota', 'Pelota', PELOTAS.map(({ id, name }) => [id, name])], ['men', 'Jugadores', Object.entries(NIVEL).map(([id, { name }]) => [id, name])]];
  const rapido = {
    enter() { reset(); hush(); K.wantTempo(1); game.rapido = null; field(); this.t = 0; this.pick = { ...libro.quick, pelota: libro.quick.pelota || libro.pelota }; this.look(); this.draw(); see(this.view()); cut(); },
    look() { const { sede } = this.pick; K.world.place(sede < 0 ? propia() : llena(sede), null); K.world.pelota(pelota(this.pick.pelota)); ball.mesh.scale.setScalar(K.pixel ? 2.4 : 2); },
    draw() {
      const rows = ROWS.map(([key, name, list]) => { const [, now] = list.find(([id]) => id === this.pick[key]) || list[0]; return `<div class="fila" role="group" aria-label="${name}"><small>${says(name)}</small>${round(`${key}-`, 'izq', `${name}, anterior`)}<b aria-live="polite">${says(now)}</b>${round(`${key}+`, 'der', `${name}, siguiente`)}</div>`; }).join('');
      show(`${K.top('Partido rápido')}<div class="dock elige"><div class="filas">${rows}</div><div class="go">${main('juega', 'play', 'Jugar')}</div></div>`); this.fit();
    },
    fit() { const node = ui.querySelector('.dock'); this.low = node ? K.H - node.getBoundingClientRect().top : 300; },
    view() { return estadio.view.call(this); },
    step(dt) { this.t += dt; const shot = this.view(), way = shot.look.clone().sub(shot.at).normalize(), side = new T.Vector3(-way.z, 0, way.x).normalize(), up = new T.Vector3().crossVectors(side, way), far = K.pixel ? 26 : 13, tall = Math.tan((shot.fov * Math.PI) / 360) * far, open = K.wide ? 0 : this.low / K.H, spot = shot.at.clone().addScaledVector(way, far).addScaledVector(up, tall * (K.wide ? -0.45 : 2 * open - 0.8)).addScaledVector(side, (tall * K.W) / K.H * (K.wide ? 0.55 : -0.48)); Object.assign(ball, { x: spot.x, y: spot.y, z: spot.z, free: false }); ball.turn.setFromEuler(new T.Euler(0.4, this.t * 0.9, 0.2)); see(shot, 3); },
    press(what) {
      if (this.gone) return; sound.wake(); sound.pop(); if (what == 'vuelve') { this.gone = true; wipe(() => { start('modos'); }); return; }
      if (what == 'juega') { this.gone = true; Object.assign(libro.quick, this.pick); libro.quick.pelota = this.pick.pelota == libro.pelota ? '' : this.pick.pelota; guardar(); wipe(() => start('largada', { pick: { ...this.pick } })); return; }
      const [, key, way] = what.match(/^(\w+)([+-])$/) || [], row = ROWS.find(([id]) => id == key); if (!row) return; const ids = row[2].map(([id]) => id), at = ids.indexOf(this.pick[key]); this.pick[key] = ids[(at + (way == '+' ? 1 : ids.length - 1)) % ids.length]; if (!/men|min/.test(key)) this.look(); this.draw(); if (K.keyed()) ui.querySelector(`[data-do="${what}"]`).focus({ preventScroll: true });
    },
    key(code) { if (code == 'Escape') this.press('vuelve'); if (code == 'Enter') this.press('juega'); },
  };

  const dia = {
    enter() {
      reset(); hush(); this.plan = delDia(); game.rapido = this.plan; const foes = visten(rivalOf(this.plan.level, this.plan.step)); K.paint(); if (!game.rival || game.rival.key != foes.key || game.rival.vs != foes.vs) { loading((tell) => K.enlist(foes, tell)).then(() => start('dia')); return; }
      const got = libro.dia && libro.dia.key == this.plan.key ? libro.dia : null; this.got = got; this.win = got && got.us > got.them; this.cast = this.win ? [team.arce, team.sosa, team.vega] : [team.toledo, team.cabrera, team.rios]; this.star = this.cast[0]; lineup(this.cast); const half = !got && quedo(this.plan.key), day = Number(this.plan.key.slice(8)), month = Number(this.plan.key.slice(5, 7));
      show(`<div class="bar">${round('vuelve', 'izq', 'Volver')}<h1 class="head">${says(`Partido del ${day}/${month}`)}</h1><i class="gap"></i></div><div class="end road">${K.pixel ? big(got ? `${got.us} a ${got.them}` : foes.name, 'oro', 5) : `<b>${got ? `${got.us} a ${got.them}` : foes.name}</b>`}<span class="told">${line(got ? `Contra ${foes.name}` : 'El mismo rival para todos')}${line(got ? 'Mañana hay otro' : half ? diceQuedo(half) : 'Un solo intento')}</span></div>${got ? dock('comparte', 'mandar', 'Compartir') : dock('juega', 'play', half ? 'Seguir' : 'Jugar')}`); see(this.view()); cut();
    },
    view() { return this.star ? PHASES.fin.view.call(this) : K.eye.want; },
    step() { if (!this.cast) return; this.cast.forEach((one, i) => { one.face = 0.1 - i * 0.2; one.state = this.win ? { cheer: 1, face: 'joy' } : { face: i ? 'grit' : 'smile' }; }); see(this.view(), 3); },
    press(what) { if (this.gone) return; sound.wake(); sound.pop(); if (what == 'comparte') { manda(this, parte()); return; } this.gone = true; wipe(() => (what == 'juega' ? start('largada', { pick: this.plan }) : start('modos'))); },
    key(code) { if (code == 'Escape') this.press('vuelve'); if (code == 'Enter' || code == 'Space') this.press(ui.querySelector('.main').dataset.do); },
  };
  const parte = () => { const { key, us, them, rival, pens } = libro.dia, [, month, day] = key.split('-').map(Number); return `Bola Fútbol, partido del ${day}/${month}\n${us > them ? 'Le gané' : 'Perdí'} ${us} a ${them} ${us > them ? 'a' : 'con'} ${rival}${pens ? ', por penales' : ''}\n¿Vos cuánto hacés?\nhttps://bola-futbol.vercel.app`; };

  const voto = {
    enter() { hush(); libro.seen.voto = true; guardar(); this.ask(); },
    view() { return PHASES.fin.view.call(this); },
    ask() { const card = (id) => `<button class="card" data-do="${id}" aria-label="${LOOKS[id]}"><img alt="" src="${TAPAS[id]}"><span>${K.pixel ? px(LOOKS[id].toUpperCase(), { lean: false, rim: false, deep: 0, tone: 'tinta' }) : LOOKS[id]}</span></button>`, words = (text) => (K.pixel ? px(text.toUpperCase(), { lean: false, rim: false, deep: 0 }) : text); show(`<div class="ballot">${K.title('¿Cuál te gusta más?')}<div class="pair">${['potrero', 'pixel'].sort(() => Math.random() - 0.5).map(card).join('')}</div><button class="other" data-do="ambos">${words('Me gustan los dos')}</button><button class="later" data-do="seguir">${words('Ahora no')}</button></div>`); },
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
  return { cuento, copa, equipo, estadio, sponsor: sponsor1, vestuario, rapido, dia, voto, manda, parte, hub, canBuild, canGrow, fresh, purse, lineup, loading, line };
};
