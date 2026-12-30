import * as T from 'three';
import { Mundo, GOAL, ripple, swell } from './mundo.js';
import { Muneco } from './muneco.js';
import { KITS, CAST } from './gente.js';
import { sound } from './sonido.js';
import { ICONS } from './iconos.js';
import { clamp, lerp, calm } from '../src/gfx/core.js';

const $ = (id) => document.querySelector(id), ui = $('#ui'), tags = $('#tags'), mute = $('#sonido'), curtain = $('#telon'), canvas = $('#lienzo');
const ease = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, icon = (name) => `<svg class="ic" viewBox="0 0 256 256" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
const buzz = (ms) => { if (sound.on && navigator.vibrate) navigator.vibrate(ms); }, R = 0.52, UP = new T.Vector3(0, 1, 0);
export const SHOTS = {
  mano: { far: 29, size: 0.9, reach: 5.0, sway: 3.3, time: 0.6 },
  pase: { far: 34, size: 0.86, reach: 5.6, sway: 3.7, time: 0.66 },
  lejos: { far: 52, size: 0.62, reach: 6.0, sway: 3.0, time: 0.86 },
};
const RUN = (z) => (wide ? { far: Math.max(z, 52) } : { far: Math.max(z, 52), back: 19, high: 13, low: 0.72 }), tally = { goals: 0, shots: 0 };
let W = 0, H = 0, wide = false, now = 0, held = false, world, phase = null, clock = 0, tempo = 1, wantTempo = 1, shake = 0;
const team = {}, ball = { x: 0, y: R, z: 70, vx: 0, vy: 0, vz: 0, free: false, turn: new T.Quaternion(), last: null, squash: 0 };
const eye = { at: new T.Vector3(0, 7, 96), look: new T.Vector3(0, 3, 70), fov: 45, want: null, speed: 5 };

function actor(name) {
  const { look, kit, number, keeper } = CAST[name], body = new Muneco(look, KITS[kit], number, keeper), one = (team[name] = { name, keeper: !!keeper, body, x: 0, z: 0, vx: 0, vz: 0, face: null, state: {}, act: null, shade: world.shade(4.2) });
  world.scene.add(body.group);
  body.onStep = (side, power) => { if (power > 0.55 && name == phase.lead) sound.step(); };
  return one;
}
const place = (one, x, z, turn = Math.PI) => { Object.assign(one, { x, z, vx: 0, vz: 0, act: null, state: {}, face: null, settled: false, spent: false }); one.body.stand(); one.body.face = one.body.group.rotation.y = turn; one.body.group.position.set(x, 0, z); };
const go = (one, x, z, speed) => { const dx = x - one.x, dz = z - one.z, d = Math.hypot(dx, dz); if (d < 0.2) { one.vx *= 0.7; one.vz *= 0.7; return true; } const k = Math.min(speed, d * 5) / d; one.vx = dx * k; one.vz = dz * k; return d < 0.6; };

function move(one, dt) {
  const { body } = one, speed = Math.hypot(one.vx, one.vz);
  one.x += one.vx * dt; one.z += one.vz * dt;
  if (one.face != null) body.turn(Math.sin(one.face), Math.cos(one.face), dt); else if (speed > 0.6) body.turn(one.vx, one.vz, dt);
  body.group.position.set(one.x, 0, one.z);
  body.pose({ speed, velocity: { x: one.vx, y: one.vz }, act: one.act, ballAt: { x: ball.x, y: ball.y, z: ball.z, r: R }, gaze: 0, ...one.state }, dt, now);
  const m = body.move, p = body.group.position;
  if (one.act && m && !one.settled && ((m.k == 'kick' && m.after > 0.3) || (m.k == 'dive' && m.after > 0.85))) { one.settled = true; one.x = p.x; one.z = p.z; }
  if (one.act && one.settled && !m) one.act = null;
  if (m && m.k == 'dive' && m.after > 0.34 && !one.landed) { one.landed = true; world.dust(p.x, p.z, 9, 0.9); ripple(p.x, p.z, 0.5); body.bump(1.4); sound.thud(); }
  if (!m) one.landed = false;
  const ground = swell(p.x, p.z), hips = new T.Vector3(); p.y = ground;
  body.bones.hips.getWorldPosition(hips); const flat = Math.abs(hips.y - 2.4) > 0.9 ? 1.3 : 1, k = clamp(1.25 - (hips.y - 2.4) * 0.09, 0.5, 1.3) * flat;
  one.shade.position.set(hips.x, ground + 0.06, hips.z); one.shade.scale.setScalar(k); one.shade.visible = body.body.visible;
}

function roll(dt) {
  const b = ball;
  if (b.free) {
    b.vy -= 38 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.y < R) { b.y = R; if (b.vy < -4) { sound.tone(150, 70, Math.min(0.2, -b.vy * 0.012), 0.08); b.squash = Math.min(0.4, -b.vy * 0.02); } b.vy = b.vy < -2.5 ? -b.vy * 0.55 : 0; b.vx *= 0.86; b.vz *= 0.86; }
    if (b.netted) { const { half, deep, high } = GOAL; if (b.z < -deep + R + 0.2) { b.z = -deep + R + 0.2; b.vz = Math.abs(b.vz) * 0.12; } if (b.z > -0.7) { b.z = -0.7; b.vz *= -0.2; } if (Math.abs(b.x) > half - R) { b.x = Math.sign(b.x) * (half - R); b.vx *= -0.3; } if (b.y > high - R) { b.y = high - R; b.vy = -1; } }
    if (b.y <= R + 0.01) { const drag = Math.exp(-dt * 0.7); b.vx *= drag; b.vz *= drag; }
  }
  const spot = new T.Vector3(b.x, b.y, b.z);
  if (b.last && dt > 0) { const step = spot.clone().sub(b.last), far = Math.hypot(step.x, step.z); if (far > 0.0005 && far < 4) b.turn.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(step.z, 0, -step.x).normalize(), Math.min(far / R, 0.7))); }
  b.last = spot; b.squash *= Math.exp(-dt * 14);
  const ground = swell(b.x, b.z) * clamp(1 - b.y * 0.12, 0, 1), s = b.squash;
  b.mesh.position.set(b.x, b.y + ground - s * R * 0.5, b.z); b.mesh.children[0].quaternion.copy(b.turn); b.mesh.scale.set(1 + s * 0.4, 1 - s, 1 + s * 0.4);
  b.shade.position.set(b.x, swell(b.x, b.z) + 0.07, b.z); b.shade.scale.setScalar(clamp(1.05 - b.y * 0.05, 0.4, 1)); b.shade.material.opacity = clamp(1.1 - b.y * 0.06, 0.35, 1);
}

const lensFor = (shot, far, back) => { const goal = Math.min(W * shot.size, H * (wide ? 0.62 : 9) * shot.size); return (goal * (far + back)) / (GOAL.half * 2 + 1.5); };
function rig(x, z, shot, { back = wide ? 19 : 14.5, high = wide ? 10.5 : 9.4, low = wide ? 0.82 : 0.8, far = z, side = 0 } = {}) {
  const f = lensFor(shot, far, back), fall = Math.atan2(high - R, back), pitch = fall - Math.atan(((low - 0.5) * H) / f);
  return { at: new T.Vector3(x + side, high, z + back), look: new T.Vector3(x + side * (1 - 20 / back), high - Math.tan(pitch) * 20, z + back - 20), fov: (Math.atan(H / 2 / f) * 360) / Math.PI };
}
const see = (want, speed = 5) => { eye.want = want; eye.speed = speed; }, cut = () => { eye.at.copy(eye.want.at); eye.look.copy(eye.want.look); eye.fov = eye.want.fov; };
function film(dt) {
  const { want, speed } = eye, k = 1 - Math.exp(-dt * speed), { camera } = world;
  if (want && !want.orbit) { eye.at.lerp(want.at, k); eye.look.lerp(want.look, k); eye.fov += (want.fov - eye.fov) * k; }
  if (want && want.orbit) { const { x, z, angle, far, high, aim, fov } = want.orbit, dx = eye.at.x - x, dz = eye.at.z - z, turn = Math.atan2(dx, dz), wide = Math.hypot(dx, dz), a = turn + (angle - turn) * k, l = wide + (far - wide) * k; eye.at.set(x + Math.sin(a) * l, eye.at.y + (high - eye.at.y) * k, z + Math.cos(a) * l); eye.look.lerp(new T.Vector3(x, aim, z), 1 - (1 - k) ** 3.2); eye.fov += (fov - eye.fov) * k; }
  shake *= Math.exp(-dt * 7); const jolt = calm ? 0 : shake;
  const crowd = Math.max(...Object.values(team).map(({ body }) => { const p = body.group.position; return 1 - ease(3.4, 7.5, Math.hypot(p.x - eye.at.x, p.z - eye.at.z)); })); camera.position.copy(eye.at); camera.position.y += Math.max(0, 11 - eye.at.y) * crowd; camera.position.x += Math.sin(now * 71) * jolt; camera.position.y += Math.sin(now * 83) * jolt;
  camera.fov = eye.fov; camera.up.copy(UP); camera.lookAt(eye.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}
const project = (x, y, z) => { const q = new T.Vector3(x, y, z).project(world.camera); return [((q.x + 1) / 2) * W, ((1 - q.y) / 2) * H, q.z]; };
const mouthAt = (px, py) => { const { camera } = world, ray = new T.Vector3((px / W) * 2 - 1, 1 - (py / H) * 2, 0.5).unproject(camera).sub(camera.position), k = -camera.position.z / ray.z; return k > 0 ? [camera.position.x + ray.x * k, camera.position.y + ray.y * k] : [0, 99]; };

const score = () => `<div class="score" role="img" aria-label="Bola Fútbol ${phase.after ? 2 : 1}, Halcones 1, minuto 89"><i>R</i>${phase.after ? 2 : 1}<span>89'</span>1<i class="b">H</i></div>`;
const say = (text, kind = '') => `<div class="say ${kind}" role="status"><b>${text}</b></div>`, show = (html) => { ui.innerHTML = html; };
let named = [];
const name = (...list) => { named = list.map(([one, kind]) => ({ one: team[one], kind })); tags.innerHTML = named.map(({ one, kind }) => `<div class="tag ${kind}"><b>${CAST[one.name].name}</b></div>`).join(''); };
const label = () => named.forEach(({ one }, i) => { const p = one.body.crown(), [x, y, z] = project(p.x, p.y + 2.7, p.z), node = tags.children[i]; node.style.transform = `translate(${clamp(x, 34, W - 34)}px,${Math.max(y, 150)}px)`; node.style.visibility = z < 1 ? '' : 'hidden'; });

const start = (next, data = {}) => { const lead = phase && phase.lead; phase = { lead, ...PHASES[next], name: next, ...data }; clock = 0; if (phase.enter) phase.enter(); };
const wipe = (done) => { if (calm) { done(); return; } const far = Math.hypot(W, H) / 2 + 20, hole = [{ width: `${far * 2}px`, height: `${far * 2}px`, margin: `${-far}px`, boxShadow: `0 0 0 ${far}px #2b2550`, opacity: 1 }, { width: '0px', height: '0px', margin: '0px', boxShadow: `0 0 0 ${far * 1.1}px #2b2550`, opacity: 1 }]; curtain.animate(hole, { duration: 260, easing: 'ease-in', fill: 'forwards' }).onfinish = () => { done(); curtain.animate([...hole].reverse(), { duration: 330, easing: 'ease-out', delay: 60, fill: 'backwards' }).onfinish = () => curtain.getAnimations().forEach((a) => a.cancel()); }; };

const dribble = (one, close = 1.5) => { const { body } = one, a = body.face, far = close + 0.45 * (0.5 - 0.5 * Math.cos(body.cycle * Math.PI * 4)) * clamp(Math.hypot(one.vx, one.vz) / 9, 0, 1); ball.free = false; ball.x = lerp(ball.x, one.x + Math.sin(a) * far - Math.cos(a) * 0.75, 0.5); ball.z = lerp(ball.z, one.z + Math.cos(a) * far + Math.sin(a) * 0.75, 0.5); ball.y = lerp(ball.y, R, 0.4); };
const keep = () => { const { muro } = team, x = Math.sin(now * 1.3) * 1.6; go(muro, x, 1.2, 4); muro.face = 0; muro.state = { brace: 0.4 }; };
const flight = ({ from, to, bend, arc }, s) => [lerp(from[0], to[0], s) + bend * Math.sin(Math.PI * s) * (1 - s * 0.35), lerp(from[1], to[1], s) + arc * 4 * s * (1 - s), lerp(from[2], 0, s)];

function reset() {
  const { arce, sosa, cabrera, muro } = team;
  place(arce, 0, 80, 0); place(sosa, 8, 66); place(cabrera, -3, 42, 0); place(muro, 0, 1.2, 0);
  Object.assign(ball, { x: 1.4, y: R, z: 82.2, vx: 0, vy: 0, vz: 0, free: false, netted: false, last: null }); world.calmNet(); world.happy = false; world.trace(null); world.target.visible = false; wantTempo = tempo = 1; name();
}

const PHASES = {
  inicio: {
    lead: 'arce',
    enter() { reset(); show(`<div class="logo">Bola Fútbol</div><button class="main" data-do="jugar">${icon('play')}Jugar</button>`); see(this.view()); cut(); },
    view() { const f = Math.min(H * 0.98, W * (wide ? 1 : 2.15)); return { at: new T.Vector3(wide ? -1.5 : 0, 4.6, 95), look: new T.Vector3(wide ? -1.5 : 0, wide ? 4.6 : 5.1, 80), fov: (Math.atan(H / 2 / f) * 360) / Math.PI }; },
    step() { keep(); const { arce, sosa, cabrera } = team; arce.face = 0; arce.state = { face: clock % 5 > 3.4 ? 'joy' : 'smile', gaze: Math.sin(clock * 0.8) * 0.3 }; sosa.face = Math.PI * 0.1; cabrera.face = 0; see(this.view()); },
    press(what) { if (what == 'jugar') { sound.wake(); sound.pop(); sound.crowd(0.07, 3); start('carrera'); } },
    key(code) { if (code == 'Enter' || code == 'Space') this.press('jugar'); },
  },

  carrera: {
    lead: 'arce',
    enter() { show(score() + say('Última jugada')); Object.assign(team.cabrera.state, {}); team.arce.face = null; team.sosa.face = null; name(); },
    step() {
      const { arce, sosa, cabrera } = team, open = arce.z < 56; keep();
      arce.state = { face: open ? 'grit' : null }; sosa.state = {};
      arce.vx = -arce.x * 0.8; arce.vz = lerp(arce.vz, -14, 0.09); sosa.vz = lerp(sosa.vz, -13, 0.09); sosa.vx = ((wide ? 6.2 : 4.9) - sosa.x) * 0.9; if (sosa.z < 38) sosa.vz = 0;
      cabrera.face = Math.atan2(arce.x - cabrera.x, arce.z - cabrera.z); if (clock > 0.5) go(cabrera, arce.x - 3.4, arce.z - 12, 7);
      dribble(arce); see(rig(arce.x * 0.4 + 0.8, arce.z - 1, SHOTS.lejos, RUN(arce.z)), clock < 0.9 ? 3.4 : 9);
      if (open && !this.asked) {
        this.asked = true; wantTempo = 0.07; sound.pop();
        const option = (id, name, title, hue) => `<button data-do="${id}"><i style="--c:var(--${hue})">${icon(name)}</i><em>${title}</em></button>`;
        show(`${score()}<div class="pick">${option('mano', 'run', 'Gambeta', 'blue')}${option('pase', 'pass', 'Pase', 'green')}${option('lejos', 'shot', 'Tiro', 'red')}</div>`); name(['sosa', 'us'], ['cabrera', 'foe']);
      }
    },
    press(what) { if (!this.asked || !SHOTS[what]) return; sound.pop(); buzz(10); wantTempo = 1; name(); start({ mano: 'gambeta', pase: 'pasa', lejos: 'planta' }[what], { way: what, who: 'arce' }); },
    key(code) { const pick = { Digit1: 'mano', Digit2: 'pase', Digit3: 'lejos' }[code]; if (pick) this.press(pick); },
  },

  gambeta: {
    enter() { this.side = Math.random() < 0.5 ? -1 : 1; this.when = 0.75 + Math.random() * 0.45; this.real = 0; show(score() + say('Esperá que se tire')); },
    step(dt, real) {
      const { arce, cabrera } = team, { side } = this; keep(); go(team.sosa, 8.5, 34, 11);
      this.real += real;
      if (this.gone != null) {
        const past = clock - this.gone; arce.state = { face: 'joy' }; arce.vx = past < 0.3 ? -side * 15 : (0 - arce.x) * 2.2; arce.vz = past < 0.3 ? -8 : -14; dribble(arce, 1.35);
        if (past > 0.3 && !this.cheered) { this.cheered = true; show(score() + say('¡Lo dejó pagando!', 'gold')); sound.crowd(0.12, 1.2); }
        see(rig(arce.x * 0.9, arce.z - 1, SHOTS.mano, { far: Math.max(29, arce.z) }), 9);
        if (arce.z < 33) start('planta', { way: 'mano', who: 'arce' });
      } else if (this.slid) {
        const past = clock - this.slid; cabrera.vx = side * 15 * Math.exp(-past * 3.2); cabrera.vz = 9 * Math.exp(-past * 3.2); arce.state = { face: 'awe' }; arce.vz = -4; arce.vx *= 0.9; dribble(arce, 1.4);
        if (this.real - this.asked > 1.5) this.lose(); see(rig(arce.x * 0.5, arce.z - 2, SHOTS.lejos, { ...RUN(48), side: this.side * 4.5 }), 6);
      } else {
        const feint = Math.sin(clock * 9) * 1.4; arce.state = { face: 'calm' }; arce.vz = lerp(arce.vz, -6, 0.2); arce.vx = Math.cos(clock * 7) * 2.4; dribble(arce, 1.3);
        cabrera.face = Math.atan2(arce.x - cabrera.x, arce.z - cabrera.z); go(cabrera, arce.x + feint, arce.z - 6.6, 11); cabrera.state = { face: 'grit' };
        see(rig(arce.x * 0.5, arce.z - 2, SHOTS.lejos, { ...RUN(48), side: this.side * 4.5 }), 6);
        if (clock > this.when) { this.slid = clock; this.asked = this.real; cabrera.act = { k: 'slide' }; cabrera.face = Math.atan2(side * 0.9, 0.75); wantTempo = 0.14; tempo = 0.3; world.dust(cabrera.x, cabrera.z, 7, 0.8); sound.cut(); buzz(20); show(score() + say(side > 0 ? '¡Deslizá a la izquierda!' : '¡Deslizá a la derecha!', 'gold')); this.arrow(); }
      }
      if (this.slid) { const a = cabrera.body.group.position; if (Math.random() < dt * 24 && Math.hypot(cabrera.vx, cabrera.vz) > 3) world.puff(a.x, 0.3, a.z, 0.6, { hex: '#dff0b4' }); }
    },
    arrow() { const node = document.createElement('div'); node.className = 'hand'; node.innerHTML = icon('tap'); ui.append(node); this.hand = node; },
    late(t) { if (!this.hand || !this.hand.isConnected) return; const k = calm ? 0.5 : (t * 1.5) % 1, [x, y] = project(team.arce.x, 1, team.arce.z); this.hand.style.transform = `translate(${x - this.side * lerp(0, W * (wide ? 0.12 : 0.27), ease(0, 0.8, k))}px,${Math.min(y + 40, H - 60)}px)`; this.hand.style.opacity = calm ? 1 : 1 - ease(0.75, 1, k); },
    dodge(dir) { if (!this.slid || this.gone != null || this.lost) return; if (dir != -this.side) { this.lose(); return; } this.gone = clock; wantTempo = 1; tempo = 0.8; show(score()); sound.cut(); buzz(25); team.arce.body.bump(1.6); world.dust(team.arce.x, team.arce.z, 6, 0.7); },
    lose() { if (this.lost) return; this.lost = true; wantTempo = 1; const { arce } = team; sound.hit(); buzz([30, 30, 60]); shake = 0.6; ball.free = true; ball.vx = this.side * 9; ball.vz = 16; ball.vy = 8; arce.fallen = 1; world.dust(arce.x, arce.z, 12, 1); start('final', { kind: 'robo', who: 'arce', way: 'mano' }); },
    down(x) { this.from = x; },
    move(x) { if (this.from == null || Math.abs(x - this.from) < 34) return; const dir = Math.sign(x - this.from); if (!this.slid) { this.from = x; return; } this.from = null; this.dodge(dir); },
    up() { this.from = null; },
    key(code) { if (code == 'ArrowLeft') this.dodge(-1); if (code == 'ArrowRight') this.dodge(1); },
  },

  pasa: {
    enter() { const { arce, sosa } = team; show(score() + say('¡Va para Sosa!')); arce.act = { k: 'kick', w: 0.16, how: 'pass', power: 0.7 }; this.from = null; sosa.state = {}; },
    step() {
      const { arce, sosa, cabrera } = team; keep(); arce.vx *= 0.94; arce.vz *= 0.95; go(cabrera, arce.x, arce.z - 2.4, 9); cabrera.face = 0; cabrera.state = { face: 'awe' }; go(sosa, 5.5, 36.4, 15);
      if (clock < 0.16) { dribble(arce); this.from = [ball.x, ball.z]; } else {
        if (!this.hit) { this.hit = true; sound.hit(); world.dust(ball.x, ball.z, 4, 0.5); }
        const s = clamp((clock - 0.16) / 0.78, 0, 1), to = [sosa.x, sosa.z - 1.4]; ball.x = lerp(this.from[0], to[0], s); ball.z = lerp(this.from[1], to[1], s); ball.y = R + Math.sin(s * Math.PI) * 4.4;
        if (s >= 1) { sound.step(); sosa.body.receive(); this.lead = 'sosa'; start('planta', { way: 'pase', who: 'sosa', lead: 'sosa' }); return; }
      }
      const k = ease(0.1, 0.9, clock); see(rig(lerp(arce.x, sosa.x, k), lerp(arce.z, sosa.z, k) - 1, SHOTS.pase, { far: Math.max(34, lerp(arce.z, 34, k)) }), 6);
    },
  },

  planta: {
    enter() { const { way, who } = this, one = team[who]; this.shot = SHOTS[way]; this.lead = who; this.x = way == 'pase' ? 4.6 : 0; show(score()); one.state = {}; Object.values(team).forEach((other) => { if (other !== one && !other.keeper) other.gone = true; }); },
    step() {
      const one = team[this.who], { far } = this.shot, { x } = this; keep(); this.others();
      const near = go(one, x + 0.4, far + 2.6, 14); dribble(one, 1.5); one.face = null;
      see(rig(x * 0.82, far, this.shot), 5);
      if (near || clock > 1.3) { Object.assign(ball, { x, y: R, z: far }); start('tiro', { shot: this.shot, who: this.who, way: this.way }); }
    },
    others() { others(this.who, this.shot ? this.shot.far : 40); },
  },

  tiro: {
    enter() { this.lead = this.who; this.x = ball.x; this.aim = [0, 2.6]; this.path = []; this.read = 0; this.back = [this.x - 2.6, this.shot.far + 2.2]; this.begin = now; sound.crowd(0.05, 4); show(score() + say('Dibujá el tiro')); const node = document.createElement('div'); node.className = 'hand'; node.innerHTML = icon('tap'); ui.append(node); this.hand = node; },
    step(dt) {
      const one = team[this.who], { muro } = team, { far, sway } = this.shot, drawn = this.keys || this.hint();
      others(this.who, far); Object.assign(ball, { x: this.x, y: R, z: far, free: false });
      if (go(one, ...this.back, 7)) { one.vx = one.vz = 0; } one.face = Math.atan2(this.x - one.x, -4); one.state = { alert: 0.7, face: drawn ? 'grit' : 'calm' };
      this.read = drawn ? (this.keys ? 0.25 : Math.min(0.85, this.read + dt * 0.36)) : Math.max(0, this.read - dt * 2);
      const free = Math.sin((now - this.begin) * 1.15 + 0.6) * sway, want = lerp(free, drawn ? clamp(this.keys ? this.aim[0] : drawn[0], -7, 7) : 0, this.read);
      muro.vx = clamp((want - muro.x) * 9, -9, 9); muro.vz = (0.9 - muro.z) * 4; muro.face = 0; muro.state = { brace: 1, alert: 1 };
      see(rig(this.x * 0.82, far, this.shot), 6);
    },
    late(t) {
      const plan = this.plan(), show = plan && Math.abs(plan.to[0]) < 40;
      if (show) { world.trace(Array.from({ length: 24 }, (_, i) => flight(plan, (i + 1.2) / 25)), (i, n) => lerp(0.2, 0.34, i / n) * (calm ? 1 : 1 + 0.25 * Math.sin(t * 12 - i * 0.7))); const good = Math.abs(plan.to[0]) < GOAL.half && plan.to[1] < GOAL.high; world.target.visible = true; world.target.position.set(plan.to[0], plan.to[1], 0.7); world.target.children[1].material.color.set(good ? '#ffd23f' : '#ff4b4b'); world.target.scale.setScalar(calm ? 1 : 1 + Math.sin(t * 9) * 0.08); }
      else { world.trace(null); world.target.visible = false; }
      const idle = !this.path.length && !this.keys; this.hand.style.visibility = idle && t > 0.35 ? '' : 'hidden';
      if (idle) { const k = calm ? 0.6 : (t % 1.8) / 1.25, u = ease(0, 1, k), a = project(this.x, R, this.shot.far), b = project(5.4, 4.6, 0); this.hand.style.transform = `translate(${lerp(a[0], b[0], u) + Math.sin(u * Math.PI) * W * 0.06}px,${lerp(a[1], b[1], u)}px)`; this.hand.style.opacity = calm ? 1 : k > 1 ? 0 : 1 - ease(0.85, 1, k); }
    },
    plan() {
      if (this.keys) return this.make(this.aim, 0);
      if (this.path.length < 3) return null;
      const [ax, ay] = this.path[0], [bx, by] = this.path[this.path.length - 1], long = Math.hypot(bx - ax, by - ay), floor = project(0, 0, 0)[1];
      if (ay - by < Math.max(60, H * 0.08) || by > floor + 30) return null;
      let far = 0; this.path.forEach(([x, y]) => { const off = ((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / long; if (Math.abs(off) > Math.abs(far)) far = off; });
      const bend = Math.abs(far) < long * 0.05 ? 0 : clamp((far / long) * 20, -5.4, 5.4), [x, y] = mouthAt(bx, by);
      return this.make([clamp(x, -14, 14), clamp(y, R, 12)], -bend);
    },
    hint() { if (this.path.length < 3) return null; const [ax, ay] = this.path[0], [bx, by] = this.path[this.path.length - 1]; if (ay - by < 24) return null; const y = Math.min(by, project(0, 2, 0)[1]), k = (ay - y) / (ay - by); return mouthAt(ax + (bx - ax) * k, y); },
    make(to, bend) { return { from: [this.x, R, this.shot.far], to: [...to], bend, arc: 0.7 + this.shot.far * 0.022 }; },
    down(x, y) { this.keys = false; this.path = y > project(0, 0, 0)[1] + 30 ? [[x, y]] : []; },
    move(x, y) { if (!this.path.length) return; const [lx, ly] = this.path[this.path.length - 1]; if (Math.hypot(x - lx, y - ly) > 4) this.path.push([x, y]); },
    up() { const plan = this.plan(); this.path = []; if (plan) this.fire(plan); },
    cancel() { this.path = []; },
    key(code) {
      const step = { ArrowLeft: [-0.85, 0], ArrowRight: [0.85, 0], ArrowUp: [0, 0.7], ArrowDown: [0, -0.7] }[code];
      if (step) { this.keys = true; this.aim = [clamp(this.aim[0] + step[0], -10, 10), clamp(this.aim[1] + step[1], 0.7, 8.4)]; }
      if ((code == 'Enter' || code == 'Space') && this.keys) this.fire(this.plan());
    },
    fire(plan) {
      const { shot, read } = this, keep = team.muro.x, [x, y] = plan.to, { half, high } = GOAL, side = Math.sign(x - keep) || 1, gap = Math.abs(x - keep) + Math.max(0, y - 4.6) * 0.55;
      const post = (Math.abs(Math.abs(x) - half - 0.1) < 0.42 && y < high + 0.3) || (Math.abs(y - high - 0.1) < 0.42 && Math.abs(x) < half + 0.3);
      const kind = post ? 'palo' : Math.abs(x) > half || y > high ? 'afuera' : gap < shot.reach - Math.abs(plan.bend) * 0.12 ? 'ataja' : 'gol';
      tally.shots++; world.target.visible = false; world.trace(null); buzz(10);
      start('patada', { shot, plan, keep, side, kind, read, who: this.who, way: this.way });
    },
  },

  patada: {
    enter() { const one = team[this.who], w = 0.42; this.lead = this.who; show(score()); one.vx = one.vz = 0; one.settled = false; one.act = { k: 'kick', w, how: 'shot', power: 1, tee: { x: ball.x, y: ball.z } }; this.w = w; sound.wind(300, 900, 0.08, 0.2, 0.4); },
    step() { others(this.who, this.shot.far); const { muro } = team; muro.vx *= 0.8; muro.vz = 0; muro.face = 0; team[this.who].state = { face: 'grit' }; see(rig(this.plan.from[0] * 0.82, this.shot.far, this.shot), 6); if (clock >= this.w) { sound.hit(); sound.zap(); buzz(40); shake = 0.35; ripple(ball.x, ball.z, 0.35); world.dust(ball.x, ball.z, 10, 0.8); const { shot, plan, keep, side, kind, read, who, way } = this; start('vuelo', { shot, plan, keep, side, kind, read, who, way }); } },
  },

  vuelo: {
    enter() { this.lead = this.who; this.s = 0; this.trail = 0; show(score()); },
    step(dt) {
      const { plan, kind, shot, side, keep } = this, { muro } = team; others(this.who, shot.far); team[this.who].state = { face: 'shout' };
      wantTempo = this.s > 0.55 && this.s < 0.97 ? 0.3 : 1; if (this.s > 0.55 && !this.slow) { this.slow = true; tempo = 0.34; }
      this.s = Math.min(1, this.s + dt / shot.time); const [x, y, z] = flight(plan, this.s); Object.assign(ball, { x, y, z });
      if (now - this.trail > 0.012) { this.trail = now; world.puff(x, y, z, 0.42, { hex: '#fff4c0', vy: 0, life: 0.32 }); }
      muro.vx = muro.vz = 0; muro.face = 0; muro.state = {};
      if (!muro.act && this.s > 0.2) {
        const [tx, ty] = plan.to, saved = kind == 'ataja', gap = tx - keep, far = Math.abs(gap), short = saved ? [tx, ty, 0.75] : [keep + side * clamp(far - 1.9, 1.4, shot.reach + 1.2), clamp(ty - 0.5, 0.8, 6.2), 0.75];
        muro.settled = false; muro.act = { k: 'dive', dx: side, dy: 0, at: shot.time * (1 - this.s) * (saved ? 1 : 0.94), ok: saved, hit: short, past: saved ? null : [tx, ty, 0.6], face: 0 };
      }
      const chase = ease(0.1, 0.95, this.s), f0 = rig(plan.from[0] * 0.82, shot.far, shot), gap = f0.at.z, zoom = Math.min(W * (wide ? 0.6 : 1.12), H * 1.15) * (gap / 19), last = { at: new T.Vector3(plan.from[0] * 0.5 + lerp(x, keep, 0.4) * 0.35, 11, gap - 2), look: new T.Vector3(lerp(x, keep, 0.4) * 0.6, wide ? 4 : 2.2, 0), fov: (Math.atan(H / 2 / zoom) * 360) / Math.PI };
      see({ at: f0.at.lerp(last.at, chase), look: f0.look.lerp(last.look, chase), fov: lerp(f0.fov, last.fov, chase) }, 14);
      if (this.s >= 1) this.land();
    },
    land() {
      const { plan, kind, side, shot } = this, [x, y] = plan.to, speed = shot.far / shot.time; wantTempo = 1; ball.free = true; ball.netted = false;
      const before = flight(plan, 0.96), vx = (x - before[0]) / (0.04 * shot.time);
      if (kind == 'gol') { Object.assign(ball, { vx: vx * 0.3, vy: 1, vz: -speed * 0.7, netted: true, z: -0.8 }); world.net(x, y, 2.6); sound.hit(); sound.crowd(0.4, 3.6); shake = 0.7; buzz([40, 40, 90]); ripple(x, -2, 1.5); world.happy = true; world.party(0, 2, 1.5); tally.goals++; }
      else if (kind == 'ataja') { const m = Math.abs(x) > 5 ? side : -side; Object.assign(ball, { vx: (Math.abs(x) > 5 ? 1 : 0.5) * side * 13, vy: 9, vz: 13 + (m == side ? 0 : 4) }); sound.hit(); shake = 0.5; ripple(x, 1, 0.5); world.dust(x, 1, 3, 0.5); for (let i = 0; i < 7; i++) world.puff(x, y, 1, 0.7, { vx: (Math.random() - 0.5) * 16, vy: (Math.random() - 0.5) * 16, vz: 4, life: 0.35 }); buzz(60); }
      else if (kind == 'palo') { const over = y > GOAL.high - 0.5; Object.assign(ball, { vx: over ? vx * 0.4 : -Math.sign(x) * 7, vy: over ? 13 : 5, vz: speed * 0.38 }); sound.post(); shake = 0.6; buzz(50); for (let i = 0; i < 6; i++) world.puff(x, y, 0.6, 0.5, { hex: '#ffd23f', vx: (Math.random() - 0.5) * 14, vy: (Math.random() - 0.5) * 14, life: 0.35 }); }
      else { Object.assign(ball, { vx, vy: (y - before[1]) / (0.04 * shot.time) + 2, vz: -speed * 0.8 }); sound.crowd(0.12, 1.4); }
      start('final', { kind, read: this.read, who: this.who, way: this.way, after: kind == 'gol', keep: this.keep, side, x });
    },
  },

  final: {
    enter() { this.lead = this.who; this.shown = false; show(score()); },
    step(dt) {
      const { kind, who } = this, one = team[who], { muro, cabrera } = team, after = this.kind == 'robo' ? 0.3 : kind == 'gol' ? 1.15 : 0.95, mate = team[who == 'arce' ? 'sosa' : 'arce'];
      if (kind == 'robo') {
        cabrera.vx *= 0.93; cabrera.vz *= 0.93; if (clock > 0.9) { cabrera.state = { cheer: 1, lead: 1, face: 'joy' }; cabrera.face = 0; }
        one.state = clock < 1.1 ? { stun: 1.4 } : { mood: 'sad' }; one.vx *= 0.9; one.vz *= 0.9; keep();
        const p = one.body.group.position; see({ ...rig(p.x, p.z, SHOTS.lejos, { far: 52 }) }, 3);
      } else {
        const turn = ease(after, after + 0.15, clock);
        if (kind == 'gol') {
          muro.state = muro.act ? {} : { mood: 'sad' }; muro.face = muro.act ? 0 : 0.5;
          const spot = [6.5, 21]; if (clock > 0.15) { const there = go(one, ...spot, 15); one.state = { cheer: 1, lead: 1, held: false }; one.face = there || Math.hypot(one.x - spot[0], one.z - spot[1]) < 3 ? Math.PI * 0.94 : null; go(mate, 3.1, 24.8, 14); const by = Math.hypot(mate.x - 3.1, mate.z - 24.8) < 3; mate.state = { cheer: 1 }; mate.face = by ? Math.PI * 0.9 : null; if (there && !this.slid) { this.slid = true; world.party(5, 4, 20, 110); ripple(one.x, one.z, 0.7); world.dust(one.x, one.z, 8, 0.8); } }
          if (turn) see({ orbit: { x: 4.9, z: 22, angle: Math.PI - 0.12, far: wide ? 17 : 20.5, high: 4.4, aim: wide ? 4.6 : 5.2, fov: wide ? 36 : 47 } }, 3.2);
        } else {
          one.vx *= 0.9; one.vz *= 0.9; one.state = { mood: 'sad' }; one.face = Math.PI;
          if (kind == 'ataja') { muro.state = muro.act ? { face: 'grit' } : { cheer: 1, lead: 1, face: 'joy' }; muro.face = 0; if (!muro.act) muro.vx = muro.vz = 0; const p = muro.body.group.position; if (turn) see({ at: new T.Vector3(p.x * 0.8, 4.6, 19), look: new T.Vector3(p.x * 0.96, wide ? 3.6 : 5, 0), fov: wide ? 34 : 48 }, 3.2); }
          else { muro.state = muro.act ? {} : { cheer: 0, face: 'smile' }; if (turn) { one.face = 0.25 + Math.PI; const p = one.body.group.position; see({ orbit: { x: p.x, z: p.z, angle: Math.PI + 0.25, far: 13, high: 4.2, aim: wide ? 4 : 5.2, fov: wide ? 34 : 48 } }, 3); } }
        }
      }
      others(who, 34, kind == 'gol' || kind == 'robo');
      if (!this.shown && clock > after + 0.15) {
        this.shown = true; if (kind != 'gol') sound.crowd(0.08, 1.6);
        const [title, note] = { gol: ['¡Goool!', `Gol de ${CAST[who].name}`], ataja: ['¡Atajó!', this.read > 0.4 ? 'Te leyó el tiro, dibujalo más rápido' : 'Buscá el palo que deja libre'], palo: ['¡Al palo!', 'Por un pelo'], afuera: ['¡Afuera!', 'Terminá el trazo adentro del arco'], robo: ['¡La perdiste!', 'Deslizá para el lado contrario'] }[kind];
        show(`${score()}<div class="end ${kind}" role="status"><b class="ink">${title}</b><span>${note}</span></div><button class="main" data-do="otra">${icon('again')}Otra vez</button>`);
      }
    },
    press(what) { if (what == 'otra' && !this.leaving) { this.leaving = true; sound.pop(); wipe(() => { reset(); Object.assign(team.arce.body, { face: Math.PI }); start('carrera'); see(rig(0, 79, SHOTS.lejos, { far: 79 })); cut(); }); } },
    key(code) { if ((code == 'Enter' || code == 'Space') && this.shown) this.press('otra'); },
  },
};
function others(who, far, free) { if (free) return; ['arce', 'sosa', 'cabrera'].forEach((name, i) => { if (name == who) return; const one = team[name], x = name == 'cabrera' ? -24 : name == 'sosa' ? 17 : -17; if (one.body.move) { one.vx *= 0.92; one.vz *= 0.92; return; } go(one, x, Math.max(far - 6 + i * 2, 20), 12); if (Math.hypot(one.vx, one.vz) < 1) one.face = Math.PI; else one.face = null; one.state = {}; }); }

function tick(real) {
  now += real; tempo += (wantTempo - tempo) * (1 - Math.exp(-real * (wantTempo < tempo ? 16 : 9)));
  const dt = real * tempo; clock += phase.name == 'inicio' || phase.name == 'tiro' ? real : dt; phase.step(dt, real);
  Object.values(team).forEach((one) => move(one, dt)); roll(dt); film(real); world.tick(real, now, { x: ball.x * 0.5, z: clamp(phase.name == 'final' && phase.kind == 'gol' ? 14 : ball.z - 6, 0, 80) });
  if (phase.late) phase.late(phase.name == 'gambeta' ? phase.real : clock); label();
}
function resize() { if (!world) return; W = innerWidth; H = innerHeight; wide = W > H; world.size(W, H); if (phase && phase.name == 'inicio') { see(phase.view()); cut(); } }
const drawMute = () => { mute.innerHTML = icon(sound.on ? 'soundOn' : 'soundOff'); mute.setAttribute('aria-pressed', sound.on); mute.setAttribute('aria-label', sound.on ? 'Apagar sonido' : 'Prender sonido'); };

let finger = null;
addEventListener('pointerdown', (e) => { if (e.target.closest('button') || finger != null) return; finger = e.pointerId; if (phase.down) phase.down(e.clientX, e.clientY); });
addEventListener('pointermove', (e) => { if (e.pointerId == finger && phase.move) (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach((one) => phase.move(one.clientX, one.clientY)); });
addEventListener('pointerup', (e) => { if (e.pointerId != finger) return; finger = null; if (phase.move) phase.move(e.clientX, e.clientY); if (phase.up) phase.up(); });
const drop = (e) => { if (e && e.pointerId != null && e.pointerId != finger) return; finger = null; if (phase.cancel) phase.cancel(); else if (phase.up) phase.up(); };
addEventListener('pointercancel', drop); addEventListener('blur', () => drop());
ui.addEventListener('click', (e) => { const button = e.target.closest('[data-do]'); if (button && phase.press) phase.press(button.dataset.do); });
mute.addEventListener('click', () => { sound.on = !sound.on; drawMute(); if (sound.on) { sound.wake(); sound.pop(); } });
addEventListener('keydown', (e) => { if ((e.repeat && !/^Arrow/.test(e.code)) || (e.target.closest && e.target.closest('button') && /Enter|Space/.test(e.code))) return; if (phase.key) phase.key(e.code); if (/^Arrow|Space/.test(e.code)) e.preventDefault(); });
addEventListener('resize', resize);

const football = () => {
  const phi = (1 + Math.sqrt(5)) / 2, five = [[0, 1, phi], [0, 1, -phi], [0, -1, phi], [0, -1, -phi], [1, phi, 0], [1, -phi, 0], [-1, phi, 0], [-1, -phi, 0], [phi, 0, 1], [-phi, 0, 1], [phi, 0, -1], [-phi, 0, -1]].map((v) => new T.Vector3(...v).normalize()), shape = new T.IcosahedronGeometry(R, 24), p = shape.attributes.position, tint = [], v = new T.Vector3(), dark = new T.Color('#2b2550'), light = new T.Color('#ffffff');
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const near = Math.max(...five.map((one) => one.dot(v))), c = near > 0.925 ? dark : light; tint.push(c.r, c.g, c.b); }
  shape.setAttribute('color', new T.Float32BufferAttribute(tint, 3)); const mesh = new T.Mesh(shape, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 })); mesh.castShadow = true; const group = new T.Group(); group.add(mesh); return group;
};

document.fonts.load('60px Lilita', '9R').finally(() => {
  world = new Mundo(canvas); ball.mesh = football(); ball.shade = world.shade(2.1); world.scene.add(ball.mesh); drawMute();
  phase = { name: 'nada' }; const names = ['arce', 'sosa', 'cabrera', 'muro'], load = () => { if (names.length) { actor(names.shift()); $('#carga i').style.transform = `scaleX(${1 - names.length / 4})`; setTimeout(load, 20); } else { resize(); start('inicio'); world.renderer.compile(world.scene, world.camera); $('#carga').remove(); run(); } }; requestAnimationFrame(() => setTimeout(load, 20)); });
const run = () => {
  let last = performance.now(), slow = 0.016, eased = last;
  const loop = (time) => { const real = Math.min(0.045, Math.max(0, (time - last) / 1000)); last = time; if (!held) { if (real < 0.045) slow += (real - slow) * 0.03; if (slow > 0.024 && time - eased > 2500 && world.ratio > 1) { eased = time; world.ratio = Math.max(1, world.ratio - 0.35); world.size(W, H); } tick(real); world.draw(); } requestAnimationFrame(loop); };
  window.JUGADA = { tick, draw: () => world.draw(), tally, SHOTS, GOAL, team, ball, eye, project, phase: () => phase, clock: () => clock, hold: (on) => { held = on; }, shoot: (way) => { reset(); const who = way == 'pase' ? 'sosa' : 'arce', x = way == 'pase' ? 4.6 : 0, { far } = SHOTS[way]; place(team[who], x + 0.4, far + 2.6); Object.assign(ball, { x, y: R, z: far }); start('tiro', { way, who, shot: SHOTS[way] }); phase.step(0.016); cut(); film(0.001); }, info: () => world.renderer.info.render };
  requestAnimationFrame(loop);
};
