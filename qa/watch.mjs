import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { bundle } from '../tools/bundle.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.NODE_PATH ? `${process.env.NODE_PATH}/playwright` : 'playwright');
const [scene = 'shot_0', ...rest] = process.argv.slice(2), given = Object.fromEntries(rest.map((part) => part.replace(/^--/, '').split('=')));
const size = given.size || 'wide', hand = given.hand || 'normal', scheme = given.scheme || 'jug', out = given.out || join(tmpdir(), 'watch'), name = given.name || [scene, size, hand, scheme].join('-');
const [kind, index = '0'] = scene.split('_'), long = kind == 'match' || kind == 'ch', every = +(given.every || (long ? 450 : 120)), seconds = +(given.seconds || (long ? 170 : 12)), seed = +(given.seed || 7);
const [width, height] = { wide: [844, 390], tall: [390, 844], desk: [1440, 900], small: [667, 320] }[size], touch = size != 'desk';
mkdirSync(out, { recursive: true });

const page = join(mkdtempSync(join(tmpdir(), 'watch-')), 'index.html'), hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
writeFileSync(page, bundle().replace(hook, `${hook}window.__t={get M(){return M},S,startMatch,matchOpts,drillOpts,chOpts,cpuRival,CH,DRILL,ST,gfx,hud,tall,G0,G1,SAVE,W,MOUTH};`));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const tab = await (await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch })).newPage(), errors = [];
tab.on('pageerror', (error) => errors.push(error.stack.slice(0, 300)));
await tab.addInitScript((from) => {
  let state = from; Math.random = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const later = window.setTimeout.bind(window), drop = window.clearTimeout.bind(window), queue = new Map(); let ids = 1e6;
  window.setTimeout = (run, span = 0, ...args) => { if (!window.__on) return later(run, span, ...args); queue.set(++ids, { run: () => run(...args), at: window.__fake + span }); return ids; };
  window.clearTimeout = (id) => { queue.delete(id); drop(id); };
  window.__due = () => queue.forEach(({ run, at }, id) => { if (at <= window.__fake) { queue.delete(id); run(); } });
  const real = performance.now.bind(performance); window.__fake = 0; performance.now = () => (window.__on ? window.__fake : real());
}, seed);
await tab.goto(`file://${page}`);
await tab.waitForTimeout(300);
await tab.evaluate(() => document.querySelector('#onbSkip').click());
await tab.evaluate(human, { kind, index, hand, scheme, touch });

const cells = [];
for (let ms = 0; ms < seconds * 1000; ms += every) {
  const seen = await tab.evaluate((span) => __w.run(span), every), file = join(out, `${name}-${String(cells.length).padStart(3, '0')}.jpg`);
  await tab.screenshot({ path: file, type: 'jpeg', quality: 82 });
  cells.push({ file, ms: ms + every, ...seen });
  if (seen.over && cells.filter((cell) => cell.over).length > 3) break;
}
const report = await tab.evaluate(() => __w.report());
await browser.close();
writeFileSync(join(out, `${name}.json`), JSON.stringify({ scene, size, hand, scheme, seed, every, errors, ...report, cells: cells.map(({ file, ...cell }) => ({ file: file.split('/').at(-1), ...cell })) }, null, 1));
console.log(name, cells.length, 'frames', JSON.stringify(report.score), errors.length ? errors : '');

function human({ kind, index, hand, scheme, touch }) {
  const { S, W, G0, G1, SAVE, tall } = __t, PEOPLE = { careful: [700, 520, 1.2, 7, 0.02], normal: [560, 300, 2, 13, 0.05], flick: [380, 130, 1.5, 18, 0.04], clumsy: [800, 420, 3.5, 24, 0.075], curler: [560, 380, 2, 14, 0.2] };
  const [think, ms, shake, miss, bend] = PEOPLE[hand], gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.75, near = (q, by) => [q[0] + gauss() * by, q[1] + gauss() * by];
  S.opt.scheme = scheme == 'keyboard' ? 'jug' : scheme;
  const level = +index, lift = (by) => S.squad.forEach((one) => Object.keys(one).forEach((key) => { if (['spd', 'sho', 'pas', 'def', 'gk', 'sta', 'ovr'].includes(key)) one[key] = Math.min(99, one[key] + by); }));
  if (kind == 'match') { lift(level * 6.5); __t.startMatch({ ...__t.matchOpts(), st: __t.ST[Math.min(level, __t.ST.length - 1)], away: __t.cpuRival(level, 2), tut: false }); }
  else if (kind == 'ch') __t.startMatch(__t.chOpts(__t.CH.find((one) => one.id == index) || __t.CH[level]));
  else __t.startMatch(__t.drillOpts(kind, level));
  document.querySelector('#curtain').className = 'curtain';
  const { M } = __t, step = M.step.bind(M), draw = M.draw.bind(M), engine = __t.gfx(), paint = engine.draw.bind(engine), cv = document.querySelector('#mcv'), log = [], seenAt = performance.now();
  M.step = M.draw = () => {};
  window.__fake = seenAt; window.__on = 1;
  let clock = 0, last = null, eye = null, ballAt = null, down = null;
  const say = (what) => log.push({ ms: Math.round(clock), what }), rot = () => document.querySelector('#match').classList.contains('rot');
  const send = (type, q) => { const c = rot() ? { x: innerWidth - q[1], y: q[0] } : { x: q[0], y: q[1] }, event = new PointerEvent(type, { pointerId: 7, pointerType: touch ? 'touch' : 'mouse', clientX: c.x, clientY: c.y, bubbles: true, cancelable: true }); Object.defineProperty(event, 'timeStamp', { value: window.__fake }); cv.dispatchEvent(event); down = type == 'pointerup' ? null : q; };
  const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
  function* wait(span) { for (let t = 0; t < span; t += 1000 / 60) yield; }
  function* tap(q) { const at = near(q, 6); send('pointerdown', at); yield* wait(70); send('pointerup', at); }
  function* press(code, span = 70) { key('keydown', code); yield* wait(span); key('keyup', code); }
  function* stroke(from, to, span, bow) {
    const start = near(from, 8), end = near(to, miss), size = Math.hypot(end[0] - start[0], end[1] - start[1]) || 1, phase = Math.random() * 6;
    send('pointerdown', start); yield* wait(50);
    for (let t = 16; t <= span; t += 1000 / 60) { const u = Math.min(1, t / span), k = u * u * u * (10 - 15 * u + 6 * u * u), w = bow * size * Math.sin(Math.PI * k); send('pointermove', [start[0] + (end[0] - start[0]) * k - ((end[1] - start[1]) / size) * w + Math.sin(t / 17 + phase) * shake, start[1] + (end[1] - start[1]) * k + ((end[0] - start[0]) / size) * w + Math.cos(t / 19 + phase) * shake]); yield; }
    send('pointermove', end); send('pointerup', end);
  }
  function* shoot() {
    yield* wait(think * 0.9);
    if (!M.aim) return;
    const side = Math.random() < 0.5 ? -1 : 1, spot = { y: 32 + side * (3.2 + Math.random() * 2.6), h: 0.9 + Math.random() * 3.4 };
    say(`draws a shot to ${spot.y.toFixed(1)}, ${spot.h.toFixed(1)}`);
    if (scheme == 'keyboard') { yield* press(side > 0 ? 'ArrowRight' : 'ArrowLeft', 260); yield* press('KeyX', 380); return; }
    yield* stroke(M.ballAt(), M.mouthAt(spot.y, spot.h), ms * (0.75 + Math.random() * 0.5), bend * side);
  }
  function arrow(from, to) { const a = M.lens.P(from.x, from.y, 0), b = M.lens.P(to.x, to.y, 0), dx = b[0] - a[0], dy = b[1] - a[1]; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : dy > 0 ? 'ArrowDown' : 'ArrowUp'; }
  function* choose() {
    yield* wait(think * (0.8 + Math.random() * 0.8));
    if (!M.deciding || M.aim) return;
    const p = M.ctrl, far = Math.hypot(W - p.x, 32 - p.y), roll = Math.random(), mates = M.offers.length ? M.offers : M.team(0).filter((q) => !q.gk && !q.out && q !== p), drill = M.drill && M.drill.k;
    if (drill != 'pass' && M.canAim(p) && far < 30 && (roll < 0.75 || !mates.length)) { say('taps the goal'); if (scheme == 'keyboard') yield* press('KeyX'); else yield* tap(M.mouthAt(32 + gauss(), 2.4)); return; }
    const mate = mates[Math.random() < 0.7 ? 0 : (Math.random() * mates.length) | 0];
    const thru = drill == 'pass' && __t.DRILL.pass.list[M.drill.i].thru;
    if (mate && !p.set && (thru || roll > 0.8 && !drill)) { say('draws a through pass'); if (scheme == 'keyboard') { yield* press(arrow(p, mate)); yield* press('KeyV', 420); return; } yield* stroke(M.lens.P(p.x, p.y, 1.5), M.lens.P(Math.min(W - 5, mate.x + 11), mate.y, 0), 420, 0.06); return; }
    if (!drill && !p.set && roll < 0.22) { say('taps the grass to run'); if (scheme == 'keyboard') yield* press('KeyC', 320); else yield* tap(M.lens.P(Math.min(W - 6, p.x + 12), p.y + (32 - p.y) * 0.35, 0)); return; }
    if (mate) { say('taps a mate'); if (scheme == 'keyboard') { yield* press(arrow(p, mate)); yield* wait(150); yield* press('Space'); } else yield* tap(M.lens.P(mate.x, mate.y, 2)); }
  }
  function* save() {
    const at = M.parry; yield* wait(230);
    let finger = near([cv.clientWidth / 2, cv.clientHeight * 0.62], 30); say('goes to the circle');
    if (scheme == 'keyboard') { while (M.parry === at && !at.pick) { const ring = M.parryRing(), gap = ring.y - at.hand.y, rise = ring.h - at.hand.h, flip = M.lens.P(1, 34, 2)[0] > M.lens.P(1, 30, 2)[0] ? 1 : -1; ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].forEach((code) => key('keyup', code)); if (Math.abs(gap) > 0.4) key('keydown', gap * flip > 0 ? 'ArrowRight' : 'ArrowLeft'); if (Math.abs(rise) > 0.4) key('keydown', rise > 0 ? 'ArrowUp' : 'ArrowDown'); yield; } ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].forEach((code) => key('keyup', code)); return; }
    send('pointerdown', finger);
    while (M.parry === at && !at.pick) { const ring = M.parryRing(), goal = near(M.lens.P(SAVE.line, ring.y, ring.h), 3); finger = [finger[0] + (goal[0] - finger[0]) * 0.16, finger[1] + (goal[1] - finger[1]) * 0.16]; send('pointermove', near(finger, 1)); yield; }
    if (down) send('pointerup', finger);
  }
  function* mark() {
    yield* wait(1100 + Math.random() * 700);
    if (!M.guard) return;
    const right = Math.random() < 0.85, spot = right ? M.guard.will : M.guard.picks.find((q) => q !== M.guard.will) || M.guard.will; say(right ? 'reads the arrow' : 'reads it wrong');
    if (scheme == 'keyboard') { for (let i = 0; i < 6 && M.sel !== spot && M.guard; i++) { yield* press(arrow(M.sel || M.guard.o, spot === M.guard.o ? M.guard.o : spot)); yield* wait(90); } yield* press('Space'); return; }
    yield* tap(M.lens.P(spot.x, spot.y, 2));
  }
  function* real() {
    const me = M.ctrl;
    if (!me) { yield; return; }
    const o = M.ball.owner, goal = o && o.t == 0 ? { x: W, y: 32 } : { x: M.ball.x, y: M.ball.y }, dx = goal.x - me.x, dy = goal.y - me.y;
    if (scheme == 'keys') { ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].forEach((code) => key('keyup', code)); if (Math.abs(dx) > 1.5) key('keydown', dx > 0 ? 'ArrowRight' : 'ArrowLeft'); if (Math.abs(dy) > 1.5) key('keydown', dy > 0 ? 'ArrowDown' : 'ArrowUp'); }
    else { const far = Math.hypot(dx, dy) || 1; M.inp.x = dx / far; M.inp.y = dy / far; }
    yield* wait(180);
    const mine = o && o === M.ctrl, close = Math.hypot(W - me.x, 32 - me.y) < 24;
    if (mine && close) { say('shoots'); if (scheme == 'keys') yield* press('KeyX', 380); else { M.inp.down = true; M.inp.press = 1; M.inp.force = 1; yield* wait(380); M.inp.down = false; M.inp.release = 1; } yield* wait(500); }
    else if (mine && Math.random() < 0.12) { say('passes'); if (scheme == 'keys') yield* press('KeyZ'); else M.inp.passPress = 1; }
  }
  function* mind() {
    for (;;) {
      if (M.over || M.pause > 0 && !M.deciding) { yield; continue; }
      if (!M.key) { yield* real(); continue; }
      if (M.parry && !M.parry.pick) yield* save();
      else if (M.guard) yield* mark();
      else if (M.deciding) yield* (M.aim ? shoot() : choose());
      yield;
    }
  }
  const brain = mind(), jumps = [], stateOf = () => (M.over ? 'over' : M.cele > 0 ? 'goal party' : M.aim ? 'aim' : M.deciding ? 'choose' : M.guard ? 'guard' : M.parry ? (M.parry.pick ? 'dive' : 'save') : M.ball.shot ? 'shot flies' : `${M.mode || 'real'}`);
  const camera = () => { const { x, y, z } = engine.camera.position; return [x, y, z]; };
  window.__w = {
    run(span) {
      const before = log.length; engine.draw = () => {};
      for (let t = 0; t < span - 1; t += 1000 / 60) {
        brain.next();
        for (let i = 0; i < 2; i++) if (!M.over) step(1 / 120);
        window.__fake += 1000 / 60; clock += 1000 / 60; __due(); M.frames = 1; draw();
        const now = stateOf(), at = camera(), b = engine.ball.position;
        if (now !== last) { say(`[${now}]`); last = now; }
        if (eye) { const far = Math.hypot(...at.map((v, i) => v - eye[i])); if (far > 3) jumps.push({ ms: Math.round(clock), camera: +far.toFixed(1), state: now }); }
        if (ballAt && !(Number.isFinite(b.x) && Math.hypot(b.x - ballAt[0], b.z - ballAt[1]) < 3)) jumps.push({ ms: Math.round(clock), ball: +Math.hypot(b.x - ballAt[0], b.z - ballAt[1]).toFixed(1), state: now });
        eye = at; ballAt = [b.x, b.z];
      }
      engine.draw = paint; draw(); __t.hud();
      return { state: last, tempo: +(M.tempo || 1).toFixed(2), score: [...M.score], minute: Math.round(M.time), over: !!M.over, did: log.slice(before).map((one) => one.what) };
    },
    report() {
      const spans = {}; let from = null;
      log.filter((one) => one.what[0] == '[').forEach((one) => { if (from) spans[from.what] = (spans[from.what] || 0) + one.ms - from.ms; from = one; });
      return { score: [...M.score], seconds: Math.round(clock / 1000), time: spans, log, jumps, drill: M.drill && { ok: M.drill.ok, tries: M.drill.tries, level: M.drill.lvl } };
    },
  };
}
