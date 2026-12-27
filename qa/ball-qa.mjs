import { bundle } from '../tools/bundle.mjs';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const source = bundle(), hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
if (!source.includes(hook)) throw new Error('prototype boot line changed; update the ball hook');
const page = join(mkdtempSync(join(tmpdir(), 'revancha-ball-')), 'index.html');
writeFileSync(page, source.replace(hook, `route();window.__t={get M(){return M},get S(){return S},matchOpts,startMatch,gfx};`));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const tab = await browser.newPage({ viewport: { width: 480, height: 300 } }), errors = [];
tab.on('pageerror', (error) => errors.push(error.message));
await tab.addInitScript(() => { let n = 7; Math.random = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 2 ** 32; }; });
await tab.goto(`file://${page}`);
const seen = await tab.evaluate((matches) => {
  const STEP = 1 / 60, out = { jumps: [], touch: [], sunk: 0, low: 9, frames: 0, kicks: [], hold: [], heads: [], throws: [], still: [], free: [], tight: [], long: [] };
  const { S } = __t;
  S.onb = 1;
  S.opt.scheme = 'keys';
  let clock = 1;
  for (let round = 0; round < matches; round++) {
    __t.startMatch({ ...__t.matchOpts(), scheme: 'keys', demo: true, tut: false });
    const { M } = __t, E = __t.gfx();
    M.draw();
    const V = E.ball.position.constructor, spot = (bone, x, y, z) => bone.localToWorld(new V(x, y, z));
    const gapTo = (p, a, b, thick, size) => { const line = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(line) / line.lengthSq())); return p.distanceTo(a.clone().addScaledVector(line, t)) - thick - size; };
    let last = null, owner = null, run = null, wind = null, nods = [], spotted = null, sprint = null;
    for (let i = 0; i < 60 * 45; i++) {
      const { ball: sent } = M, near = M.ps.find((q) => !q.gk && !q.act && q.stun <= 0 && Math.abs(q.x - 50) < 30);
      if (i % 180 == 60 && i % 720 != 420 && near) Object.assign(sent, { owner: null, x: near.x + near.fx * 3 + near.vx * 0.4, y: near.y + near.fy * 3 + near.vy * 0.4, z: 3.2, vx: -near.fx * 8, vy: -near.fy * 8, vz: 1, last: 1 - near.t, target: null, lock: null, shot: false });
      if (i % 720 == 640) { if (sent.owner) { sent.owner.wind = null; sent.owner.set = null; } Object.assign(sent, { owner: null, x: 40 + (i % 20), y: 63.9, z: 0, vx: 0, vy: 14, vz: 0, target: null, shot: false }); }
      if (i % 720 == 200 && sent.owner && !sent.owner.gk) { const p = sent.owner; p.set = null; p.wind = null; p.run = { x: p.x < 50 ? 92 : 8, y: 32, t: 0 }; sprint = p; }
      if (sprint && (sent.owner !== sprint || i % 720 > 330 || Math.hypot(sprint.run.x - sprint.x, sprint.run.y - sprint.y) < 3)) { sprint.run = null; sprint = null; }
      if (sprint) { sprint.run.t += STEP; M.ps.forEach((q) => { if (q.t != sprint.t && !q.gk && Math.hypot(q.x - sprint.x, q.y - sprint.y) < 14) { const a = Math.atan2(q.y - sprint.y, q.x - sprint.x); q.x = sprint.x + Math.cos(a) * 14; q.y = sprint.y + Math.sin(a) * 14; } }); }
      const home = M.ps.find((q) => q.gk && q.t == 0);
      if (i % 720 == 400) { if (sent.owner) { sent.owner.wind = null; sent.owner.set = null; } Object.assign(sent, { owner: null, x: home.x + 5, y: home.y, z: 0, vx: -12, vy: 0, vz: 0, last: 1, target: null, lock: null, shot: false }); }
      if (i % 180 == 60 || i % 720 == 640 || i % 720 == 400) { last = null; E.seat = null; }
      M.step(STEP);
      clock += STEP;
      const people = E.cast(M), { ball } = M;
      E.act(M, people, STEP, clock);
      const at = E.ball.position.clone(), size = 0.36 * E.ball.steady.scale.x, actor = (p) => E.actors.get(p);
      at.y += E.ball.steady.position.y;
      const feet = (p) => { const a = actor(p); a.group.updateMatrixWorld(true); return ['footL', 'footR'].map((name) => gapTo(at, spot(a.bones[name], 0, -0.07, -0.08), spot(a.bones[name], 0, -0.1, 0.26), 0.14, size)); };
      const restart = spotted && Math.hypot(ball.x - spotted[0], ball.y - spotted[1]) > 4.6;
      spotted = [ball.x, ball.y];
      if (last && !restart) {
        const moved = at.distanceTo(last.at), fair = Math.max(1.4 * Math.max(last.speed, Math.hypot(ball.vx, ball.vy, ball.vz * 1.65)), 44) * STEP * 1.1;
        const held = ball.owner && (ball.owner.gk || ball.owner.set == 'throw') && owner === ball.owner;
        if (moved > fair + 0.1 && M.pause <= 0 && !last.pause && !held) out.jumps.push([+(moved - fair).toFixed(2), owner === ball.owner ? 'same' : ball.owner ? (ball.owner.gk ? 'keeper' : 'receive') : 'release']);
      }
      out.low = Math.min(out.low, E.ball.position.y - 0.36 * E.ball.squash.scale.y);
      last = { at, speed: Math.hypot(ball.vx, ball.vy, ball.vz * 1.65), pause: M.pause > 0 };
      const p = ball.owner;
      if (p && !p.gk && !p.set && !p.wind && !actor(p).move && actor(p).speed > 2.5) {
        const lead = Math.hypot(at.x - actor(p).group.position.x, at.z - actor(p).group.position.z);
        if (actor(p).speed > 9 && p.room > 8.5) out.free.push(lead); else if (p.room < 4.5) out.tight.push(lead);
        const gap = Math.min(...feet(p)), beat = Math.floor(actor(p).cycle);
        out.frames++;
        if (gap < -0.16) out.sunk++;
        if (!run || run.p !== p) run = { p, beat, low: 9, whole: false };
        if (p.room > 4.5 && actor(p).speed > 6.8) run.open = true;
        if (beat >= run.beat + (run.open ? 2 : 1)) { if (run.whole) (run.open ? out.long : out.touch).push(+run.low.toFixed(2)); run = { p, beat, low: 9, whole: true }; }
        run.low = Math.min(run.low, gap);
      } else run = null;
      if (wind && !p && wind.p.act && wind.p.act.t >= wind.p.act.w - 0.04) {
        if (wind.set == 'throw') out.throws.push(+wind.hands.toFixed(2)); else out.kicks.push([+Math.min(wind.gap, ...feet(wind.p)).toFixed(2), wind.how]);
      }
      const hands = (q) => { const a = actor(q); a.group.updateMatrixWorld(true); return Math.max(...['foreL', 'foreR'].map((name) => Math.abs(at.distanceTo(spot(a.bones[name], 0, -0.9, 0.02)) - size - 0.13))); };
      wind = p && p.wind ? { p, how: p.wind.how, set: p.set, gap: Math.min(...feet(p)), hands: hands(p) } : null;
      if (p && p.gk && p.hold > 0.35 && !p.act) out.hold.push(+hands(p).toFixed(2));
      M.ps.forEach((q) => { if (q.act && q.act.k == 'head' && q.act !== q.seenHead) { q.seenHead = q.act; nods.push({ q, left: 10, near: 9 }); } });
      nods.forEach((nod) => { const a = actor(nod.q); a.group.updateMatrixWorld(true); nod.near = Math.min(nod.near, at.distanceTo(spot(a.bones.head, 0, 0.28, 0)) - size - 0.56); if (!--nod.left) out.heads.push(+nod.near.toFixed(2)); });
      nods = nods.filter(({ left }) => left > 0);
      owner = p;
    }
  }
  return out;
}, +(process.env.N || 40));
await browser.close();

let failed = 0;
const check = (name, good, note = '') => { if (!good) failed++; console.log(`${good ? 'pass' : 'FAIL'} ${name}${note ? ` (${note})` : ''}`); };
const share = (list, test) => (list.length ? list.filter(test).length / list.length : 0), pct = (v) => `${Math.round(v * 100)}%`;
const mid = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
const tally = (list) => Object.entries(list.reduce((all, row) => ({ ...all, [row[1]]: (all[row[1]] || 0) + 1 }), {})).map(([key, n]) => `${key} ${n}`).join(', ');
check('the ball never jumps from one place to another', seen.jumps.length < 4, `${seen.jumps.length}: ${tally(seen.jumps)}, worst ${Math.max(0, ...seen.jumps.map(([v]) => v))}`);
check('a foot touches the ball at least every second stride at full speed', seen.long.length > 40 && share(seen.long, (v) => Math.abs(v) < 0.2) > 0.85, `${pct(share(seen.long, (v) => Math.abs(v) < 0.2))} of ${seen.long.length}, middle gap ${mid(seen.long)}`);
check('a foot touches the ball on every stride of a close run', share(seen.touch, (v) => Math.abs(v) < 0.2) > 0.85, `${pct(share(seen.touch, (v) => Math.abs(v) < 0.2))} of ${seen.touch.length}, middle gap ${mid(seen.touch)}`);
const top = (list) => list.sort((a, b) => a - b)[Math.floor(list.length * 0.9)] || 0;
check('the ball is pushed ahead in open grass and kept close near a rival', seen.free.length > 50 && top(seen.free) > 2.7 && top(seen.free) > top(seen.tight) + 0.4, `${top(seen.free).toFixed(2)} against ${top(seen.tight).toFixed(2)}, ${seen.free.length} and ${seen.tight.length} frames`);
check('the feet do not go through the ball while running', seen.sunk / seen.frames < 0.04, `${pct(seen.sunk / seen.frames)} of ${seen.frames} frames`);
check('the foot meets the ball on every kick', share(seen.kicks, ([v]) => Math.abs(v) < 0.24) > 0.85, `${pct(share(seen.kicks, ([v]) => Math.abs(v) < 0.24))} of ${seen.kicks.length}, middle gap ${mid(seen.kicks.map(([v]) => v))}, off: ${seen.kicks.filter(([v]) => Math.abs(v) >= 0.24).slice(0, 8).map((row) => row.join(' ')).join(', ')}`);
check('the keeper holds the ball in both hands', seen.hold.length > 5 && share(seen.hold, (v) => v < 0.16) > 0.95, `middle gap ${mid(seen.hold)} over ${seen.hold.length} frames`);
check('the ball never goes under the grass', seen.low > -0.12, `lowest ${seen.low.toFixed(2)}`);
check('the head meets the ball on a header', seen.heads.length > 3 && share(seen.heads, (v) => Math.abs(v) < 0.3) > 0.85, `gaps ${seen.heads.slice(0, 14).join(' ')}`);
check('the throw-in leaves from both hands', seen.throws.length > 1 && share(seen.throws, (v) => v < 0.2) > 0.9, `gaps ${seen.throws.slice(0, 10).join(' ')}`);
check('no page errors', !errors.length, errors.slice(0, 2).join('; '));
process.exit(failed ? 1 : 0);
