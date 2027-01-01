import * as T from 'three';
import { CAST } from './gente.js';
import { OURS, libro, visita, cobrar, guardar } from './liga.js';
import { clamp, lerp, calm } from '../src/gfx/core.js';
import { lugar, senda, quiebre } from './regate.js';
import { red, pedir, enSala, conocido, sondear, presentar, FALLAS, Mesa } from './red.js';

const SIDES = [{ gk: 'vega', giver: 'luna', left: 'arce', right: 'sosa', marks: 'paz', press: 'sosa', wall: ['arce', 'sosa', 'luna'], feet: ['arce', 'sosa', 'luna', 'paz'] }, { gk: 'muro', giver: 'ledesma', left: 'toledo', right: 'rios', marks: 'cabrera', press: 'rios', wall: ['cabrera', 'rios', 'toledo'], feet: ['toledo', 'rios', 'ledesma', 'cabrera'] }];
const FAR = { solo: 24, mano: 20, presion: 31, libre: 26, penal: 17.5 }, WIND = 0.42, SPOT = [9.5, 35], CARRIER = [0, 55];

export const duelo = (K) => {
  const { $, ui, px, big, icon, stamp, show, main, round, dock, start, wipe, reset, hush, field, place, see, cut, seat, ball, game, sound, ICONS, block, PHASES, shout, title, say, score, go, charge, swing, project, mouthAt, SHOT, name, aside, coast, crew, team, loading, line } = K;
  let D = null, back = 'inicio', mine = null, call = null;
  const division = (level) => `División ${11 - level}`, titulos = (n) => (n ? `${n} ${n == 1 ? 'título' : 'títulos'}` : ''), FUERA = { repite: 'Hoy ya no suma con este rival', maquina: 'La máquina ya no suma en tu división', arriba: 'Perder contra uno de más arriba no resta' };
  const pregunta = (words) => (K.pixel ? K.wrap(words.toUpperCase(), K.wide ? 3 : 2).map((row) => px(row, { size: K.wide ? 3 : 2, tall: K.wide ? 5 : 4, tone: 'oro' })).join('') : `<b class="ask">${words}</b>`);
  const text = (words, more) => (K.pixel ? px(words.toUpperCase(), { lean: false, rim: false, deep: 0, ...more }) : words), sign = (id) => (K.pixel ? stamp(ICONS[id], block()) : icon(id));
  const rival = () => D.v.rival, attacking = () => D.v.mine, side = () => SIDES[attacking() ? 0 : 1], other = () => SIDES[attacking() ? 1 : 0];
  const cerrado = (bad) => /descansa|apagado/.test(bad) ? `<div class="end road">${pregunta(bad == FALLAS.descansa ? 'El online descansa' : 'El online está apagado')}<span class="told">${line(bad == FALLAS.descansa ? 'Vuelve el mes que viene' : 'Probá más tarde')}</span></div>${dock('solo', 'play', 'Partido rápido')}` : `<div class="end road">${pregunta('No se pudo')}<span class="told">${line(bad)}</span></div>${dock('denuevo', 'again', 'Reintentar')}`;
  const bar = (label, right = '<i class="gap"></i>') => `<div class="bar">${round('vuelve', 'izq', 'Volver')}${label ? `<h1 class="head">${text(label)}</h1>` : ''}${right}</div>`;
  const chip = (label, n, cls = '') => `<span class="chip ${cls}">${K.pixel ? text(`${label} ${n}`, cls == 'they' && game.rival && game.rival.ink == '#23222e' ? { tone: 'tinta' } : {}) : `${label} <b>${n}</b>`}</span>`;
  const mood = (duel) => `<span class="last" role="img" aria-label="Últimos partidos: ${duel.last.map(([won, a, b]) => `${won ? 'ganado' : 'perdido'} ${a} a ${b}`).join(', ')}">${duel.last.slice(0, 10).reverse().map(([won]) => `<i class="${won ? 'yes' : ''}"></i>`).join('')}</span>`;
  const paso = (yo) => `${yo.won} de ${yo.goal} para ${yo.level == 10 ? 'salir campeón' : 'subir'}`;
  const season = (yo) => { const turn = `Partido ${yo.played + 1} de 10`, safe = yo.keep > yo.won && yo.played > 3 ? `Con ${yo.keep} no bajás` : ''; return `<div class="season"><span class="meter" role="img" aria-label="${paso(yo)}"><i style="width:${Math.min(100, Math.round((yo.won / yo.goal) * 100))}%"></i></span>${line(paso(yo))}${line(turn)}${call ? line(`${call.name} te espera`) : safe ? line(safe) : ''}</div>`; };
  const hora = (at) => { const then = new Date(at), h = then.getHours(), m = then.getMinutes(); return !h && !m ? 'a medianoche' : `${h == 1 ? 'a la' : 'a las'} ${h}${m ? `:${String(m).padStart(2, '0')}` : ''}`; };
  const dia = (at, now) => { const day = (ms) => { const one = new Date(ms); return Math.round(Date.UTC(one.getFullYear(), one.getMonth(), one.getDate()) / 864e5); }, gap = day(at) - day(now); return gap == 0 ? 'hoy' : gap == 1 ? 'mañana' : `el ${['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][new Date(at).getDay()]}`; };
  const abre = ({ opens, now }) => `${dia(opens, now)} ${hora(opens)}`, pase = ({ open, opens, now }) => { const day = dia(opens, now).replace('el ', ''); return open ? 'Abierta' : day[0].toUpperCase() + day.slice(1); };
  const ronda = (res, all) => `<span class="last ronda" role="img" aria-label="${res.length} de ${all} jugados, ${res.filter(Boolean).length} ganados">${Array.from({ length: all }, (_, i) => `<i class="${i >= res.length ? 'falta' : res[i] ? 'yes' : ''}"></i>`).join('')}</span>`;
  const people = () => { reset(); hush(); const { arce, sosa, vega } = team; field('arce', 'sosa', 'vega'); return [arce, sosa, vega]; };
  const stageUp = (phase, cast = people()) => { phase.cast = cast; phase.star = cast[0]; K.lineup(cast); see(PHASES.fin.view.call(phase)); cut(); };
  const menu = { fase: 'copa', view() { return this.star ? PHASES.fin.view.call(this) : K.eye.want; }, step() { if (!this.cast) return; this.cast.forEach((one, i) => { one.face = 0.1 - i * 0.2; one.state = { face: i ? 'grit' : 'smile' }; }); see(this.view(), 3); }, leave(next) { if (this.gone) return; this.gone = true; sound.pop(); wipe(next); } };
  const deny = (words) => { sound.tone(240, 150, 0.1, 0.16); const node = ui.querySelector('.told'); if (node) { node.innerHTML = line(words); node.setAttribute('role', 'status'); node.setAttribute('aria-label', words); } };

  const compartir = async (phase, { text: words, url, label }) => {
    const done = (word) => { const node = ui.querySelector('.main'); if (node && K.phase == phase) node.outerHTML = main('manda', 'listo', word); };
    try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ title: 'Bola Fútbol', text: words, url }); done('Mandado'); return; } } catch (error) { if (error.name == 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); done('Copiado'); } catch { const old = ui.querySelector('.field'); if (old) { old.select(); return; } ui.querySelector('.dock').insertAdjacentHTML('afterbegin', `<input class="field" readonly aria-label="${label}" value="${url}">`); ui.querySelector('.field').select(); }
  };

  const online = {
    ...menu,
    enter() { game.solo = null; D = null; stageUp(this); this.draw(); this.load(); },
    async load() { try { const got = await pedir('inicio'); if (K.phase != this) return; mine = got.yo; this.copa = got.copa; this.rivals = got.rivales || []; call = got.llamada; if (!mine) { this.leave(() => start('nombre')); return; } this.draw(); } catch (error) { if (K.phase == this) { this.bad = FALLAS[error.code] || FALLAS.red; this.draw(); } } },
    draw() {
      if (this.bad) { show(bar('') + cerrado(this.bad)); return; }
      if (!mine) { show(bar('Online')); return; } const low = K.wide && innerHeight < 481, list = (this.rivals || []).slice(0, low || innerHeight < 621 ? 1 : 2), { copa } = this;
      const rows = (copa ? `<button class="row${copa.open ? ' viva' : ''}" data-do="finde" aria-label="Copa del Finde, ${copa.open ? 'abierta' : `abre ${abre(copa)}`}"><span>${text('Copa del Finde')}</span><b>${text(pase(copa), { tone: 'oro' })}</b></button>` : '') + list.map(({ id, name: who, duel }, i) => `<button class="row" data-do="con${i}" aria-label="${who}: ganaste ${duel.won[0]}, perdiste ${duel.won[1]}"><span>${text(who)}</span><b>${text(`${duel.won[0]}-${duel.won[1]}`, { tone: duel.won[0] > duel.won[1] ? 'oro' : 'blanco' })}</b></button>`).join('');
      show(`${bar(mine.name, round('tabla', 'tabla', 'Tabla'))}<div class="end road">${K.pixel ? big(division(mine.level), 'oro', 4) : `<b>${division(mine.level)}</b>`}${mine.stars ? line(titulos(mine.stars)) : ''}${season(mine)}</div>${call ? dock('acepta', 'play', 'Jugar', round('busca', 'mundo', 'Buscar rival'), low || !rows ? '' : `<div class="rows">${rows}</div>`) : dock('busca', 'mundo', 'Buscar rival', round('invita', 'invitar', 'Invitar a un amigo'), rows && `<div class="rows">${rows}</div>`)}`);
    },
    press(what) {
      if (what == 'vuelve') this.leave(() => start('modos')); if (what == 'solo') this.leave(() => start('rapido')); if (what == 'denuevo') { this.bad = null; sound.pop(); this.draw(); this.load(); } if (what == 'tabla') this.leave(() => start('tabla')); if (what == 'finde') this.leave(() => start('finde')); if (what == 'busca') this.leave(() => start('busca')); if (what == 'invita') this.leave(() => start('sala')); if (what == 'acepta') { const { code } = call; this.leave(() => start('sala', { code })); }
      if (/^con/.test(what)) { const foe = this.rivals[+what.slice(3)]; this.leave(() => start('clasico', { foe })); }
    },
    key(code) { if (code == 'Escape') this.press('vuelve'); },
  };

  const nombre = {
    ...menu,
    enter() { stageUp(this); show(`${bar(this.host ? 'Desafío' : 'Online')}<div class="end road">${K.pixel ? K.wrap((this.host ? `${this.host} te desafía` : '¿Cómo te llamás?').toUpperCase(), 2).map((row) => px(row, { size: 2, tall: 4, tone: 'oro' })).join('') : `<b class="ask">${this.host ? `${this.host} te desafía` : '¿Cómo te llamás?'}</b>`}<span class="told"></span></div><form class="dock"><input class="field" name="nombre" maxlength="12" autocomplete="nickname" enterkeyhint="go" spellcheck="false" placeholder="Tu nombre" aria-label="Tu nombre"><div class="go">${main('dale', 'play', this.host ? 'Jugar' : 'Entrar')}</div></form>`); const form = ui.querySelector('form'); form.addEventListener('submit', (e) => { e.preventDefault(); this.send(); }); if (!matchMedia('(pointer:coarse)').matches) form.nombre.focus({ preventScroll: true }); },
    async send() { if (this.busy || this.gone) return; const field = ui.querySelector('.field'); if (field.value.trim().length < 2) { deny('Al menos 2 letras'); field.focus(); return; } this.busy = true; try { mine = await presentar(field.value); if (K.phase != this) return; const { code } = this; field.blur(); this.leave(() => start(code ? 'sala' : 'online', { code })); } catch (error) { if (K.phase == this) deny(FALLAS[error.code] || FALLAS.red); } finally { this.busy = false; } },
    press(what) { if (what == 'vuelve') this.leave(() => start(this.code ? 'inicio' : 'modos')); if (what == 'dale') this.send(); },
    key(code) { if (code == 'Escape') this.press('vuelve'); },
  };

  const cita = {
    ...menu,
    enter() { stageUp(this); show(bar('Desafío')); this.load(); },
    async load() { const { code } = this; try { const { host, mia, llena } = await pedir('mira', { code }); if (K.phase != this) return; if (llena) { this.fail('llena'); return; } if (mia || conocido()) { this.host = host; this.leaveTo = () => start('sala', { code }); if (mia) { this.leave(this.leaveTo); return; } show(`${bar('Desafío')}<div class="end road">${K.pixel ? K.wrap(`${host} te desafía`.toUpperCase(), 2).map((row) => px(row, { size: 2, tall: 4, tone: 'oro' })).join('') : `<b class="ask">${host} te desafía</b>`}</div>${dock('entra', 'play', 'Jugar')}`); } else this.leave(() => start('nombre', { code, host })); } catch (error) { if (K.phase == this) this.fail(error.code); } },
    fail(code) { show(`${bar('Desafío')}<div class="end road"><span class="told">${line(FALLAS[code] || FALLAS.red)}</span></div>${dock(code == 'red' ? 'denuevo' : 'nueva', code == 'red' ? 'again' : 'invitar', code == 'red' ? 'Reintentar' : 'Invitar')}`); },
    press(what) { if (what == 'vuelve') this.leave(() => start('inicio')); if (what == 'entra') this.leave(this.leaveTo); if (what == 'denuevo') { sound.pop(); show(bar('Desafío')); this.load(); } if (what == 'nueva') this.leave(() => start(conocido() ? 'sala' : 'nombre')); },
    key(code) { if (code == 'Escape') this.press('vuelve'); if (/Enter|Space/.test(code) && this.host) this.press('entra'); },
  };

  const sala = {
    ...menu,
    enter() { stageUp(this); this.draw(); this.load(); },
    async load() {
      try { await presentar(libro.red.name); if (this.code) await pedir('entra', { code: this.code }); else ({ code: this.code } = await pedir('crea', { to: this.to })); }
      catch (error) { if (K.phase != this) return; if (error.code == 'llena' || error.code == 'sala' || error.code == 'red' || error.status) { this.bad = FALLAS[error.code] || FALLAS.red; this.draw(); } return; }
      if (K.phase != this) return; open(this.code); this.draw(); if (this.to || D.v) return;
    },
    draw() { const near = D && D.v && D.v.fase == 'espera' && D.v.rival, foe = near ? near.name : this.foe, host = !!this.code && !this.bad && !near; show(`${bar('Desafío')}<div class="end road">${this.bad ? `<span class="told">${line(this.bad)}</span>` : `${K.pixel ? K.wrap((foe ? `Esperando a ${foe}` : 'Esperando rival').toUpperCase(), 2).map((row) => px(row, { size: 2, tall: 4, tone: 'oro' })).join('') : `<b class="ask">${foe ? `Esperando a ${foe}` : 'Esperando rival'}</b>`}<span class="told">${line(this.nota || (near ? 'Arranca cuando vuelva' : host ? 'Arranca solo cuando entra' : 'Un segundo'))}</span>`}</div>${this.bad ? dock('denuevo', 'again', 'Reintentar') : host ? dock('manda', 'invitar', 'Mandar link') : ''}`); },
    send() { return compartir(this, { text: `${libro.red.name} te desafía en Bola Fútbol`, url: `${location.origin}/?sala=${this.code}`, label: 'Link del partido' }); },
    press(what) { if (what == 'vuelve') { if (D) { D.mesa.chau(); D = null; enSala(null); } this.leave(() => start('online')); } if (what == 'manda') { sound.pop(); this.send(); } if (what == 'denuevo') { this.bad = null; sound.pop(); this.draw(); this.load(); } },
    key(code) { if (code == 'Escape') this.press('vuelve'); },
    turn() { if (this.gone || !D || !D.v) return; if (D.v.fase != 'espera') { this.gone = true; arranca(); } else if (!!D.v.rival != !!this.near) { this.near = !!D.v.rival; this.draw(); } },
  };

  const busca = {
    ...menu,
    enter() { stageUp(this); Object.assign(this, { t: this.maquina ? 15 : 0, found: null, shown: -1, turned: null }); this.draw(); if (this.maquina) this.contra(); else this.seek(true); },
    segundos() { const n = String(Math.floor(this.t)); return K.pixel ? px(n, { size: 3, lean: false }) : n; },
    sola() { return !this.copa && (!!this.pausa || this.t >= 15); },
    pista() { return this.note || ['Equipos iguales', mine ? `Sos ${mine.club}` : 'Equipos iguales', this.copa ? 'Sólo contra personas' : 'Paga la mitad que Historia'][Math.min(2, Math.floor(this.t / 5))]; },
    draw() {
      const { bad, pausa, quiet, found } = this; this.stood = this.sola(); this.shown = Math.floor(this.t);
      const head = found ? '¡Hay rival!' : pausa ? 'Saliste de 3 partidos' : quiet ? 'No hay nadie' : 'Buscando rival', more = found ? '' : quiet && this.copa ? 'Probá más tarde' : pausa ? 'Hasta mañana jugás contra la máquina' : this.sola() ? mine && mine.level > 4 ? 'La máquina acá no suma' : 'La máquina también suma' : this.pista(); this.told = more;
      if (bad) { show(bar('') + cerrado(bad)); return; }
      show(`${bar('')}<div class="end road">${`${pregunta(head)}${found || pausa || quiet ? '' : `<span class="count" aria-hidden="true">${this.segundos()}</span>`}<span class="told" role="status">${line(more || ' ')}</span>`}</div>${found ? '' : this.sola() ? dock('maquina', 'play', 'Jugar con la máquina', quiet ? round('denuevo', 'again', 'Buscar de nuevo') : '') : quiet ? dock('denuevo', 'again', 'Buscar de nuevo') : ''}`);
    },
    async seek(first) {
      if (this.gone || K.phase != this || this.quiet) return; try { if (first) mine = await presentar(libro.red.name); const got = await pedir('busca', this.copa && { copa: true }); if (K.phase != this || this.gone) { if (got.code) pedir('chau', { code: got.code }).catch(() => {}); return; } this.fails = 0; if (got.cerrada || got.faltan || got.completa) { this.leave(() => start('finde')); return; } if (first) this.draw(); if (got.pausa) { this.pausa = true; this.draw(); return; } if (got.code) { this.meet(got.code); return; } }
      catch (error) { if (K.phase != this || this.gone) return; this.fails = (this.fails || 0) + 1; if (this.fails > 2 || error.code != 'red') { this.fallo(error.code); return; } }
      this.timer = setTimeout(() => this.seek(), this.t < 15 ? 3000 : 5000);
    },
    fallo(code) { this.bad = FALLAS[code] || FALLAS.red; this.draw(); },
    meet(code) { if (this.found) return; clearTimeout(this.timer); this.found = code; this.draw(); sound.whistle(); K.buzz([30, 40, 30]); open(code); },
    async contra() { if (this.asked || this.found) return; this.asked = true; clearTimeout(this.timer); sound.pop(); const node = ui.querySelector('.main'); if (node) node.classList.add('off'); try { const { code } = await pedir('maquina'); if (K.phase != this || this.gone) { pedir('chau', { code }).catch(() => {}); return; } open(code); } catch (error) { if (K.phase == this) { this.asked = false; this.fallo(error.code); } } },
    step(dt) {
      menu.step.call(this); if (this.bad || this.pausa || this.found || this.quiet || this.asked) return; this.t += dt; if (this.t >= 60) { this.quiet = true; clearTimeout(this.timer); this.drop(); this.draw(); return; } if (this.sola() != this.stood || (!this.sola() && this.pista() != this.told)) this.draw();
      const secs = Math.floor(this.t); if (secs != this.shown) { this.shown = secs; const node = ui.querySelector('.count'); if (node) node.innerHTML = this.segundos(); }
    },
    drop() { pedir('nobusca', this.copa && { copa: true }).catch(() => {}); },
    salir() { clearTimeout(this.timer); this.drop(); if (D) { D.mesa.chau(); D = null; enSala(null); } this.leave(() => start(this.copa ? 'finde' : 'online')); },
    press(what) { if (this.gone) return; if (what == 'solo') this.leave(() => start('rapido')); if (what == 'vuelve') this.salir(); if (what == 'maquina') this.contra(); if (what == 'denuevo') { sound.pop(); Object.assign(this, { bad: null, quiet: false, asked: false, fails: 0, t: 0, note: '' }); this.draw(); this.seek(true); } },
    key(code) { if (code == 'Escape') this.press('vuelve'); if (/Enter|Space/.test(code) && this.sola()) this.press('maquina'); else if (/Enter|Space/.test(code) && this.quiet) this.press('denuevo'); },
    turn() { if (D && D.v && D.v.fase != 'espera' && !this.gone) { this.gone = true; arranca(); } },
  };

  const clasico = {
    ...menu,
    enter() { stageUp(this); const { duel, name: who } = this.foe, { won, goals, run } = duel, streak = run > 1 ? `Vas ${run} seguidos` : run < -1 ? `Te ganó ${-run} seguidos` : won[0] == won[1] ? 'Están iguales' : won[0] > won[1] ? 'Vas arriba' : 'Va arriba'; show(`${bar(`Vos y ${who}`)}<div class="end road">${K.pixel ? px(`${won[0]}-${won[1]}`, { size: 5, tone: 'oro', lean: false }) : `<div class="level"><b>${won[0]}-${won[1]}</b></div>`}${line(streak)}${mood(duel)}<div class="chips2">${chip('Goles', `${goals[0]}-${goals[1]}`)}</div></div>${dock('desafia', 'play', 'Desafiar')}`); },
    press(what) { if (what == 'vuelve') this.leave(() => start('online')); if (what == 'desafia') { const { id, name: who } = this.foe; this.leave(() => start('sala', { to: id, foe: who })); } },
    key(code) { if (code == 'Escape') this.press('vuelve'); if (/Enter|Space/.test(code)) this.press('desafia'); },
  };

  const tabla = {
    ...menu,
    enter() { stageUp(this); this.cabeza = this.copa ? 'Copa del Finde' : 'Tabla'; show(bar(this.cabeza)); this.load(); },
    async load() {
      let got; try { got = await pedir(this.copa ? 'finde' : 'tabla'); } catch { if (K.phase == this) show(`${bar(this.cabeza)}<div class="end road"><span class="told">${line(FALLAS.red)}</span></div>`); return; } if (K.phase != this) return;
      const most = Math.max(3, Math.min(10, Math.floor((innerHeight - (K.wide ? 90 : 130)) / (K.pixel ? 66 : 58)) - 1)), top = got.tabla.slice(0, most), yo = this.copa ? got.ficha : got.yo, all = top.some((one) => one.me) || !yo || !(yo.w + yo.l) ? top : [...top.slice(0, most - 1), { ...yo, me: true }];
      show(`${bar(this.cabeza)}${all.length ? `<ol class="table">${all.map((one) => `<li class="${one.me ? 'me' : ''}" aria-label="${one.place}, ${one.club}, ${this.copa ? `diferencia ${one.dif}` : division(one.level)}, ${one.w} ganados, ${one.l} perdidos"><i>${text(String(one.place), one.me ? { tone: 'tinta' } : {})}</i><span>${text(one.club, one.me ? { tone: 'tinta' } : {})}</span><em>${text(this.copa ? `${one.dif > 0 ? '+' : ''}${one.dif}` : one.stars ? titulos(one.stars) : division(one.level), one.me ? { tone: 'tinta' } : {})}</em><b>${text(`${one.w}-${one.l}`, one.me ? { tone: 'tinta' } : {})}</b></li>`).join('')}</ol>` : `<div class="end road"><span class="told">${line(this.copa ? 'Nadie jugó todavía' : 'Nadie sumó todavía')}</span></div>`}`);
    },
    press(what) { if (what == 'vuelve') this.leave(() => start(this.copa ? 'finde' : 'online')); },
    key(code) { if (code == 'Escape') this.press('vuelve'); },
  };

  const findes = {
    ...menu,
    enter() { stageUp(this); show(bar('Copa del Finde')); this.load(); },
    async load() {
      let got; try { if (!mine) mine = await presentar(libro.red.name); got = await pedir('finde'); } catch (error) { if (K.phase == this) { this.bad = FALLAS[error.code] || FALLAS.red; this.draw(); } return; } if (K.phase != this || this.gone) return;
      const { copa, titulos: cups } = got, prize = cups > libro.copas; this.bad = null; this.got = got; this.due = performance.now() + (copa.open ? copa.closes : copa.opens) - copa.now + 800; if (cups != libro.copas) { libro.copas = cups; guardar(); } this.premio = this.premio || prize; this.draw();
      if (prize) { this.joy = true; K.world.happy = true; sound.crowd(0.4, 3); K.buzz([30, 40, 30]); if (K.pixel) K.world.party(0, 6, K.row(), 90); }
    },
    draw() {
      if (this.bad) { show(bar('Copa del Finde') + cerrado(this.bad)); return; }
      const { copa, ficha: page, faltan, tope, minimo, all, campeon, titulos: cups } = this.got, { open: on, over } = copa, puesto = page && `${page.place}.º de ${all}`, list = all ? round('tabla', 'tabla', 'Tabla') : '', fin = on ? `Cierra ${hora(copa.closes)}` : over ? `Abre ${abre(copa)}` : `Sigue ${abre(copa)}`;
      const marca = page && `${K.pixel ? px(`${page.w}-${page.l}`, { size: 5, tone: 'oro', lean: false }) : `<div class="level"><b>${page.w}-${page.l}</b></div>`}${ronda(page.res, tope)}`, avisa = dock('manda', 'invitar', 'Avisar a un amigo', list);
      const [top, told, foot] = this.premio ? [K.pixel ? big('¡Campeón!', 'oro', 4) : '<b>¡Campeón!</b>', ['Y te llevás la pelota', cups > 1 ? `Ya van ${cups} copas` : ''], dock('pelota', 'pelota', 'Ver la pelota', list)]
        : on && faltan ? [pregunta(faltan == 1 ? 'Te falta 1 partido' : `Te faltan ${faltan} partidos`), ['Jugalos online y entrás', fin], dock('rival', 'mundo', 'Buscar rival', list)]
        : on && page && !page.left ? [marca, [`Jugaste los ${tope}. Vas ${puesto}`, fin], dock('tabla', 'tabla', 'Ver tabla')]
        : on ? [marca || pregunta('Está abierta'), page ? [`Vas ${puesto}`, fin] : [`Hasta ${tope} partidos`, fin], dock('juega', 'play', 'Jugar', list)]
        : page ? [marca, [over ? (campeon && campeon.me ? '¡Saliste campeón!' : `Terminaste ${puesto}`) : `Vas ${puesto}`, fin], avisa]
        : [pregunta(`Abre ${dia(copa.opens, copa.now)}`), [`${hora(copa.opens).replace('a', 'A')}. Hasta ${tope} partidos`, campeon ? `Campeón: ${campeon.club}` : '', cups ? `Ganaste ${cups} ${cups == 1 ? 'copa' : 'copas'}` : campeon ? '' : `Con ${minimo} clubes hay campeón`], avisa];
      show(`${bar('Copa del Finde')}<div class="end road finde">${top}<span class="told" role="status">${told.filter(Boolean).map((one) => line(one)).join('')}</span></div>${foot}`);
    },
    step() { if (this.premio) { this.cast.forEach((one, i) => { one.face = 0; one.state = { cheer: 1, lead: i ? 0 : 1, face: 'joy' }; }); see(this.view(), 3); } else menu.step.call(this); if (this.due && performance.now() > this.due && !this.gone) { this.due = performance.now() + 20000; this.load(); } },
    press(what) {
      if (what == 'vuelve') this.leave(() => start('online')); if (what == 'solo') this.leave(() => start('rapido')); if (what == 'denuevo') { this.bad = null; sound.pop(); show(bar('Copa del Finde')); this.load(); } if (what == 'juega') this.leave(() => start('busca', { copa: true })); if (what == 'rival') this.leave(() => start('busca')); if (what == 'tabla') this.leave(() => start('tabla', { copa: true })); if (what == 'pelota') this.leave(() => start('vestuario', { from: 'finde', ver: 'pelota' }));
      if (what == 'manda') { sound.pop(); compartir(this, { text: 'Copa del Finde en Bola Fútbol. Sábado y domingo, de 18 a 23 de Argentina. ¿Venís?', url: `${location.origin}/`, label: 'Link del juego' }); }
    },
    key(code) { if (code == 'Escape') this.press('vuelve'); if (/Enter|Space/.test(code)) { const node = ui.querySelector('.main'); if (node) this.press(node.dataset.do); } },
  };

  function open(code) { if (D) D.mesa.close(); D = { v: null, games: -1, turn: -1 }; const my = D; enSala(code); D.mesa = new Mesa(code, (v, was) => { if (D != my) return; if (!v) { D = null; enSala(null); if (!K.phase.gone) wipe(() => start('online'), true); return; } D.v = v; if (K.phase.turn) K.phase.turn(v, was); }); if (location.search.includes('sala=')) history.replaceState(null, '', location.pathname + location.hash); }
  function arranca() {
    const { v } = D, foes = visita(v.rival); D.games = v.games; D.over = false; D.turn = -1; D.mesa.ready = -1; Object.assign(game, { us: 0, them: 0, time: 0, solo: 'duelo', watch: false, pens: null, speed: 1, shownGoal: false, drawn: game.drawn, facts: { gol: 0, ataja: 0, quite: 0, tiros: 0 }, duelo: api });
    const set = () => { if (!D) return; wipe(() => escena(), true); }; if (game.rival && game.rival.key == foes.key && game.rival.vs == libro.remera) set(); else loading((tell) => K.enlist(foes, tell)).then(set);
  }
  const showing = () => (/cruza|regate|patadaRed|vuelo|final/.test(K.phase.name) ? D.v.last : null);
  const reloj = () => { const { v, mesa } = D, left = mesa.left(); return v.fase == 'fin' ? '' : left != null && !v.chose[0] && !showing() ? String(Math.ceil(left / 1000)) : (showing() || v).set == 'penal' ? 'PEN' : `${(showing() || v).attack + 1}/6`; };
  const pinta = () => { if (!D || !D.v || D.v.fase == 'espera') return; const min = reloj(), live = D.mesa.left() != null && !D.v.chose[0], hot = D.mesa.left() != null && !D.v.chose[0] && D.mesa.left() < 3000; if (min == game.shown) return; const beep = hot && game.shown && /^[123]$/.test(min); game.shown = min; const node = ui.querySelector('.clock'); if (node) { node.innerHTML = K.pixel ? px(min, { lean: false, rim: false, deep: 0, tone: hot ? 'rojo' : 'blanco' }) : min; node.classList.toggle('hot', hot); node.classList.toggle('live', live); } if (beep) sound.tone(660, 660, 0.05, 0.06); };
  const waits = () => (D.mesa.fails > 2 ? 'Sin señal, reintentando' : D.v.away ? `${rival().name} se fue. Esperando` : D.v.maquina ? 'Juega la máquina' : `Esperando a ${rival().name}`);
  const tell = (phase, words) => { if (phase.told == words) return; phase.told = words; const old = ui.querySelector('.say'); if (old) old.remove(); if (words) ui.insertAdjacentHTML('beforeend', say(words)); };
  const next = () => { const { v } = D; if (v.fase == 'espera') return false; if (v.games != D.games) { arranca(); return true; } if (v.fase == 'fin' && (!v.last || v.end == 'abandono' || D.turn >= v.last.turn + 1)) { termina(); return true; } if (v.turn > D.turn) { const { last } = v, seen = last && last.turn == D.turn; D.turn = seen && v.fase == 'fin' ? v.turn : v.turn; if (!seen) { wipe(() => (D.v.fase == 'fin' ? termina(true) : escena()), true); K.phase.gone = true; return true; } start(last.stage != 'pase' ? 'patadaRed' : last.to == 2 ? 'regate' : 'cruza', { last }); return true; } return false; };
  const plantado = () => D && D.v.fase == 'fin' && D.v.end == 'nunca', otro = () => { const { copa, calle, rival: foe } = D.v; D.mesa.close(); D = null; enSala(null); game.duelo = null; if (!calle) start('sala', { to: foe.id, foe: foe.name, nota: `${foe.name} se fue. No cuenta` }); else start('busca', { copa, note: 'El rival no llegó. Buscamos otro' }); };
  const termina = (now) => { if (K.phase.name == 'finRed' || !D || (D.over && !now)) return; D.over = true; K.phase.gone = true; const go = () => (plantado() ? otro() : start('finRed')); if (now) go(); else wipe(go, true); };

  function escena() {
    if (!D) return; const { v } = D; if (v.fase == 'fin') { if (plantado()) otro(); else start('finRed'); return; } if (v.games != D.games) { arranca(); return; } D.turn = v.turn; Object.assign(game, { us: v.score[0], them: v.score[1], wall: null }); reset(); game.duelo = api; game.shown = null; if (v.stage == 'pase') start('cruce'); else start('tiroRed'); cut();
  }
  const people2 = () => { const a = side(), d = other(); game.giver = a.giver; game.foe = attacking() ? 'toledo' : a.left; game.back = d.press; return [a, d]; };

  const wide = () => (K.pixel ? K.over(0, 42, K.wide ? 62 : 32) : (() => { const tall = K.wide ? 21 : 25, away = K.wide ? 28 : 34; return { at: new T.Vector3(0, tall, CARRIER[1] + away * 0.62), look: new T.Vector3(0, 0, K.wide ? 38 : 40), fov: K.wide ? 46 : 60 }; })());
  const pose = (one, face, more = {}) => { one.vx *= 0.8; one.vz *= 0.8; one.face = face; one.state = { alert: 1, brace: 0.35, face: 'grit', ...more }; };
  const cruce = {
    enter() {
      const [a, d] = people2(); this.lead = a.giver; field(a.giver, a.left, a.right, d.marks, d.press, d.gk); place(team[a.giver], CARRIER[0] + 0.4, CARRIER[1] + 1.6); place(team[a.left], -SPOT[0], SPOT[1] + 6); place(team[a.right], SPOT[0], SPOT[1] + 6); place(team[d.marks], 0, SPOT[1] - 5, 0); place(team[d.press], 1.5, CARRIER[1] - 8, 0); place(team[d.gk], 0, 1.2, 0); Object.assign(ball, { x: CARRIER[0], y: K.R, z: CARRIER[1], free: false, last: null }); seat();
      this.spots = [a.left, a.right]; this.ours = this.spots; see(wide()); name(...this.spots); show(`${score()}<div class="choose"></div>`); shout(attacking() ? 'Atacás' : `Ataca ${rival().name}`, attacking() ? 'oro' : 'blanco'); sound.pop();
    },
    step(dt) {
      if (!D) return; const [a, d] = [side(), other()], t = K.now, giver = team[a.giver]; pose(giver, Math.PI, { brace: 0.2 }); [a.left, a.right].forEach((id, i) => { const one = team[id], x = (i ? 1 : -1) * SPOT[0]; go(one, x + Math.sin(t * 1.4 + i * 2) * 0.9, SPOT[1] + Math.cos(t * 1.1 + i) * 0.7, 7); if (Math.hypot(one.vx, one.vz) < 1.2) one.face = Math.atan2(ball.x - one.x, ball.z - one.z); else one.face = null; one.state = { alert: 1 }; });
      const mark = team[d.marks], press = team[d.press], to = this.sent != null && this.sent < 2 && !attacking() ? (this.sent ? 1 : -1) * 2.4 : Math.sin(t * 1.3) * 1.4; go(mark, to, SPOT[1] - 5, 5); mark.face = 0; mark.state = { brace: 0.4, alert: 1 }; go(press, Math.sin(t * 1.7) * 1.2, CARRIER[1] - 7.5, 4); press.face = 0; press.state = { brace: 0.4, alert: 1 }; pose(team[d.gk], 0); see(wide(), 4);
      pinta(); if (K.clock > 0.9) D.mesa.estoy(D.turn); if (K.clock > 0.5 && next()) return; const { v } = D, on = v.left != null && this.sent == null && !v.chose[0] && v.turn == D.turn;
      if (on && !this.on) { this.on = true; ui.querySelector('.choose').innerHTML = this.spots.map((id, i) => `<button class="spot${attacking() ? '' : ' mark'}" data-do="pase${i}" aria-label="${attacking() ? 'Pasarle a' : 'Marcar a'} ${CAST[id].name}"><i></i></button>`).join('') + `<button class="corre${attacking() ? '' : ' mark'}" data-do="pase2" aria-label="${attacking() ? 'Encarar con' : 'Salir a apretar a'} ${CAST[side().giver].name}">${sign(attacking() ? 'correr' : 'quitar')}</button>`; hush(); sound.pop(); }
      tell(this, on ? (attacking() ? 'Pasala o encará' : '¿Qué va a hacer?') : this.sent != null || K.clock > 3 ? waits() : '');
    },
    late() { ui.querySelectorAll('.spot').forEach((node) => { const i = +node.dataset.do.slice(4), p = team[this.spots[i]], [x, y] = project(p.x, 3, p.z), low = project(p.x, 0.1, p.z)[1]; node.style.transform = `translate(${clamp(x, 34, innerWidth - 34)}px,${clamp(y, 96, innerHeight - 90)}px)`; node.style.setProperty('--foot', `${low - y}px`); }); const run = ui.querySelector('.corre'), giver = team[side().giver], way = D ? D.v.side : 1; if (run) { const { eye } = K, still = K.clock > 1.4 || (eye.want && eye.at.distanceTo(eye.want.at) < 0.4 && eye.look.distanceTo(eye.want.look) < 0.4 && Math.abs(eye.fov - eye.want.fov) < 0.4); run.style.visibility = still ? '' : 'hidden'; if (still && !this.at) { const mates = this.spots.map((id) => team[id]), men = K.crew().filter((one) => one != giver), near = lugar(K, giver, mates, men, way); this.at = near.name < -4 ? lugar(K, giver, mates, men) : near; } } if (run && this.at) { run.style.transform = `translate(${this.at.at[0]}px,${this.at.at[1]}px) translate(-50%,-50%)`; } K.world.trace(run && this.at ? senda(ball, this.at) : null, (n, all) => lerp(0.16, 0.26, n / all)); },
    send(i) { if (!this.on || this.sent != null) return; this.sent = i; sound.pop(); K.buzz(10); D.mesa.juega(D.turn, i); ui.querySelectorAll('.spot,.corre').forEach((node) => { if (node.dataset.do != `pase${i}`) node.remove(); else { node.classList.add('taken'); node.disabled = true; } }); if (i < 2) name(this.spots[i]); else name(side().giver); },
    press(what) { if (/^pase/.test(what)) this.send(+what.slice(4)); },
    down(x, y) { if (!this.on) return; const best = this.spots.map((id, i) => { const p = team[id], [a, b] = project(p.x, 3, p.z); return [Math.hypot(a - x, b - y), i]; }).sort((a, b) => a[0] - b[0])[0]; if (best[0] < 130) this.send(best[1]); },
    key(code) { const turned = project(team[this.spots[0]].x, 0, SPOT[1])[0] > project(team[this.spots[1]].x, 0, SPOT[1])[0] ? 1 : 0; if (code == 'ArrowLeft') this.send(turned); if (code == 'ArrowRight') this.send(1 - turned); if (code == 'ArrowUp') this.send(2); },
  };

  const regate = {
    enter() { const { last } = this, a = SIDES[last.mine ? 0 : 1], d = SIDES[last.mine ? 1 : 0]; Object.assign(this, { a, d, t: 0, me: team[a.giver], foe: team[d.press], dir: last.side }); K.world.trace(null); game.taker = a.giver; this.lead = a.giver; game.giver = a.left; name(a.giver); game.shown = null; show(score()); this.me.face = null; sound.step(); },
    step(dt) {
      const { a, d, me, foe, last, dir } = this; this.t += dt; const met = this.t - 0.36; [a.left, a.right].forEach((id, i) => { const one = team[id]; go(one, (i ? 1 : -1) * 13, 26, 9); one.face = null; }); go(team[d.marks], me.x * 0.3, 24, 7); pose(team[d.gk], 0);
      if (met < 0) { me.vx = lerp(me.vx, 0, 0.2); me.vz = lerp(me.vz, -10, 0.2); me.state = { face: 'grit' }; K.dribble(me, 1.5); foe.face = 0; go(foe, me.x - dir * (last.open ? 1.6 : -1.2), me.z - 4.2, 9); } else { if (!this.cut) { this.cut = true; foe.act = { k: 'slide' }; foe.settled = false; sound.cut(); } quiebre(K, me, foe, dir, last.open, met, dt); }
      see(wide(), 4); if (met > 0.3 && !this.said) { this.said = true; const good = last.open == last.mine; shout(last.open ? (last.mine ? '¡Mano a mano!' : 'Se te escapó') : last.mine ? '¡Te la sacó!' : '¡Se la sacaste!', good ? 'oro' : 'rojo'); if (good) sound.crowd(0.25, 1.8); }
      if (met > (last.open ? 0.85 : 1.35) && !this.gone) { this.gone = true; const { v } = D; if (last.open && v.fase == 'juega' && v.games == D.games && v.stage == 'tiro' && v.turn == last.turn + 1) { D.turn = v.turn; start('tiroRed', { carry: true }); } else wipe(() => escena(), true); }
    },
  };

  const cruza = {
    enter() { K.world.trace(null); const a = SIDES[this.last.mine ? 0 : 1], d = SIDES[this.last.mine ? 1 : 0]; Object.assign(this, { a, d, mate: this.last.to ? a.right : a.left, mark: this.last.mark == null || this.last.mark == 2 ? null : this.last.mark ? a.right : a.left, s: -1 }); name(this.mate); game.shown = null; show(score()); const one = team[a.giver], goal = this.spot(); one.face = Math.atan2(goal[0] - one.x, goal[1] - one.z); this.tee = [ball.x, ball.z]; one.act = { k: 'kick', w: 0.2, how: 'pass', power: 0.6, left: false, tee: { x: ball.x, y: ball.z } }; one.settled = false; this.lead = this.mate; game.taker = this.mate; },
    spot() { return [(this.last.to ? 1 : -1) * (SPOT[0] - 0.5), SPOT[1] - 3]; },
    step(dt) {
      const { a, d, last } = this, giver = team[a.giver], mate = team[this.mate], marks = team[d.marks], press = team[d.press], off = team[this.mate == a.left ? a.right : a.left], [gx, gz] = this.spot(); giver.vx *= 0.85; giver.vz *= 0.85; if (!giver.act) { giver.face = null; go(giver, giver.x, 46, 8); giver.state = {}; }
      if (K.clock > 0.2 && this.s < 0) { this.s = 0; this.from = [ball.x, ball.z]; sound.step(); sound.hit(); world().dust(ball.x, ball.z, K.pixel ? 2 : 5, 0.5); }
      if (this.s >= 0 && this.s < 1) { this.s = Math.min(1, this.s + dt / 0.78); const s = this.s, u = 1 - (1 - s) * (1 - s * 0.35); Object.assign(ball, { free: false, x: lerp(this.from[0], gx, u), z: lerp(this.from[1], gz, u), y: K.R + 1.1 * 4 * s * (1 - s) }); }
      mate.face = this.s < 1 ? Math.atan2(ball.x - mate.x, ball.z - mate.z) : null; go(mate, gx + (gx > 0 ? 0.7 : -0.7), gz + 0.6, 11); mate.state = { alert: 1 }; go(off, off.x * 0.96, 26, 10); off.face = null; const chase = last.mark == null || last.mark == 2 ? 0 : last.mark ? 1 : -1; go(marks, chase * (SPOT[0] - 2.2), gz - 2.6, last.open ? 13 : 15); marks.face = null; go(press, giver.x, giver.z - 3, 7); press.face = null; pose(team[d.gk], 0); see(wide(), 4);
      if (this.s >= 1 && !this.told2) { this.told2 = true; mate.body.receive(); sound.step(); const good = last.open == last.mine; shout(last.open ? (last.mine ? '¡Libre!' : 'Se escapó') : last.mine ? 'Te leyó' : '¡La leíste!', good ? 'oro' : 'rojo'); if (good) sound.crowd(0.15, 1.2); }
      if (this.s >= 1 && !this.gone && K.clock > 1.45) { this.gone = true; const { v } = D; if (v.fase == 'juega' && v.games == D.games && v.stage == 'tiro' && v.turn == last.turn + 1) { D.turn = v.turn; start('tiroRed', { carry: true }); } else wipe(() => escena(), true); }
    },
  };

  const world = () => K.world, ellipse = (reach) => [reach, reach * 0.85];
  const tiroRed = {
    enter() {
      const { v } = D, [a, d] = people2(), far = FAR[v.kind], still = v.set != 'jugada', flank = v.x > 0 ? 1 : -1; this.still = still; this.mine = v.mine; this.reach = v.reach; SHOT.far = far; if (!this.carry) { const pool = a.feet, foot = still ? pool[(v.attack >> 1) % (v.set == 'penal' ? 4 : 3)] : v.x > 0 ? a.right : a.left; game.taker = foot; }
      if (game.giver == game.taker) game.giver = a.feet.find((id) => id != game.taker); game.wall = null; const kicker = team[game.taker], tee = { x: v.x, z: far }; this.spot = tee; this.x = v.x; game.flank = still ? 1 : v.x > 0 ? 1 : -1; this.face = Math.PI + game.flank * 0.6;
      if (!this.carry) { const wall = d.wall.filter((id) => id != game.taker); if (v.set == 'libre') { const near = lerp(v.x, Math.sign(v.x) * 3.4, 0.42), z = far - 11; game.wall = { men: wall, z }; field(game.taker, game.giver, d.gk, ...wall); wall.forEach((id, i) => place(team[id], near + (i - 1) * 2.05, z, 0)); place(team[game.giver], v.x - 13, far + 3); } else { field(game.taker, game.giver, d.gk); place(team[game.giver], 15, 46); } const run = still ? 6.4 : 2.6; place(kicker, tee.x + Math.sin(0.6) * game.flank * run, tee.z + Math.cos(0.6) * run); kicker.body.face = kicker.body.group.rotation.y = this.face; place(team[d.gk], 0, 0.9, 0); Object.assign(ball, { x: tee.x, y: K.R, z: tee.z, free: false, last: null }); seat(); this.set = true; }
      game.flip = v.x > 0 ? 1 : -1; this.gk = d.gk; this.aim = this.mine ? [0, 2.6] : [0, 2.7]; this.path = []; this.guide = K.guia(); this.lost = this.guide ? 0 : 1e9; this.nudge = true; this.lean = game.flip; this.since = 0; name(); show(score()); see(K.aimView(v.x)); if (!this.carry) shout(v.set == 'penal' ? 'Penales' : v.set == 'libre' ? 'Tiro libre' : this.mine ? 'Pateás' : `Patea ${rival().name}`, this.mine ? 'oro' : 'blanco');
    },
    step(dt) {
      if (!D) return; const kicker = team[game.taker], keeper = team[this.gk]; aside();
      if (!this.set) { if (charge(kicker, this.spot, this.face, 13, dt, game.flank > 0) || K.clock > 2.6) { this.set = true; const [x, z] = kicker.body.runUp([this.spot.x, this.spot.z], this.face, WIND, game.flank > 0); this.post = [x, z]; } }
      else { if (this.post) go(kicker, ...this.post, 5); else { kicker.vx *= 0.8; kicker.vz *= 0.8; } kicker.face = this.face; kicker.state = { face: 'grit', brace: 0.25, alert: 1 }; const k = 1 - Math.exp(-dt * 10); Object.assign(ball, { free: false, x: lerp(ball.x, this.spot.x, k), y: K.R, z: lerp(ball.z, this.spot.z, k) }); }
      keeper.vx = clamp((Math.sin(K.now * 1.3) * 0.7 - keeper.x) * 5, -4, 4); keeper.vz = (0.9 - keeper.z) * 4; keeper.face = 0; keeper.state = { brace: 0.8, alert: 1 }; see(K.aimView(this.spot.x), 5); pinta();
      if (this.set && K.clock > 0.5) D.mesa.estoy(D.turn); const { v } = D; if (this.on && !this.sent && D.mesa.left() < 180 && this.mine && v.turn == D.turn) { const plan = this.plan(); if (plan) this.fire(plan); } if (this.set && next()) return;
      const on = v.left != null && !this.sent && !v.chose[0] && v.turn == D.turn; if (on && !this.on) { this.on = true; this.since = K.clock; hush(); sound.pop(); ui.insertAdjacentHTML('beforeend', this.mine ? '<div class="hand"></div>' : `<div class="palm">${sign('atajar')}</div>`); this.hand = ui.querySelector('.hand'); this.palm = ui.querySelector('.palm'); } if (!on && this.on && !this.sent) this.on = false;
      tell(this, on && ((this.path && this.path.length > 2) || this.held) ? '' : on ? (this.mine ? (v.set == 'libre' ? K.guia() ? 'Por arriba o con comba' : '' : this.guide ? 'Arrastrá la pelota al arco' : 'Pateá') : 'Arrastrá a dónde volás') : this.sent || K.clock > 3 ? waits() : '');
    },
    late() {
      const { world: w } = K; if (this.mine) { if (!this.on && !this.sent) { w.trace(null); w.target.visible = false; if (this.hand) this.hand.style.visibility = 'hidden'; return; } if (this.sent) { if (this.hand) this.hand.style.visibility = 'hidden'; w.trace(null); w.target.visible = this.guide; w.target.position.set(...this.sent.to, 0.7); return; } PHASES.tiro.late.call(this, K.clock - this.since); return; }
      if (!this.palm) return; const [rx, ry] = ellipse(this.reach), [x, y] = this.aim, a = project(x - rx, y, 0.6), b = project(x + rx, y, 0.6), c = project(x, y + ry, 0.6), e = project(x, y - ry, 0.6); this.palm.style.visibility = this.on || this.sent ? '' : 'hidden'; Object.assign(this.palm.style, { transform: `translate(${(a[0] + b[0]) / 2}px,${(c[1] + e[1]) / 2}px) translate(-50%,-50%)`, width: `${b[0] - a[0]}px`, height: `${e[1] - c[1]}px` }); this.palm.classList.toggle('sent', !!this.sent);
    },
    plan() { return PHASES.tiro.plan.call(this); }, hint() { return PHASES.tiro.hint.call(this); }, make(to, bend) { return { from: [this.x, K.R, SHOT.far], to: [...to], bend, arc: game.wall ? 3.4 : 0.7 + SHOT.far * 0.022 }; },
    help(short) { this.lost = 0; this.helped = true; if (!short) tell(this, 'Arrastrá desde la pelota'); },
    at(x, y) { const [a, b] = mouthAt(x, y); this.aim = [clamp(a, -7.4, 7.4), clamp(b, 1, 6)]; },
    down(x, y) { if (!this.on || this.sent) return; if (this.mine) { this.keys = false; this.path = y > project(0, 0, 0)[1] + 30 ? [[x, y]] : []; } else { this.held = true; this.at(x, y); } },
    move(x, y) { if (!this.on || this.sent) return; if (this.mine) PHASES.tiro.move.call(this, x, y); else if (this.held) this.at(x, y); },
    up() { if (!this.on || this.sent) return; if (this.mine) PHASES.tiro.up.call(this); else if (this.held) { this.held = false; this.dive(); } },
    cancel() { this.path = []; this.held = false; },
    key(code) { const step = { ArrowLeft: [-0.85, 0], ArrowRight: [0.85, 0], ArrowUp: [0, 0.7], ArrowDown: [0, -0.7] }[code]; if (!this.on || this.sent) return; if (this.mine) { PHASES.tiro.key.call(this, code); return; } if (step) this.aim = [clamp(this.aim[0] + step[0], -7.4, 7.4), clamp(this.aim[1] + step[1], 1, 6)]; if (/Enter|Space/.test(code)) this.dive(); },
    fire(plan) { if (!this.on || this.sent) return; game.drawn = true; K.libro.seen.tiros = (K.libro.seen.tiros || 0) + 1; K.guardar(); this.sent = plan; this.path = []; sound.pop(); K.buzz(10); D.mesa.juega(D.turn, { at: plan.to, bend: plan.bend }); },
    dive() { this.sent = { to: this.aim }; sound.pop(); K.buzz(10); D.mesa.juega(D.turn, { at: this.aim }); },
  };

  const NOTES = { gol: ['', 'Voló al otro lado'], ataja: ['Te la leyó', ''], palo: ['Por un pelo', 'Se salvaron'], afuera: ['Se fue larga', 'Se la perdió'], barrera: ['Más alto o con comba', 'La tapó la barrera'] };
  const patadaRed = {
    enter() { const { last } = this, { world: w } = K; w.trace(null); w.target.visible = false; name(); game.shown = null; show(score()); this.mine = last.mine; this.lead = game.taker; this.gk = (last.mine ? SIDES[1] : SIDES[0]).gk; this.spot = { x: last.x, z: FAR[last.kind] }; this.face = Math.PI + game.flank * 0.6; this.still = last.set != 'jugada'; this.go = !this.still; this.at = 0; if (this.go) this.hit(); },
    hit() { this.go = true; this.at = K.clock; Object.assign(ball, { x: this.spot.x, y: K.R, z: this.spot.z }); swing(team[game.taker], this.spot, { left: game.flank > 0 }); sound.wind(300, 900, 0.08, 0.2, 0.4); },
    step(dt) {
      const { last } = this, kicker = team[game.taker], keeper = team[this.gk]; aside(); keeper.vx *= 0.8; keeper.vz = 0; keeper.face = 0; keeper.state = { brace: 1, alert: 1 }; see(K.aimView(this.spot.x), 6); kicker.face = this.face; kicker.state = { face: 'grit', coil: 1, open: clamp(last.plan.to[0] / -8, -1, 1) };
      if (!this.go) { if (charge(kicker, this.spot, this.face, 13, dt, game.flank > 0) || K.clock > 1.6) this.hit(); return; }
      if (K.clock >= this.at + WIND) { sound.hit(); sound.zap(); K.buzz(40); K.shake(0.3); K.world.dust(ball.x, ball.z, K.pixel ? 6 : 16, 0.9, [0, 3]); if (K.pixel) { K.world.ring(ball.x, ball.z, 1.6); K.world.burst(ball.x, 0.6, ball.z - 1, 0.55); } const k = keeper.x, [tx] = last.plan.to, to = last.out == 'ataja' ? tx : last.dive[0]; start('vuelo', { plan: last.plan, keep: k, side: Math.sign(to - k) || 1, kind: last.out, read: 0, hero: game.taker, gk: this.gk, mine: last.mine, time: SHOT.time, kick: 0, dive: last.idle[last.mine ? 1 : 0] && last.out != 'ataja' ? null : last.dive, note: last.idle[last.mine ? 0 : 1] ? 'Se acabó el tiempo' : NOTES[last.out][last.mine ? 0 : 1] }); }
    },
  };

  const finRed = {
    ...menu,
    enter() {
      enSala(null); const { v } = D, { won, season: s, duel } = v, foe = v.rival; hush(); document.body.classList.remove('cine'); K.world.calmNet(); K.world.trace(null); K.world.target.visible = false; reset(); K.tempo(1); game.us = v.score[0]; game.them = v.score[1]; const cast = won ? [team.arce, team.sosa, team.vega] : [team.toledo, team.rios, team.cabrera]; this.joy = true; this.paga = v.calle && (won || v.end != 'abandono') ? cobrar(`${v.code}-${v.games}`, won, v.score[0]) : 0; stageUp(this, cast); K.world.happy = won; if (won) { sound.crowd(0.4, 3); if (K.pixel) K.world.party(0, 6, K.row(), 90); } this.draw(); this.asked = false; back = 'online';
      if (!v.listo) this.wait = true;
    },
    step() { this.cast.forEach((one, i) => { one.face = 0; one.state = { cheer: 1, lead: i ? 0 : 1, face: 'joy' }; }); see(this.view(), 3); },
    draw() {
      const { v } = D, { won, season: s, duel, score: goals, end, again } = v, foe = v.rival.name, head = won ? '¡Ganaste!' : 'Perdiste', page = v.copa && v.ficha, gain = v.tarde ? 'Terminó fuera de hora. No suma' : page ? (page.left ? `Te ${page.left == 1 ? 'queda 1' : `quedan ${page.left}`}. Vas ${page.w}-${page.l}` : `Terminaste la Copa ${page.w}-${page.l}`) : !s ? '' : s.extra ? FUERA[s.extra] : s.star ? '¡Campeón de la División 1!' : s.up ? `¡Subís a la ${division(s.to)}!` : s.down ? `Bajás a la ${division(s.to)}` : s.over ? `Seguís en la ${division(s.to)}` : paso(s);
      const lead = v.copa ? '' : again[1] ? `${foe} quiere otra` : again[0] ? (v.maquina ? 'Arranca otro' : `Esperando a ${foe}`) : v.away ? `${foe} se fue` : '';
      show(`<div class="end road">${line(end == 'abandono' ? (won ? `${foe} abandonó` : 'Te fuiste') : `${goals[0]} a ${goals[1]}${v.maquina ? ' con la máquina' : v.calle ? ` con ${foe}` : ''}`)}${K.pixel ? big(head, won ? 'oro' : 'blanco', 4) : `<b>${head}</b>`}${duel ? `<div class="chips2" aria-label="Clásico">${chip('Vos', duel.won[0], 'we')}${chip(foe, duel.won[1], 'they')}</div>${mood(duel)}` : ''}${page ? ronda(page.res, page.res.length + page.left) : ''}${this.paga ? `<div class="purse gain" aria-label="Ganaste ${this.paga} ${this.paga == 1 ? 'moneda' : 'monedas'}"><i class="coin"></i>${K.pixel ? px(`+${this.paga}`, { lean: false, rim: false, deep: 0, tone: 'oro' }) : `<b>+${this.paga}</b>`}</div>` : ''}${gain && lead ? line(gain) : ''}<span class="told">${line(lead || gain || ' ')}</span></div>${v.copa ? (page && !page.left ? dock('casa', 'tabla', 'Ver la Copa') : dock('busca', 'mundo', 'Otro rival', round('casa', 'casa', 'Volver al inicio'))) : again[0] ? `<div class="dock"><div class="go">${main('espera', 'again', 'Esperando', { off: true })}${round('casa', 'casa', 'Volver al inicio')}</div></div>` : dock('otra', 'again', 'Otra vez', `${v.calle ? round('busca', 'mundo', 'Buscar otro rival') : ''}${round('casa', 'casa', 'Volver al inicio')}`)}`);
    },
    turn(v, was) { if (this.gone) return; if (v.fase == 'juega') { this.gone = true; enSala(v.code); sound.whistle(); arranca(); return; } const key = [v.again, v.away, v.listo].join(); if (key != this.drawn) { if (v.again[1] && this.drawn && !this.rang) { this.rang = true; sound.pop(); K.buzz([30, 40, 30]); } this.drawn = key; this.draw(); } },
    press(what) { if (this.gone) return; const { copa } = D.v; if (what == 'otra' && !copa) { sound.pop(); D.mesa.otra(); } if (/casa|busca/.test(what)) this.leave(() => { D && D.mesa.chau(); D = null; enSala(null); game.duelo = null; start(what == 'busca' ? 'busca' : copa ? 'finde' : 'online', what == 'busca' ? { copa } : {}); }); },
    key(code) { if (/Enter|Space/.test(code)) { const node = ui.querySelector('.main:not(.off)'); if (node) this.press(node.dataset.do); } if (code == 'Escape') this.press('casa'); },
  };

  const api = { sigue() { if (!D) return; const { v } = D; if (v.fase == 'fin') termina(true); else escena(); }, sale() { const copa = D && D.v && D.v.copa; if (D) { D.mesa.chau(); D = null; enSala(null); } game.duelo = null; game.wall = null; start(copa ? 'finde' : 'online'); }, reloj, get yo() { return (libro.red && libro.red.name) || 'Bola'; }, get on() { return !!D; }, get estado() { return D; } };
  const phases = { online, nombre, cita, sala, busca, clasico, tabla, finde: findes, cruce, cruza, regate, tiroRed, patadaRed, finRed };
  return { phases, api, kit: { menu, stageUp, deny, bar, compartir }, sondear, red, async aviso() { if (!red.listo || !conocido()) return false; try { const got = await pedir('inicio'); mine = got.yo; call = got.llamada; return !!call; } catch { return false; } }, invitado: () => { const code = new URLSearchParams(location.search).get('sala') || enSala(); return code && /^[A-Za-z2-9]{5}$/.test(code) ? code.toUpperCase() : null; } };
};
