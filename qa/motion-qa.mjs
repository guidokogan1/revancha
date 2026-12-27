import { mkdtempSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { build } from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..');
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(join(execSync('npm root -g').toString().trim(), 'playwright'))); }
const dir = mkdtempSync(join(tmpdir(), 'motion-'));
writeFileSync(join(dir, 'entry.js'), `import { Player } from '${root}/src/gfx/players.js'; import { strikeTime, GAIT, juggle } from '${root}/src/gfx/motion.js'; import * as T from 'three'; Object.assign(window, { Player, strikeTime, GAIT, juggle, T });`);
await build({ entryPoints: [join(dir, 'entry.js')], bundle: true, format: 'iife', outfile: join(dir, 'out.js'), nodePaths: [join(root, 'node_modules')], loader: { '.js': 'js' }, logLevel: 'error' });

const browser = await chromium.launch();
const tab = await browser.newPage();
const errors = [];
tab.on('pageerror', (error) => errors.push(error.message));
await tab.setContent('<body></body>');
await tab.addScriptTag({ path: join(dir, 'out.js') });

const seen = await tab.evaluate(() => {
  const STEP = 1 / 60, kit = { shirt: '#e8322b', stripe: '#f4efe2', shorts: '#fff', socks: '#fff', collar: '#fff' };
  const make = (seed = 5, keeper = false) => new Player({ skin: '#c98658', hair: '#222222', style: 'crop', seed, boots: '#111111', iris: '#553311' }, kit, 9, keeper);
  const at = (player, bone, x = 0, y = 0, z = 0) => player.bones[bone].localToWorld(new T.Vector3(x, y, z));
  const RANGE = { shinLx: [-0.06, 2.45], shinRx: [-0.06, 2.45], legLx: [-2.25, 1.25], legRx: [-2.25, 1.25], legLz: [-0.75, 1.2], legRz: [-1.2, 0.75], footLx: [-0.85, 1.25], footRx: [-0.85, 1.25], foreLx: [-2.6, 0.12], foreRx: [-2.6, 0.12], headx: [-1.05, 0.95], heady: [-1.35, 1.35], spinex: [-0.65, 1.3], spiney: [-0.95, 0.95] };
  const limits = (player, worst, label) => Object.entries(RANGE).forEach(([channel, [low, high]]) => {
    const value = player.bones[channel.slice(0, -1)].rotation[channel.slice(-1)], over = Math.max(low - value, value - high);
    if (/^leg.z$/.test(channel) && Math.abs(player.bones[channel.slice(0, -1)].rotation.x) > 0.9) return;
    if (!Number.isFinite(value)) worst.push([99, channel, label]);
    else if (over > 0.02) worst.push([+over.toFixed(2), channel, label]);
  });
  const soles = (player) => { player.group.updateMatrixWorld(true); return ['L', 'R'].map((side) => [at(player, `foot${side}`, 0, -0.18, -0.1), at(player, `foot${side}`, 0, -0.18, 0.34)]); };
  const out = { gait: [], bad: [], kicks: {}, jumps: [], sunk: [] };

  [1.6, 3, 4.6, 6.5, 9, 12, 15, 18].forEach((speed) => {
    const player = make(), state = { speed, alert: 1, velocity: { x: 0, y: speed } };
    for (let i = 0; i < 90; i++) { player.group.position.z += player.speed * STEP; player.pose(state, STEP, i * STEP); }
    let slip = 0, sink = 0, air = 0, knee = 0, lean = 0, swing = [9, -9], elbow = 0, hipsLow = 9, hipsHigh = -9, close = 9;
    const hold = [null, null], frames = 240;
    for (let i = 0; i < frames; i++) {
      player.group.position.z += player.speed * STEP;
      player.pose(state, STEP, 2 + i * STEP);
      const feet = soles(player);
      let down = 0;
      feet.forEach(([heel, toe], k) => {
        const beat = (player.cycle + k * 0.5) % 1, stands = beat < GAIT.duty(player.speed) * 0.96, low = heel.y < toe.y ? heel : toe, name = heel.y < toe.y ? 'heel' : 'toe';
        sink = Math.min(sink, heel.y, toe.y);
        if (beat < GAIT.duty(player.speed)) down++;
        if (stands) { if (hold[k] && hold[k].name == name) slip = Math.max(slip, Math.hypot(low.x - hold[k].x, low.z - hold[k].z) / STEP / player.speed); hold[k] = { name, x: low.x, z: low.z }; } else hold[k] = null;
      });
      if (!down) air++;
      const { bones } = player;
      close = Math.min(close, feet[0][1].x - feet[1][1].x);
      knee = Math.max(knee, bones.shinL.rotation.x);
      lean += bones.hips.rotation.x + bones.spine.rotation.x;
      swing = [Math.min(swing[0], bones.armL.rotation.x), Math.max(swing[1], bones.armL.rotation.x)];
      elbow = Math.max(elbow, -bones.foreL.rotation.x);
      hipsLow = Math.min(hipsLow, bones.hips.position.y); hipsHigh = Math.max(hipsHigh, bones.hips.position.y);
      limits(player, out.bad, `run ${speed}`);
    }
    out.gait.push({ speed, slip: +slip.toFixed(2), sink: +sink.toFixed(3), air: +(air / frames).toFixed(2), knee: +knee.toFixed(2), lean: +(lean / frames).toFixed(2), arms: +(swing[1] - swing[0]).toFixed(2), elbow: +elbow.toFixed(2), bob: +(hipsHigh - hipsLow).toFixed(2), rate: +(player.speed / GAIT.stride(player.speed) * 2).toFixed(1), apart: +close.toFixed(2) });
  });

  [['tap', 0, 0.12], ['pass', 0.2, 0.16], ['drive', 0.5, 0.19], ['cross', 0.4, 0.21], ['lob', 0.3, 0.18], ['soft', 0.3, 0.19], ['hard', 1, 0.19]].forEach(([name, power, w]) => {
    const player = make(6), act = { k: 'kick', w, how: name == 'soft' || name == 'hard' ? 'shot' : name, power, t: 0 };
    for (let i = 0; i < 30; i++) player.pose({ speed: 0, alert: 1 }, STEP, i * STEP);
    let back = 0, wind = 0, high = 0, turn = 0, arm = 0, contact = null, plant = null, drift = 0, time = 0, fast = 0, last = null, lean = 0;
    for (let i = 0; i < 90; i++) {
      player.pose({ speed: 0, alert: 1, act: i < 40 ? act : null }, STEP, 1 + i * STEP);
      const feet = soles(player), move = player.move, side = move ? (move.left ? 0 : 1) : last ? last.side : 1, toe = feet[side][1], stand = feet[1 - side][1], { bones } = player;
      limits(player, out.bad, name);
      feet.forEach(([heel, tip]) => { if (Math.min(heel.y, tip.y) < -0.09) out.sunk.push([name, +(i * STEP).toFixed(2), +Math.min(heel.y, tip.y).toFixed(2)]); });
      if (last) fast = Math.max(fast, toe.distanceTo(last.toe) / STEP);
      last = { toe, side };
      if (!move) continue;
      time = i * STEP;
      if (move.t < w) { back = Math.min(back, feet[side][0].z); wind = Math.max(wind, bones[side ? 'legR' : 'legL'].rotation.x + bones[side ? 'shinR' : 'shinL'].rotation.x); }
      else { high = Math.max(high, toe.y); if (!contact) { contact = { y: +toe.y.toFixed(2), z: +toe.z.toFixed(2) }; plant = stand.clone(); lean = Math.abs(bones.spine.rotation.z + bones.hips.rotation.z); } }
      if (plant && move.t < w + 0.05) drift = Math.max(drift, Math.hypot(stand.x - plant.x, stand.z - plant.z));
      turn = Math.max(turn, Math.abs(bones.hips.rotation.y) + Math.abs(bones.spine.rotation.y));
      arm = Math.max(arm, Math.abs(bones.armL.rotation.z), Math.abs(bones.armR.rotation.z));
    }
    out.kicks[name] = { wind: +wind.toFixed(2), back: +back.toFixed(2), high: +high.toFixed(2), turn: +turn.toFixed(2), arm: +arm.toFixed(2), contact, drift: +drift.toFixed(2), time: +time.toFixed(2), fast: +fast.toFixed(1), lean: +lean.toFixed(2) };
  });

  const player = make(5), touches = [], knees = [];
  let dip = null, step = 0;
  for (let i = 0; i < 1500; i++) {
    const play = juggle(i * STEP), ball = new T.Vector3(...play.at);
    player.pose({ speed: 0, stance: 'juggle', play, gaze: 0 }, STEP, i * STEP);
    player.group.updateMatrixWorld(true);
    limits(player, out.bad, 'juggle');
    const far = (bone, [x, y, z], thick) => at(player, bone, x, y, z).distanceTo(ball) - 0.3 - thick, shoe = Math.min(...['footL', 'footR'].map((name) => Math.min(far(name, [0, -0.04, 0.22], 0.1), far(name, [0, -0.02, 0.08], 0.12))));
    knees.push(Math.min(far('shinL', [0, 0, 0], 0.15), far('shinR', [0, 0, 0], 0.15)));
    if (dip && play.beat < step) { touches.push(Math.min(dip, shoe)); dip = null; }
    dip = shoe;
    step = play.beat;
  }
  out.juggle = { touches: touches.slice(1).map((v) => +v.toFixed(2)), knee: +Math.min(...knees.slice(60)).toFixed(2) };

  const random = ((n) => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 2 ** 32; })(7);
  const WAIT = { tap: 0.12, poke: 0.12, pass: 0.16, drive: 0.19, cross: 0.21, lob: 0.18, shot: 0.19 }, HOW = ['tap', 'pass', 'drive', 'cross', 'lob', 'shot', 'poke'];
  for (let who = 0; who < 14; who++) {
    const player = make(who * 31 + 3, who > 10);
    let state = { speed: 0, alert: 1 }, aim = 0, speed = 0, want = 0, left = 0, label = '', before = null, was = 0;
    for (let i = 0; i < 1800; i++) {
      if (left-- <= 0) {
        left = 15 + random() * 70;
        want = random() < 0.25 ? 0 : random() * 19;
        aim += (random() - 0.5) * 2.6;
        const pick = random();
        state = { speed: 0, alert: random() < 0.8 ? 1 : 0, ballZ: random() * 2, gaze: (random() - 0.5) * 2 };
        label = 'move';
        if (pick < 0.4) { const how = HOW[Math.floor(random() * 7)]; state.act = { k: 'kick', w: WAIT[how] + random() * 0.04, how, power: random() }; label = how; }
        else if (pick < 0.5) { state.act = { k: who > 10 ? 'dive' : 'slide', dx: random() < 0.5 ? 1 : -1, dy: 0 }; label = state.act.k; }
        else if (pick < 0.57) { state.act = { k: 'head' }; label = 'head'; }
        else if (pick < 0.62) { state.stun = 0.9; label = 'fall'; }
        else if (pick < 0.68) { state.mood = 'sad'; want = 0; label = 'sad'; }
        else if (pick < 0.74) { player.receive(); label = 'trap'; }
      }
      if (state.stun > 0) { state.stun -= STEP; want = 0; }
      speed += Math.max(-0.7, Math.min(0.5, want - speed));
      state.speed = speed;
      state.velocity = { x: Math.sin(aim) * speed, y: Math.cos(aim) * speed };
      if (speed > 0.5) player.turn(state.velocity.x, state.velocity.y, STEP);
      player.pose(state, STEP, i * STEP);
      limits(player, out.bad, label);
      const pose = ['hips', 'spine', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR'].map((bone) => player.bones[bone].quaternion.clone());
      if (before) pose.forEach((spin, k) => { const jump = spin.angleTo(before[k]); if (jump > (WAIT[label] ? 1.05 : 0.72)) out.jumps.push([+jump.toFixed(2), k, label, was, +(speed).toFixed(1)]); });
      before = pose;
      was = label;
      soles(player).forEach(([heel, toe]) => { const low = Math.min(heel.y, toe.y); if (low < -0.16) out.sunk.push([label, +(i * STEP).toFixed(1), +low.toFixed(2)]); });
    }
  }
  out.saves = [];
  const names = ['hips', 'spine', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR'];
  [-5, -3.4, -2, -0.8, 0, 1.2, 2.6, 4.2].forEach((across) => [0.6, 1.5, 2.8, 4.3].forEach((height) => [0.24, 0.44].forEach((at) => [[true, true], [true, false], [false, false]].forEach(([ok, held]) => {
    const player = make(11, true), far = Math.abs(across), end = far <= 1.9 ? across : across - Math.sign(across) * Math.min(far, 3.3), hit = [-1.1, height, across], ball = new T.Vector3(...hit);
    player.face = -Math.PI / 2;
    for (let i = 0; i < 40; i++) { player.turn(-1, 0, STEP); player.pose({ speed: 0, alert: 1, brace: 1 }, STEP, i * STEP); }
    const act = { k: 'dive', t: 0, at, ok, hit, y1: end, face: -Math.PI / 2, dx: 0, dy: Math.sign(across) };
    let gap = 9, jump = 0, low = 9, before = null;
    for (let i = 1; i < 150; i++) {
      act.t += STEP;
      const u = Math.min(act.t / at, 1);
      player.group.position.z = end * u * u * (3 - 2 * u);
      player.pose({ speed: 0, alert: 1, act: act.t < at + 1.2 ? act : null, carry: held && act.t >= at, brace: 0 }, STEP, 1 + i * STEP);
      player.group.updateMatrixWorld(true);
      if (act.t > at - STEP * 1.5 && act.t < at + STEP * 1.5) gap = Math.min(gap, ...['foreL', 'foreR'].map((name) => player.bones[name].localToWorld(new T.Vector3(0, -0.9, 0.02)).distanceTo(ball) - 0.55));
      const pose = names.map((name) => player.bones[name].quaternion.clone());
      if (before) jump = Math.max(jump, ...pose.map((spin, k) => spin.angleTo(before[k])));
      before = pose;
      low = Math.min(low, ...['head', 'hips', 'foreL', 'foreR'].map((name) => player.bones[name].getWorldPosition(new T.Vector3()).y));
      limits(player, out.bad, 'save');
    }
    out.saves.push({ across, height, at, ok, held, gap: +gap.toFixed(2), jump: +jump.toFixed(2), low: +low.toFixed(2) });
  }))));
  return out;
});
await browser.close();

let failed = 0;
const check = (name, good, note = '') => { if (!good) failed++; console.log(`${good ? 'pass' : 'FAIL'} ${name}${note ? ` (${note})` : ''}`); };
const tally = (list, key) => Object.entries(list.reduce((sum, row) => { const id = key(row); sum[id] = sum[id] || [0, 0]; sum[id][0]++; sum[id][1] = Math.max(sum[id][1], Math.abs(row[0]) || Math.abs(row[2]) || 0); return sum; }, {})).sort((a, b) => b[1][0] - a[1][0]).slice(0, 10).map(([id, [count, worst]]) => `${id} ×${count} up to ${worst}`).join('; ');
const { gait, kicks } = seen, rising = (list) => list.every((value, i) => !i || value >= list[i - 1] - 0.021), pace = (speed) => gait.find((row) => row.speed == speed);
if (process.env.TABLE) { console.table(gait); console.table(Object.fromEntries(Object.entries(kicks).map(([name, row]) => [name, { ...row, contact: `${row.contact.y} at ${row.contact.z}` }]))); }

check('the standing foot holds the grass at every speed', gait.every((row) => row.slip < 0.3), gait.map((row) => row.slip).join(' '));
check('no shoe goes under the ground while running', gait.every((row) => row.sink > -0.07), gait.map((row) => row.sink).join(' '));
check('walking always keeps a foot down and running leaves the ground', pace(1.6).air == 0 && pace(6.5).air > 0.05 && pace(15).air > 0.25, gait.map((row) => row.air).join(' '));
check('the knee folds more the faster he goes', rising(gait.map((row) => row.knee)) && pace(15).knee > pace(4.6).knee + 0.5, gait.map((row) => row.knee).join(' '));
check('he leans in more the faster he goes', rising(gait.map((row) => row.lean)) && pace(15).lean > pace(4.6).lean + 0.15, gait.map((row) => row.lean).join(' '));
check('the arms pump more the faster he goes', pace(15).arms > pace(6.5).arms * 1.6, gait.map((row) => row.arms).join(' '));
check('steps per second stay human', gait.every((row) => row.rate > 1 && row.rate < 5.2), gait.map((row) => row.rate).join(' '));
check('the feet never cross while running straight', gait.every((row) => row.apart > 0.04), gait.map((row) => row.apart).join(' '));
check('every joint stays inside what a body can do', !seen.bad.length, tally(seen.bad, (row) => `${row[1]} in ${row[2]}`));
check('no limb jumps from one frame to the next', seen.jumps.length < 6, tally(seen.jumps, (row) => `${row[2]} joint ${row[1]}`));
check('nobody sinks into the grass in any action', !seen.sunk.length, tally(seen.sunk, (row) => row[0]));
check('the follow-through climbs from tap to pass to soft to hard', kicks.tap.high < kicks.pass.high && kicks.pass.high < kicks.soft.high && kicks.soft.high < kicks.hard.high - 0.25, ['tap', 'pass', 'soft', 'drive', 'hard'].map((name) => `${name} ${kicks[name].high}`).join(', '));
check('the backswing grows from tap to pass to soft to hard', kicks.tap.wind < kicks.pass.wind && kicks.pass.wind < kicks.soft.wind && kicks.soft.wind < kicks.hard.wind - 0.2, ['tap', 'pass', 'soft', 'hard'].map((name) => `${name} ${kicks[name].wind}`).join(', '));
check('the foot travels faster the harder he hits', kicks.tap.fast < kicks.pass.fast && kicks.pass.fast < kicks.hard.fast * 0.75, ['tap', 'pass', 'soft', 'hard'].map((name) => `${name} ${kicks[name].fast}`).join(', '));
check('a cross opens the hips more than a pass', kicks.cross.turn > kicks.pass.turn + 0.3, `turn ${kicks.cross.turn} against ${kicks.pass.turn}, tilt ${kicks.cross.lean} against ${kicks.pass.lean}`);
check('every strike meets the ball in front and low', Object.values(kicks).every(({ contact }) => contact.z > 0.35 && contact.y < 0.75), Object.entries(kicks).map(([name, { contact }]) => `${name} ${contact.y} at ${contact.z}`).join(', '));
check('the supporting foot stays put through the strike', Object.values(kicks).every((row) => row.drift < 0.1), Object.entries(kicks).map(([name, row]) => `${name} ${row.drift}`).join(', '));
check('every juggle touch is with the boot', seen.juggle.touches.length > 20 && seen.juggle.touches.every((v) => Math.abs(v) < 0.14), `${seen.juggle.touches.length} touches, gaps ${Math.min(...seen.juggle.touches)} to ${Math.max(...seen.juggle.touches)}`);
check('the juggled ball never reaches the knee', seen.juggle.knee > 0.05, `closest ${seen.juggle.knee}`);
const worst = (key, sign) => [...seen.saves].sort((a, b) => (b[key] - a[key]) * sign).slice(0, 3).map((row) => `${row[key]} at ${row.across},${row.height} in ${row.at}s${row.held ? ' held' : row.ok ? '' : ' beaten'}`).join('; ');
check('the gloves are on the ball when he saves it', seen.saves.every((row) => row.gap < (row.held || row.ok ? 0.6 : 1)), worst('gap', 1));
check('no limb jumps during a save', seen.saves.every((row) => row.jump < 1.2), worst('jump', 1));
check('nothing goes into the grass during a save', seen.saves.every((row) => row.low > -0.12), worst('low', -1));
check('no page errors', !errors.length, errors.join('; '));
process.exit(failed ? 1 : 0);
