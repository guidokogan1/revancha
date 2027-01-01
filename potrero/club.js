import { libro, guardar, abrir } from './liga.js';
import { pedir, red, FALLAS } from './red.js';
import { copia, subir, adoptar, enlace, traer, empezado } from './copia.js';

const WHY = { ...FALLAS, codigo: 'Ese código no va. Pedí otro.', club: 'Ese club no está.', pausa: 'Muchos intentos. Esperá diez minutos.' };

export const club = (K, { menu, stageUp, deny, bar, compartir }) => {
  const { ui, px, big, show, main, dock, start, sound, extra, door } = K, line = (text) => K.line(text);
  const ask = (text) => (K.pixel ? K.wrap(text.toUpperCase(), K.wide ? 3 : 2).map((row) => px(row, { size: K.wide ? 3 : 2, tall: K.wide ? 5 : 4, tone: 'oro' })).join('') : `<b class="ask">${text}</b>`);
  const page = (title, note, foot) => show(`${bar('')}<div class="end road salvo">${ask(title)}<span class="told" role="status" aria-label="${note}">${line(note)}</span></div>${foot}`);
  const coins = (one) => `${one.coins} ${one.coins == 1 ? 'moneda' : 'monedas'}`, level = (one) => `Nivel ${one.level}`;
  const hace = (at) => { const mins = Math.max(0, Math.round((Date.now() - at) / 60000)); return mins < 2 ? 'recién' : mins < 60 ? `hace ${mins} min` : mins < 1440 ? `hace ${Math.round(mins / 60)} h` : `hace ${Math.round(mins / 1440)} ${Math.round(mins / 1440) == 1 ? 'día' : 'días'}`; };
  const busy = async (phase, work) => { if (phase.busy) return; phase.busy = true; try { await work(); } catch (error) { if (K.phase == phase) deny(WHY[error.code] || WHY.red); } finally { phase.busy = false; } };
  const base = { ...menu, key(code) { if (code == 'Escape') this.press('vuelve'); if (/Enter|Space/.test(code)) { const node = ui.querySelector('.main,.gold'); if (node) this.press(node.dataset.do); } } };

  const guarda = {
    ...base,
    enter() { libro.seen.guarda = true; guardar(); stageUp(this); this.draw(); if (!empezado()) return; this.state = 'va'; this.draw(); subir().then((ok) => { if (K.phase != this) return; if (copia.choque) { this.leave(() => start('elige', { choque: true })); return; } this.state = ok ? 'bien' : 'mal'; this.draw(); }); },
    draw() {
      const { state } = this, off = state != 'bien'; if (!empezado()) { page('Todavía no hay nada para guardar', 'Jugá un partido y se guarda solo', `<div class="dock">${extra('trae', 'Traer mi club')}</div>`); return; }
      page(state == 'bien' ? 'Tu club está guardado' : state == 'mal' ? 'Sin señal' : 'Guardando', state == 'mal' ? 'Tu club sigue en este teléfono' : 'El link abre tu club. Mandátelo a vos.', dock(state == 'mal' ? 'denuevo' : 'manda', state == 'mal' ? 'again' : 'invitar', state == 'mal' ? 'Reintentar' : 'Mandar link', '', `<div class="go">${extra('codigo', 'Dar código')}${extra('trae', 'Traer otro')}</div>`)); ui.querySelectorAll('[data-do=manda],[data-do=codigo]').forEach((node) => { node.disabled = off; });
    },
    press(what) { if (what == 'vuelve') this.leave(() => start('miclub')); if (what == 'denuevo') { sound.pop(); this.enter(); } if (what == 'manda' && this.state == 'bien') { sound.pop(); compartir(this, { text: 'Mi club de Bola Fútbol', url: enlace(), label: 'Link de tu club' }); } if (what == 'codigo' && this.state == 'bien') this.leave(() => start('codigo')); if (what == 'trae') this.leave(() => start('trae', { from: 'guarda' })); },
  };

  const codigo = {
    ...base,
    enter() { stageUp(this); page('Un segundo', 'Pidiendo el código', ''); this.load(); },
    load() { return busy(this, async () => { const got = await pedir('pasa'); if (K.phase != this) return; this.code = got.codigo; show(`${bar('')}<div class="end road salvo">${line('Escribilo en el otro teléfono')}<div class="clave" aria-label="${[...this.code].join(' ')}">${K.pixel ? px(this.code, { size: 3, tone: 'oro', lean: false }) : `<b>${this.code}</b>`}</div><span class="told">${line('Dura 10 minutos')}</span></div>${dock('denuevo', 'again', 'Otro código')}`); }).then(() => { if (K.phase == this && !this.code) ui.insertAdjacentHTML('beforeend', dock('denuevo', 'again', 'Reintentar')); }); },
    press(what) { if (what == 'vuelve') this.leave(() => start('guarda')); if (what == 'denuevo' && !this.busy) { sound.pop(); this.code = null; const old = ui.querySelector('.dock'); if (old) old.remove(); this.load(); } },
  };

  const trae = {
    ...base,
    enter() { stageUp(this); show(`${bar('')}<div class="end road salvo">${ask('Traer mi club')}<span class="told" role="status" aria-label="${this.nota || 'Pedilo en el otro teléfono, en Mi club'}">${line(this.nota || 'Pedilo en el otro teléfono, en Mi club')}</span></div><form class="dock"><input class="field" name="clave" maxlength="120" autocomplete="off" autocapitalize="characters" enterkeyhint="go" spellcheck="false" placeholder="Código o link" aria-label="Código o link"><div class="go">${main('dale', 'bajar', 'Traer')}</div></form>`); const form = ui.querySelector('form'); form.addEventListener('submit', (e) => { e.preventDefault(); this.send(); }); if (!matchMedia('(pointer:coarse)').matches) form.clave.focus({ preventScroll: true }); },
    send() { return busy(this, async () => { const field = ui.querySelector('.field'), text = field.value.trim(), [, key] = text.match(/#club=([0-9a-f]{32})\b/) || [], code = text.replace(/[\s-]/g, ''); if (!key && code.length != 6) { deny('Son 6 letras'); field.focus(); return; } const got = key ? await traer(key) : await pedir('recibe', { codigo: code }).then(({ secret, name, copia: one }) => ({ secret, alias: name, copia: one })); if (K.phase != this) return; field.blur(); this.leave(() => start('elige', got)); }); },
    press(what) { if (what == 'vuelve') this.leave(() => start(this.from || 'inicio')); if (what == 'dale') this.send(); },
  };

  const elige = {
    ...base,
    enter() {
      stageUp(this); if (this.choque) this.copia = copia.choque; const { copia: got } = this; if (!got) { start('inicio'); return; } const mine = empezado(), there = abrir(got.libro);
      if (!mine) { page(this.vuelve ? 'Encontramos tu club' : 'Este es tu club', `${level(there)}, ${coins(there)}`, dock('otro', 'play', 'Seguir', '', this.vuelve ? extra('cero', 'Empezar de cero') : '')); return; }
      const ahead = there.level * 100 + there.step >= libro.level * 100 + libro.step; show(`${bar('')}<div class="end road salvo">${ask(this.choque ? 'Jugaste en dos lugares' : '¿Con cuál seguís?')}<span class="told">${line('El otro se pierde')}</span></div><div class="dock doors">${door('otro', this.choque ? 'telefono' : 'bajar', level(there), { sub: `${this.choque ? 'El otro' : 'El que llega'}, ${hace(got.at)}`, gold: ahead })}${door('este', 'casa', level(libro), { sub: 'El de acá', gold: !ahead })}</div>`);
    },
    press(what) {
      if (what == 'vuelve') { copia.luego = true; this.leave(() => start('inicio')); } if (what == 'cero') { libro.seen.cero = true; guardar(); this.leave(() => start('inicio')); }
      if (what == 'otro' && !this.gone) { sound.pop(); if (adoptar(this)) this.gone = true; else deny(WHY.red); }
      if (what == 'este') { if (!this.choque) { this.leave(() => start('inicio')); return; } busy(this, async () => { sound.pop(); const ok = await subir({ fuerza: this.copia.v }); if (K.phase != this) return; if (ok) this.leave(() => start('inicio')); else if (copia.choque && copia.choque != this.copia) this.enter(); else deny(WHY.red); }); }
    },
  };
  return { guarda, codigo, trae, elige };
};
