import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { bundle } from '../tools/bundle.mjs';

const { chromium } = createRequire(import.meta.url)(`${process.env.NODE_PATH || '/opt/node22/lib/node_modules'}/playwright`);
const page = join(mkdtempSync(join(tmpdir(), 'human-')), 'index.html'), hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
writeFileSync(page, bundle().replace(hook, `${hook}window.__t={get M(){return M},matchOpts,startMatch,gfx,tall,W,G0,G1,MOUTH};`));
const SIZES = { wide: [844, 390], tall: [390, 844], desk: [1440, 900] }, tries = +(process.env.TRIES || 8), only = process.env.SIZE;
const SPOTS = [[91, 32], [86, 26], [84, 42], [76, 34], [70, 24], [66, 44]];
const PEOPLE = {
  careful: { ms: 520, shake: 1.2, miss: 9, bow: 0.02, part: 1 },
  normal: { ms: 300, shake: 2, miss: 16, bow: 0.05, part: 1 },
  flick: { ms: 130, shake: 1.5, miss: 20, bow: 0.04, part: 0.5 },
  clumsy: { ms: 420, shake: 3.5, miss: 26, bow: 0.075, part: 0.85 },
  curler: { ms: 380, shake: 2, miss: 16, bow: 0.2, part: 1 },
};
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const rows = [], errors = [];

async function walk(size) {
  const [width, height] = SIZES[size], tab = await (await browser.newContext({ viewport: { width, height }, hasTouch: size != 'desk', isMobile: size != 'desk' })).newPage();
  tab.on('pageerror', (error) => errors.push(error.stack.slice(0, 300)));
  await tab.addInitScript(() => { const real = performance.now.bind(performance); window.__fake = 0; performance.now = () => (window.__on ? window.__fake : real()); });
  await tab.goto(`file://${page}`);
  await tab.waitForTimeout(300);
  await tab.evaluate(() => document.querySelector('#onbSkip').click());
  await tab.evaluate(() => { __t.startMatch({ ...__t.matchOpts(), tut: false }); document.querySelector('#curtain').className = 'curtain'; });
  await tab.waitForTimeout(400);
  const names = Object.keys(PEOPLE);
  for (let n = 0; n < tries; n++) {
    const who = names[n % names.length], spot = SPOTS[(n * 5 + (size == 'tall' ? 2 : 0)) % SPOTS.length];
    rows.push({ size, who, ...await tab.evaluate(async ({ who, spot, hand, n }) => {
      const { M, W, G0, G1, MOUTH, tall } = __t, cv = document.querySelector('#mcv'), gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.75;
      window.__on = 1; window.__fake ||= 1e5;
      if (!M.__s) { M.__s = M.step.bind(M); M.__d = M.draw.bind(M); M.step = () => {}; M.draw = () => {}; }
      const go = (ms) => { for (let t = 0; t < ms; t += 1000 / 60) { M.__s(1 / 60); window.__fake += 1000 / 60; } M.frames = ms / 16; __t.gfx().draw = () => {}; M.__d(); };
      M.pause = 0; M.cele = 0; M.eye = M.guard = M.parry = null; M.resume(); M.mode = 'atk'; M.score = [0, 0]; M.time = 5; M.ball.inGoal = -1; M.ball.gone = null; M.ball.shot = false; M.cut = true;
      const p = M.team(0).find((q) => q.r == 'DEL'), [x, y] = spot, keeper = M.team(1).find((q) => q.gk);
      M.ps.forEach((q) => { q.act = q.wind = q.set = null; q.stun = 0; q.rest = 0; });
      Object.assign(p, { x, y, vx: 0, vy: 0, fx: 1, fy: 0 }); Object.assign(M.ball, { owner: p, x: x + 1, y, z: 0, vx: 0, vy: 0, vz: 0 }); Object.assign(keeper, { x: 98.2, y: 32 + (y - 32) * 0.3 });
      M.team(1).filter((q) => !q.gk).forEach((q, i) => Object.assign(q, { x: x + [5, 3, -5, -9][i % 4], y: y + [6, -7, 4, -5][i % 4] })); M.team(0).filter((q) => !q.gk && q !== p).forEach((q, i) => Object.assign(q, { x: x - 8, y: 12 + i * 18 }));
      M.special = null; M.fury = n % 6 == 5 ? 1 : 0; M.decide(p); M.startAim(); for (let i = 0; i < 16; i++) go(50);
      const body = () => { const actor = __t.gfx().actors.get(p); if (actor && (!actor.group.visible || actor.body.material.opacity < 0.6)) return null; const seat = actor ? { x: actor.group.position.x, y: actor.group.position.z } : p, f = M.lens.P(seat.x, seat.y, 0), h = M.lens.P(seat.x, seat.y, 4.4), r = Math.abs(f[1] - h[1]) * 0.1; return { x0: Math.min(f[0], h[0]) - r, x1: Math.max(f[0], h[0]) + r, y0: h[1], y1: f[1] }; };
      const front = (x0, y0) => (x0 - p.x) * (W - p.x) + (y0 - p.y) * (32 - p.y) > 0, covered = (at) => { const b = body(); return !!b && at[0] > b.x0 && at[0] < b.x1 && at[1] > b.y0 && at[1] < b.y1; };
      const cw = cv.clientWidth, ch = cv.clientHeight, inside = (at) => at[0] > 4 && at[0] < cw - 4 && at[1] > 4 && at[1] < ch - 4;
      const side = Math.random() < 0.5 ? -1 : 1, want = { y: 32 + side * (3.4 + Math.random() * 2.4), h: 1 + Math.random() * 3.4 }, a = M.ballAt(), e = M.mouthAt(want.y, want.h), l0 = M.mouthAt(G0, 0), l1 = M.mouthAt(G1, MOUTH.h);
      const blind = covered(e) || covered(M.lens.P(keeper.x, keeper.y, 3)), goalWide = Math.abs(l1[0] - l0[0]) / cw, seen = [l0, l1, a].every(inside);
      const rot = document.querySelector('#match').classList.contains('rot'), send = (k, q) => { const c = rot ? { x: innerWidth - q[1], y: q[0] } : { x: q[0], y: q[1] }; const event = new PointerEvent(k, { pointerId: 7, pointerType: 'touch', clientX: c.x, clientY: c.y, bubbles: true, cancelable: true }); Object.defineProperty(event, 'timeStamp', { value: window.__fake }); cv.dispatchEvent(event); };
      const s0 = [a[0] + gauss() * 10, a[1] + gauss() * 8], end = [a[0] + (e[0] - a[0]) * hand.part + gauss() * hand.miss, a[1] + (e[1] - a[1]) * hand.part + gauss() * hand.miss * 0.8], len = Math.hypot(end[0] - s0[0], end[1] - s0[1]), bow = hand.bow * side * (0.7 + Math.random() * 0.6) * len, ms = hand.ms * (0.75 + Math.random() * 0.5), phase = Math.random() * 6;
      send('pointerdown', s0); window.__fake += 40 + Math.random() * 70;
      for (let t = 0; t <= ms; t += 16) { window.__fake += 16; if (Math.random() < 0.08) continue; const u = Math.min(1, t / ms), k = u * u * u * (10 - 15 * u + 6 * u * u), w = bow * Math.sin(Math.PI * k), nx = -(end[1] - s0[1]) / len, ny = (end[0] - s0[0]) / len; send('pointermove', [s0[0] + (end[0] - s0[0]) * k + nx * w + Math.sin(t / 17 + phase) * hand.shake, s0[1] + (end[1] - s0[1]) * k + ny * w + Math.cos(t / 19 + phase) * hand.shake]); }
      send('pointermove', end); if (Math.random() < 0.5) window.__fake += Math.random() * 90;
      const ink = M.press && M.press.path ? M.inkShot(M.press.path) : null; send('pointerup', end);
      const out = { ink: !!ink, power: !!M.special, goalWide: +goalWide.toFixed(2), blind, seen, bend: ink ? +ink.bend.toFixed(1) : 0, pow: ink ? +ink.pow.toFixed(2) : 0 };
      if (!ink) return { ...out, path: M.press, aim: JSON.stringify(M.aim), at: [s0, end], ball: a, target: e };
      let hit = 0, frames = 0, hidBall = 0, hidKeeper = 0, off = 0, jump = 0, last = null, wait = 0, land = null, prior = M.ball.x;
      for (let i = 0; i < 190; i++) {
        const before = { x: M.ball.x, y: M.ball.y, z: M.ball.z }; go(16); const b = M.ball, bow = M.bendAt(b.x);
        if (b.owner === p) { wait++; continue; }
        if (!hit) hit = i; if (!land && before.x < 99.9 && b.x >= 99.9 && (b.inGoal >= 0 || b.shot && b.gone == null)) land = { y: b.y, h: tall(b.z) };
        const at = M.lens.P(b.x, b.y + bow, tall(b.z)); frames++; if (covered(at) && front(b.x, b.y)) hidBall++; if (covered(M.lens.P(keeper.x, keeper.y, 2.6))) hidKeeper++; if (!inside(at) && Math.abs(b.y + bow - 32) < 7 && tall(b.z) < 6) off++;
        if (last && !b.owner) jump = Math.max(jump, Math.hypot(at[0] - last[0], at[1] - last[1]) / cw); last = at;
        if (b.inGoal >= 0 || b.owner || !b.shot || b.gone != null) break;
      }
      if (land) { out.near = +Math.hypot(land.y - ink.y, land.h - tall(ink.z)).toFixed(2); out.meant = +Math.hypot(land.y - want.y, land.h - want.h).toFixed(2); }
      return { ...out, goal: M.score[0], wait: Math.round(wait * 16), frames, hidBall, hidKeeper, off, jump: +jump.toFixed(3) };
    }, { who, spot, hand: PEOPLE[who], n }) });
  }
}
const sizes = Object.keys(SIZES).filter((size) => !only || size == only);
await Promise.all([walk(sizes[0]), ...(sizes[1] ? [walk(sizes[1])] : [])]);
if (sizes[2]) await walk(sizes[2]);
await browser.close();
const shots = rows.filter((row) => row.ink), sum = (key, list = shots) => list.reduce((total, row) => total + (row[key] || 0), 0), share = (a, b) => (b ? a / b : 0);
if (process.env.TABLE) rows.forEach((row) => console.log(JSON.stringify(row)));
Object.keys(PEOPLE).forEach((who) => { const list = shots.filter((row) => row.who == who); if (list.length) console.log(`   ${who.padEnd(8)} shots ${list.length}  goals ${sum('goal', list)}  power ${share(sum('pow', list), list.length).toFixed(2)}  bend ${share(list.reduce((t, r) => t + Math.abs(r.bend), 0), list.length).toFixed(1)}`); });
const met = shots.filter((row) => row.near != null), checks = [
  ['every human stroke becomes a shot', shots.length == rows.length, `${shots.length} of ${rows.length}`],
  ['the ball, both posts and the bar are in frame while aiming', rows.every((row) => row.seen), rows.filter((row) => !row.seen).length],
  ['the shooter covers neither the target nor the keeper while aiming', rows.every((row) => !row.blind), rows.filter((row) => row.blind).length],
  ['the goal fills at least 38% of the width', rows.every((row) => row.goalWide >= 0.38), Math.min(...rows.map((row) => row.goalWide))],
  ['the flying ball is not covered', share(sum('hidBall'), sum('frames')) < 0.04, `${(share(sum('hidBall'), sum('frames')) * 100).toFixed(1)}% of frames`],
  ['the keeper is not covered while the ball flies', share(sum('hidKeeper'), sum('frames')) < 0.06, `${(share(sum('hidKeeper'), sum('frames')) * 100).toFixed(1)}% of frames`],
  ['a ball on target never leaves the frame', sum('off') == 0, sum('off')],
  ['the ball never jumps on screen', shots.every((row) => row.jump < 0.09), Math.max(...shots.map((row) => row.jump))],
  ['the ball lands near where the stroke ended, and a hard shot less exactly', met.every((row) => row.near < 0.6 + row.pow), Math.max(...met.map((row) => row.near))],
  ['the boot meets the ball within 0.7 s, or 1.2 s with the cut of a special shot', shots.every((row) => row.wait <= (row.power ? 1200 : 700)), `${Math.max(0, ...shots.filter((row) => !row.power).map((row) => row.wait))} and ${Math.max(0, ...shots.filter((row) => row.power).map((row) => row.wait))}`],
  ['a straight stroke with a natural thumb arc stays almost straight', shots.filter((row) => ['careful', 'normal', 'flick'].includes(row.who)).every((row) => Math.abs(row.bend) < 1.6), Math.max(...shots.filter((row) => ['careful', 'normal', 'flick'].includes(row.who)).map((row) => Math.abs(row.bend)))],
  ['people who aim at the corners score between 30% and 75%', share(sum('goal'), shots.length) >= 0.3 && share(sum('goal'), shots.length) <= 0.75, `${Math.round(share(sum('goal'), shots.length) * 100)}%`],
  ['no page errors', !errors.length, errors[0] || 0],
];
checks.forEach(([name, ok, value]) => console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} (${value})`));
process.exit(checks.every(([, ok]) => ok) ? 0 : 1);
