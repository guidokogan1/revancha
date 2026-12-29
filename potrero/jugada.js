import * as T from 'three';
import { Potrero, sunlit } from './potrero.js';
import { Noche } from './noche.js';
import { GOAL } from './escena.js';
import { Muneco } from './muneco.js';
import { LOOK } from './figura.js';
import { KITS, NIGHT, CAST } from './gente.js';
import { sound } from './sonido.js';
import { pix, widthOf, stamp } from './pixel.js';
import { ICONS as BASE } from '../muneco/iconos.js';
import { MORE } from './iconos.js';
import { clamp, lerp, calm } from '../src/gfx/core.js';

const ICONS = { ...BASE, ...MORE }, ORDER = ['remate', 'quita', 'carrera', 'corner'], MINUTE = { remate: 86, quita: 87, carrera: 89, corner: 90 }, game = { us: 1, them: 1, at: 0, solo: null, min: 86 };
const $ = (id) => document.querySelector(id), ui = $('#ui'), tags = $('#tags'), mute = $('#sonido'), looks = $('#estilos'), curtain = $('#telon'), body = document.body;
const ease = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, icon = (name) => `<svg class="ic" viewBox="0 0 256 256" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
const buzz = (ms) => { if (sound.on && navigator.vibrate) navigator.vibrate(ms); }, R = 0.52, UP = new T.Vector3(0, 1, 0), tally = { goals: 0, shots: 0 };
const SHOT = { far: 34, size: 0.9, reach: 5.6, sway: 3.7, time: 0.66 }, CLOSE = { ...SHOT, size: 0.62 };
let W = 0, H = 0, wide = false, now = 0, held = false, world, phase = null, clock = 0, tempo = 1, wantTempo = 1, shake = 0, pixel = false, art = null, tape = null, busy = false, canvas = $('#lienzo');
let team = {}; const ball = { x: 0, y: R, z: 70, vx: 0, vy: 0, vz: 0, free: false, turn: new T.Quaternion(), last: null };
const eye = { at: new T.Vector3(0, 7, 96), look: new T.Vector3(0, 3, 70), fov: 45, want: null, speed: 5 };

function actor(name) {
  const { look, kit, number, keeper } = CAST[name], figure = new Muneco(look, (pixel ? NIGHT : KITS)[kit], number, keeper), one = (team[name] = { name, keeper: !!keeper, body: figure, bones: Object.values(figure.bones), x: 0, z: 0, vx: 0, vz: 0, face: null, state: {}, act: null, shade: world.shade(pixel ? 3.3 : 3.4), beat: 0 });
  if (!pixel) { sunlit(figure.body.material); figure.body.castShadow = figure.body.receiveShadow = true; }
  world.scene.add(figure.group); figure.onStep = (side, power) => { if (power > 0.55 && phase && name == phase.lead) { sound.step(); if (!pixel) world.dust(one.x, one.z, 1, 0.6); } };
  return one;
}
const field = (...names) => Object.values(team).forEach((one) => { one.on = names.includes(one.name); one.body.group.visible = one.shade.visible = one.on; }), crew = () => Object.values(team).filter((one) => one.on);
const place = (one, x, z, turn = Math.PI) => { Object.assign(one, { x, z, vx: 0, vz: 0, act: null, state: {}, face: null, settled: false, landed: false, real: null, seen: null }); one.body.stand(); one.body.face = one.body.group.rotation.y = turn; one.body.group.position.set(x, 0, z); };
const go = (one, x, z, speed) => { const dx = x - one.x, dz = z - one.z, d = Math.hypot(dx, dz); if (d < 0.2) { one.vx *= 0.7; one.vz *= 0.7; return true; } const k = Math.min(speed, d * 5) / d; one.vx = dx * k; one.vz = dz * k; return d < 0.6; };
const freeze = (one) => { const { tilt } = one.body, list = new Float32Array(one.bones.length * 7 + 7), put = (o, i) => { o.quaternion.toArray(list, i); o.position.toArray(list, i + 4); }; one.bones.forEach((bone, i) => put(bone, i * 7)); put(tilt, one.bones.length * 7); const { tones } = one.body.body.material; return { list, turn: one.body.group.rotation.y, look: tones.uLook.value, lid: tones.uLid.value.clone(), brow: tones.uBrow.value.clone() }; };
const thaw = (one, { list, turn, look, lid, brow }) => { const set = (o, i) => { o.quaternion.fromArray(list, i); o.position.fromArray(list, i + 4); }; one.bones.forEach((bone, i) => set(bone, i * 7)); set(one.body.tilt, one.bones.length * 7); one.body.group.rotation.y = turn; const { tones } = one.body.body.material; tones.uLook.value = look; tones.uLid.value.copy(lid); tones.uBrow.value.copy(brow); };

function move(one, dt, real) {
  const { body: figure } = one, speed = Math.hypot(one.vx, one.vz); if (one.real) thaw(one, one.real);
  one.x += one.vx * dt; one.z += one.vz * dt;
  if (one.face != null) figure.turn(Math.sin(one.face), Math.cos(one.face), dt); else if (speed > 0.6) figure.turn(one.vx, one.vz, dt);
  figure.group.position.set(one.x, 0, one.z);
  figure.pose({ speed, velocity: { x: one.vx, y: one.vz }, act: one.act, ballAt: { x: ball.x, y: ball.y, z: ball.z, r: R }, gaze: 0, ...one.state }, dt, now);
  const m = figure.move, p = figure.group.position;
  if (one.act && m && !one.settled && ((m.k == 'kick' && m.after > 0.3) || (m.k == 'dive' && m.after > 0.85))) { one.settled = true; one.x = p.x; one.z = p.z; }
  if (one.act && one.settled && !m) one.act = null;
  if (m && m.k == 'dive' && m.after > 0.34 && !one.landed) { one.landed = true; world.dust(p.x, p.z, pixel ? 5 : 14, 1); sound.thud(); }
  if (!m) one.landed = false;
  one.real = freeze(one); one.beat += dt; const pace = m && (m.k == 'dive' || (m.k == 'kick' && m.after < 0.25)) ? 1 / 24 : world.step;
  if (one.beat >= pace || !one.seen) { one.beat %= pace; one.seen = one.real; } else thaw(one, one.seen);
  shadow(one);
}
function shadow(one) { const hips = new T.Vector3(); one.body.group.updateMatrixWorld(true); one.body.bones.hips.getWorldPosition(hips); one.shade.position.set(hips.x, 0.05, hips.z); one.shade.scale.setScalar(clamp(1.25 - (hips.y - 2.4) * 0.09, 0.5, 1.3) * (Math.abs(hips.y - 2.4) > 0.9 ? 1.25 : 1)); }

function roll(dt) {
  const b = ball;
  if (b.free) {
    b.vy -= 38 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.y < R) { b.y = R; if (b.vy < -4) { sound.tone(150, 70, Math.min(0.2, -b.vy * 0.012), 0.08); if (!pixel) world.dust(b.x, b.z, 3, 0.4); } b.vy = b.vy < -2.5 ? -b.vy * 0.5 : 0; b.vx *= 0.84; b.vz *= 0.84; }
    if (b.netted) { const { half, deep, high } = GOAL; if (b.z < -deep + R + 0.2) { b.z = -deep + R + 0.2; b.vz = Math.abs(b.vz) * 0.12; } if (b.z > -0.7) { b.z = -0.7; b.vz *= -0.2; } if (Math.abs(b.x) > half - R) { b.x = Math.sign(b.x) * (half - R); b.vx *= -0.3; } if (b.y > high - R) { b.y = high - R; b.vy = -1; } }
    if (b.y <= R + 0.01) { const drag = Math.exp(-dt * 0.9); b.vx *= drag; b.vz *= drag; }
  }
  const spot = new T.Vector3(b.x, b.y, b.z);
  if (b.last && dt > 0) { const step = spot.clone().sub(b.last), far = Math.hypot(step.x, step.z); if (far > 0.0005 && far < 4) b.turn.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(step.z, 0, -step.x).normalize(), Math.min(far / R, 0.7))); }
  b.last = spot; seat();
}
function seat() { const b = ball; b.mesh.position.set(b.x, b.y, b.z); b.mesh.children[0].quaternion.copy(b.turn); b.shade.position.set(b.x, 0.06, b.z); b.shade.scale.setScalar(clamp(1.05 - b.y * 0.05, 0.4, 1)); }

const lensFor = (shot, far, back) => (Math.min(W * shot.size, H * (wide ? 0.62 : 9) * shot.size) * (far + back)) / (GOAL.half * 2 + 1.5);
function rig(x, z, shot, { back = wide ? 18 : 14.5, high = pixel ? (wide ? 13 : 12) : wide ? 7.6 : 8.2, low = wide ? 0.8 : 0.79, far = z, side = 0 } = {}) {
  const f = lensFor(shot, far, back), fall = Math.atan2(high - R, back), pitch = fall - Math.atan(((low - 0.5) * H) / f);
  return { at: new T.Vector3(x + side, high, z + back), look: new T.Vector3(x + side * (1 - 20 / back), high - Math.tan(pitch) * 20, z + back - 20), fov: (Math.atan(H / 2 / f) * 360) / Math.PI };
}
const slant = (x, z) => { const span = wide ? 36 : 25, turn = 0.5, away = 62, fall = 0.6, at = new T.Vector3(x - Math.sin(turn) * Math.cos(fall) * away, Math.sin(fall) * away, z + Math.cos(turn) * Math.cos(fall) * away); return { at, look: new T.Vector3(x, 0, z), fov: (Math.atan(span / 2 / away / (wide ? W / H : W / H)) * 360) / Math.PI * (wide ? 1.25 : 1) }; };
const run = (x, z, shot, far) => (pixel ? slant(x + 1.5, z - (wide ? 3 : 6)) : rig(x, z, shot, { far, back: wide ? 24 : 24, high: wide ? 9 : 11, low: 0.68 }));
const see = (want, speed = 5) => { eye.want = want; eye.speed = speed; }, cut = () => { eye.at.copy(eye.want.at); eye.look.copy(eye.want.look); eye.fov = eye.want.fov; world.lens.reach = eye.want.blur || 0; };
function film(dt) {
  const { want, speed } = eye, k = 1 - Math.exp(-dt * speed), { camera, lens } = world;
  if (want) { eye.at.lerp(want.at, k); eye.look.lerp(want.look, k); eye.fov += (want.fov - eye.fov) * k; }
  shake *= Math.exp(-dt * 7); const jolt = calm ? 0 : shake; camera.position.copy(eye.at); camera.position.x += Math.sin(now * 71) * jolt; camera.position.y += Math.sin(now * 83) * jolt;
  camera.fov = eye.fov; camera.near = pixel ? Math.max(0.5, eye.at.distanceTo(eye.look) * 0.05) : 0.4; camera.up.copy(UP); camera.lookAt(eye.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const reach = want && want.blur || 0; lens.reach += (reach - lens.reach) * Math.min(1, dt * 7); lens.focus += ((want && want.focus ? camera.position.distanceTo(want.focus) : 30) - lens.focus) * Math.min(1, dt * 9);
}
const project = (x, y, z) => { const q = new T.Vector3(x, y, z).project(world.camera); return [((q.x + 1) / 2) * W, ((1 - q.y) / 2) * H, q.z]; };
const mouthAt = (px, py) => { const { camera } = world, ray = new T.Vector3((px / W) * 2 - 1, 1 - (py / H) * 2, 0.5).unproject(camera).sub(camera.position), k = -camera.position.z / ray.z; return k > 0 ? [camera.position.x + ray.x * k, camera.position.y + ray.y * k] : [0, 99]; };

const block = () => Math.max(1, world.block || 2), px = (text, more) => pix(text, { block: block(), ...more });
const big = (text, tone, most = 5) => { let size = most; while (size > 1 && widthOf(text.toUpperCase(), size) * block() > W * 0.92) size--; return px(text.toUpperCase(), { size, tone, tall: Math.round(size * 1.9), deep: Math.max(2, size) }); };
const score = () => { const { us, them, min } = game; return `<div class="score" role="img" aria-label="Revancha ${us}, Halcones ${them}, minuto ${min}">${pixel ? `<span class="tag1">${px('REV', { lean: false, rim: false, deep: 0 })}</span><i class="flap">${px(String(us), { size: 2, lean: false, rim: false, deep: 0, tone: 'oro' })}</i><i class="flap">${px(String(them), { size: 2, lean: false, rim: false, deep: 0 })}</i><span class="tag1">${px('HAL', { lean: false, rim: false, deep: 0 })}</span>` : `<b>Revancha</b><i>${us}</i><u>${min}'</u><i>${them}</i><b>Halcones</b>`}</div>`; };
const say = (text) => (text ? `<p class="say" role="status">${pixel ? px(text.toUpperCase(), { lean: false, deep: 1, tall: 2 }) : text}</p>` : ''), show = (html) => { ui.innerHTML = html; };
const shout = (text, tone = 'oro') => { const old = $('#grito'); old.innerHTML = pixel ? big(text, tone) : `<b style="font-size:min(${Math.min(23, Math.round(168 / Math.max(...text.split(' ').map((word) => word.length))))}vw,150px)">${text}</b>`; old.className = 'on'; old.getAnimations({ subtree: true }).forEach((a) => a.cancel()); if (!calm) old.animate(pixel ? [{ transform: 'scale(1.8)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.12 }, { transform: 'scale(1)', opacity: 1, offset: 0.82 }, { transform: 'scale(1)', opacity: 0 }] : [{ opacity: 0, letterSpacing: '.12em' }, { opacity: 1, letterSpacing: '0em', offset: 0.18 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 1500, fill: 'forwards' }); else old.animate([{ opacity: 1 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration: 1600, fill: 'forwards' }); };
const hush = () => { const old = $('#grito'); old.getAnimations().forEach((a) => a.cancel()); old.className = ''; old.innerHTML = ''; };
const main = (id, name, text) => `<button class="main" data-do="${id}" aria-label="${text}">${pixel ? px(text.toUpperCase(), { size: 2, lean: false, rim: false, deep: 0, tone: 'tinta' }) : `${icon(name)}<span>${text}</span>`}</button>`;
const PICKS = [['remate', 'atajar', 'Atajar'], ['quita', 'quitar', 'Quitar'], ['carrera', 'atacar', 'Atacar'], ['corner', 'corner', 'Córner']];
const dock = (id, icon0, text) => `<div class="dock">${main(id, icon0, text)}<div class="picks" role="group" aria-label="Jugar una sola parte">${PICKS.map(([what, pic, word]) => `<button data-do="${what}" aria-label="Sólo ${word.toLowerCase()}"><i>${pixel ? stamp(ICONS[pic], block()) : icon(pic)}</i>${pixel ? px(word.toUpperCase(), { lean: false, deep: 1 }) : `<span>${word}</span>`}</button>`).join('')}</div></div>`;
let named = [];
const name = (...list) => { named = list; tags.innerHTML = list.map((who) => `<div class="tag">${pixel ? `<span>${px(CAST[who].name.toUpperCase(), { lean: false, rim: false, deep: 0, tone: 'tinta' })}</span>` : `<b>${CAST[who].name}</b>`}<i></i></div>`).join(''); };
const label = () => named.forEach((who, i) => { const p = team[who].body.crown(), [x, y] = project(p.x, p.y + (pixel ? 1.2 : 1), p.z); tags.children[i].style.transform = `translate(${clamp(x, 40, W - 40)}px,${Math.max(y, 90)}px)`; });

const start = (next, data = {}) => { const lead = phase && phase.lead; phase = { lead, ...PHASES[next], name: next, ...data }; clock = 0; body.dataset.fase = next; if (phase.enter) phase.enter(); };
const wipe = (done) => { if (calm) { done(); return; } const far = Math.hypot(W, H) / 2 + 20, hole = [{ width: `${far * 2}px`, height: `${far * 2}px`, margin: `${-far}px`, opacity: 1 }, { width: '0px', height: '0px', margin: '0px', opacity: 1 }]; const shut = curtain.animate(hole, { duration: 260, easing: pixel ? 'steps(9)' : 'ease-in', fill: 'forwards' }); shut.onfinish = () => { done(); const open = curtain.animate([...hole].reverse(), { duration: 330, easing: pixel ? 'steps(11)' : 'ease-out', delay: 60, fill: 'backwards' }); open.onfinish = () => { shut.cancel(); open.cancel(); }; }; };
const dribble = (one, close = 1.5) => { const { body: figure } = one, a = figure.face, far = close + 0.45 * (0.5 - 0.5 * Math.cos(figure.cycle * Math.PI * 4)) * clamp(Math.hypot(one.vx, one.vz) / 9, 0, 1); ball.free = false; ball.x = lerp(ball.x, one.x + Math.sin(a) * far - Math.cos(a) * 0.75, 0.5); ball.z = lerp(ball.z, one.z + Math.cos(a) * far + Math.sin(a) * 0.75, 0.5); ball.y = lerp(ball.y, R, 0.4); };
const keep = () => { const { muro } = team; go(muro, Math.sin(now * 1.3) * 1.6, 1.2, 4); muro.face = 0; muro.state = { brace: 0.4 }; };
const flight = ({ from, to, bend, arc }, s) => [lerp(from[0], to[0], s) + bend * Math.sin(Math.PI * s) * (1 - s * 0.35), lerp(from[1], to[1], s) + arc * 4 * s * (1 - s), lerp(from[2], 0, s)];
const chaseView = (f0, plan, s, k, x) => { const chase = ease(0.1, 0.95, s), gap = f0.at.z, zoom = Math.min(W * (wide ? 0.6 : 1.12), H * 1.15) * (gap / 19), last = { at: new T.Vector3((wide ? -2.4 : -3.6) + lerp(x, k, 0.4) * 0.35, pixel ? 13 : 8.5, gap - 2), look: new T.Vector3(lerp(x, k, 0.4) * 0.6, wide ? 4 : 2.6, 0), fov: (Math.atan(H / 2 / zoom) * 360) / Math.PI }; return { at: f0.at.clone().lerp(last.at, chase), look: f0.look.clone().lerp(last.look, chase), fov: lerp(f0.fov, last.fov, chase) }; };
const coast = (...list) => list.forEach((one) => { one.vx *= 0.92; one.vz *= 0.92; });
const aside = () => { const { arce, cabrera } = team; [[arce, -17, 30], [cabrera, -13, 24]].forEach(([one, x, z]) => { if (one.body.move) { one.vx *= 0.92; one.vz *= 0.92; return; } go(one, x, z, 11); one.face = Math.hypot(one.vx, one.vz) < 1 ? Math.PI : null; one.state = {}; }); };
const trail = () => { if (pixel) { for (let i = 0; i < 2; i++) world.puff(ball.x + (Math.random() - 0.5) * 0.5, ball.y + (Math.random() - 0.5) * 0.5, ball.z + 1 + Math.random() * 1.2, 0.42, { hex: ['#fff3a0', '#ffd21f', '#ff9a1f', '#ff5a1f'][Math.floor(Math.random() * 4)], vy: 0.6, life: 0.24 }); } else if (Math.random() < 0.5) world.puff(ball.x, ball.y, ball.z, 0.3, { vy: 0, life: 0.45 }); };

function reset() {
  const { arce, sosa, cabrera, muro, toledo, vega } = team; field('arce', 'sosa', 'cabrera', 'muro'); place(toledo, 0, 60); place(vega, 0, 1, 0); place(arce, 0, 80, 0); place(sosa, 9, 64); place(cabrera, -3, 42, 0); place(muro, 0, 1.2, 0);
  Object.assign(ball, { x: 1.4, y: R, z: 82.2, vx: 0, vy: 0, vz: 0, free: false, netted: false, last: null }); world.calmNet(); world.happy = false; world.heat = 0; world.mode = 0; world.trace(null); world.target.visible = false; wantTempo = tempo = 1; tape = null; name(); hush(); body.classList.remove('cine');
}

const PHASES = {
  inicio: {
    lead: 'arce',
    enter() { Object.assign(game, { us: 1, them: 1, solo: null }); reset(); show(`<div class="logo" role="heading" aria-level="1" aria-label="Revancha">${pixel ? big('Revancha', 'oro', 6) : '<b>Revancha</b><u>1 a 1, minuto 86</u>'}</div>${dock('jugar', 'play', 'Jugar')}`); see(this.view()); cut(); },
    view() { const short = wide && H < 481, low = short ? 26 : 200, top = short ? 34 : wide ? H * 0.12 + 170 : H * 0.12 + 140, f = Math.min((15 * (H - low - top)) / 6.3, W * (wide ? 1 : 2.1)), x = wide ? (-W * (short ? 0.36 : 0.16) * 15) / f : 0, y = (15 * (H / 2 - low)) / f; return { at: new T.Vector3(x, 3.6, 95), look: new T.Vector3(x, y, 80), fov: (Math.atan(H / 2 / f) * 360) / Math.PI, blur: 0.7, focus: new T.Vector3(0, 4, 80) }; },
    step() { keep(); const { arce, sosa, cabrera } = team; arce.face = wide ? -0.2 : 0; arce.state = { face: clock % 5 > 3.4 ? 'joy' : 'smile', gaze: Math.sin(clock * 0.8) * 0.3 }; sosa.face = Math.PI * 0.1; cabrera.face = 0; see(this.view()); },
    press(what) { if (!this.gone) { this.gone = true; sound.wake(); sound.pop(); sound.crowd(0.07, 3); wipe(() => begin(MINUTE[what] ? what : null)); } },
    key(code) { if (code == 'Enter' || code == 'Space') this.press('jugar'); },
  },

  carrera: {
    lead: 'arce',
    enter() { show(score() + say(game.solo ? 'Al ataque' : 'Contraataque')); team.arce.face = null; team.sosa.face = null; name(); },
    step() {
      const { arce, sosa, cabrera } = team, open = arce.z < 57; keep();
      arce.state = { face: open ? 'grit' : null }; sosa.state = {}; arce.vx = -arce.x * 0.8; arce.vz = lerp(arce.vz, -14, 0.09); sosa.vz = lerp(sosa.vz, -13, 0.09); sosa.vx = ((wide ? 8 : 6.4) - sosa.x) * 0.9; if (sosa.z < 38) sosa.vz = 0;
      cabrera.face = Math.atan2(arce.x - cabrera.x, arce.z - cabrera.z); if (clock > 0.5) go(cabrera, arce.x - 2.6, arce.z - 10, 7); dribble(arce);
      see(run(arce.x * 0.4 + (wide ? 1.4 : 2.2), arce.z - 2, CLOSE, Math.max(arce.z, 52)), clock < 0.9 ? 3.4 : 9);
      if (open && !this.asked) { this.asked = true; wantTempo = 0.06; sound.pop(); name('sosa'); show(`${score()}${say('Tocá para pasarla')}<button class="spot" data-do="pase" aria-label="Pasarle a Sosa"></button>`); }
    },
    late() { const node = ui.querySelector('.spot'); if (!node) return; const p = team.sosa, [x, y] = project(p.x, 3, p.z); node.style.transform = `translate(${x}px,${y}px)`; },
    press(what) { if (what == 'pase') this.give(); },
    down() { this.give(); },
    give() { if (!this.asked) return; sound.pop(); buzz(10); wantTempo = 1; name(); start('pasa'); },
    key(code) { if (code == 'Enter' || code == 'Space') this.give(); },
  },

  pasa: {
    enter() { const { arce, sosa } = team; show(score()); arce.act = { k: 'kick', w: 0.16, how: 'pass', power: 0.7 }; this.from = null; sosa.state = {}; tempo = 1; },
    step() {
      const { arce, sosa, cabrera } = team; keep(); arce.vx *= 0.94; arce.vz *= 0.95; go(cabrera, arce.x, arce.z - 2.4, 9); cabrera.face = 0; cabrera.state = { face: 'awe' }; go(sosa, 5.5, 36.4, 15);
      if (clock < 0.16) { dribble(arce); this.from = [ball.x, ball.z]; } else {
        if (!this.hit) { this.hit = true; sound.hit(); world.dust(ball.x, ball.z, 4, 0.5); if (pixel) { world.ring(ball.x, ball.z); world.burst(ball.x, 0.8, ball.z, 0.8); } shout('¡Qué pase!', 'blanco'); }
        const s = clamp((clock - 0.16) / 0.78, 0, 1), to = [sosa.x, sosa.z - 1.4]; ball.x = lerp(this.from[0], to[0], s); ball.z = lerp(this.from[1], to[1], s); ball.y = R + Math.sin(s * Math.PI) * 4.4; if (pixel && Math.random() < 0.6) world.puff(ball.x, ball.y, ball.z, 0.34, { hex: '#ffffff', vy: 0, life: 0.3 });
        if (s >= 1) { sound.step(); sosa.body.receive(); start('planta', { lead: 'sosa' }); return; }
      }
      const k = ease(0.1, 0.9, clock), x = lerp(arce.x, sosa.x, k), z = lerp(arce.z, sosa.z, k); see(pixel ? slant(x + 1, z - 6) : rig(x, z - 1, CLOSE, { far: Math.max(34, lerp(arce.z, 34, k)), back: 24, high: wide ? 9 : 11, low: 0.68 }), 6);
    },
  },

  planta: {
    enter() { this.lead = 'sosa'; show(score()); team.sosa.state = {}; },
    step() { const { sosa } = team, { far } = SHOT, x = 3.2; keep(); aside(); const near = go(sosa, x + 0.4, far + 2.6, 14); dribble(sosa, 1.5); sosa.face = null; see(aimView(x), 5); if (near || clock > 1.3) { Object.assign(ball, { x, y: R, z: far }); hush(); start('tiro'); } },
  },

  tiro: {
    enter() { this.lead = 'sosa'; this.x = ball.x; this.aim = [0, 2.6]; this.path = []; this.read = 0; this.back = [this.x - 2.6, SHOT.far + 2.2]; this.begin = now; sound.crowd(0.05, 4); show(score() + say('Dibujá el tiro') + '<div class="hand"></div>'); this.hand = ui.querySelector('.hand'); },
    step(dt) {
      const { sosa, muro } = team, { far, sway } = SHOT, drawn = this.keys || this.hint(); aside(); Object.assign(ball, { x: this.x, y: R, z: far, free: false });
      if (go(sosa, ...this.back, 7)) { sosa.vx = sosa.vz = 0; } sosa.face = Math.atan2(this.x - sosa.x, -4); sosa.state = { alert: 0.7, face: drawn ? 'grit' : 'calm' };
      this.read = drawn ? (this.keys ? 0.25 : Math.min(0.85, this.read + dt * 0.36)) : Math.max(0, this.read - dt * 2);
      const free = Math.sin((now - this.begin) * 1.15 + 0.6) * sway, want = lerp(free, drawn ? clamp(this.keys ? this.aim[0] : drawn[0], -7, 7) : 0, this.read);
      muro.vx = clamp((want - muro.x) * 9, -9, 9); muro.vz = (0.9 - muro.z) * 4; muro.face = 0; muro.state = { brace: 1, alert: 1 }; see(aimView(this.x), 6);
    },
    late(t) {
      const plan = this.plan(), on = plan && Math.abs(plan.to[0]) < 40;
      if (on) { world.trace(Array.from({ length: 24 }, (_, i) => flight(plan, (i + 1.2) / 25)), (i, n) => lerp(0.16, 0.3, i / n)); const good = Math.abs(plan.to[0]) < GOAL.half && plan.to[1] < GOAL.high; world.target.visible = true; world.target.position.set(plan.to[0], plan.to[1], 0.7); world.target.children[1].material.color.set(good ? '#ffcf1f' : '#ff4b3a'); world.target.scale.setScalar(calm ? 1 : 1 + Math.sin(t * 9) * 0.08); }
      else { world.trace(null); world.target.visible = false; }
      const idle = !this.path.length && !this.keys; this.hand.style.visibility = idle && t > 0.35 ? '' : 'hidden';
      if (idle) { const k = calm ? 0.6 : (t % 1.8) / 1.25, u = ease(0, 1, k), a = project(this.x, R, SHOT.far), b = project(-5.4, 4.6, 0); this.hand.style.transform = `translate(${lerp(a[0], b[0], u) - Math.sin(u * Math.PI) * W * 0.06}px,${lerp(a[1], b[1], u)}px)`; this.hand.style.opacity = calm ? 1 : k > 1 ? 0 : 1 - ease(0.85, 1, k); }
    },
    plan() {
      if (this.keys) return this.make(this.aim, 0);
      if (this.path.length < 3) return null;
      const [ax, ay] = this.path[0], [bx, by] = this.path[this.path.length - 1], long = Math.hypot(bx - ax, by - ay), floor = project(0, 0, 0)[1];
      if (ay - by < Math.max(60, H * 0.08) || by > floor + 30) return null;
      let far = 0; this.path.forEach(([x, y]) => { const off = ((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / long; if (Math.abs(off) > Math.abs(far)) far = off; });
      const bend = Math.abs(far) < long * 0.05 ? 0 : clamp((far / long) * 20, -5.4, 5.4), [x, y] = mouthAt(bx, by); return this.make([clamp(x, -14, 14), clamp(y, R, 12)], -bend);
    },
    hint() { if (this.path.length < 3) return null; const [ax, ay] = this.path[0], [bx, by] = this.path[this.path.length - 1]; if (ay - by < 24) return null; const y = Math.min(by, project(0, 2, 0)[1]), k = (ay - y) / (ay - by); return mouthAt(ax + (bx - ax) * k, y); },
    make(to, bend) { return { from: [this.x, R, SHOT.far], to: [...to], bend, arc: 0.7 + SHOT.far * 0.022 }; },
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
      const { kind, side, keep: keepX } = judge(plan, SHOT.reach);
      tally.shots++; world.target.visible = false; world.trace(null); buzz(10); start('patada', { plan, keep: keepX, side, kind, read: this.read });
    },
  },

  patada: {
    enter() { const { sosa } = team, w = 0.42; show(score()); sosa.vx = sosa.vz = 0; sosa.settled = false; sosa.act = { k: 'kick', w, how: 'shot', power: 1, tee: { x: ball.x, y: ball.z } }; this.w = w; this.real = 0; tape = []; sound.wind(300, 900, 0.08, 0.2, 0.4); },
    step(dt, real) {
      aside(); const { muro, sosa } = team; muro.vx *= 0.8; muro.vz = 0; muro.face = 0; sosa.state = { face: 'grit' }; see(aimView(this.plan.from[0]), 6);
      if (pixel && !calm && clock > this.w - 0.09 && !this.over) {
        const p = sosa.body.group.position; if (smash(this, real, sosa, { at: new T.Vector3(p.x - 9, 2.2, p.z - 7.5), look: new T.Vector3(p.x + 0.3, 3.1, p.z - 0.4), fov: wide ? 36 : 62 })) { see(aimView(this.plan.from[0]), 6); clock = this.w; }
      }
      if (clock >= this.w) { if (!this.boom) { sound.hit(); buzz(40); } sound.zap(); shake = 0.3; world.dust(ball.x, ball.z, pixel ? 6 : 16, 0.9, [0, 3]); if (pixel) { world.ring(ball.x, ball.z, 1.6); world.burst(ball.x, 0.6, ball.z - 1, 0.55); } const { plan, keep: k, side, kind, read } = this; start('vuelo', { plan, keep: k, side, kind, read, hero: 'sosa', gk: 'muro', mine: true, time: SHOT.time, kick: 0.42 }); }
    },
  },

  vuelo: {
    enter() { this.s = 0; show(score()); world.heat = 0.4; },
    step(dt) {
      const { plan, kind, side, keep: k, time } = this, gk = team[this.gk], f0 = this.shot || aimView(plan.from[0]); if (this.shot) coast(...crew()); else aside(); team[this.hero].state = { face: 'shout' }; wantTempo = this.s > 0.55 && this.s < 0.97 ? 0.3 : 1; if (this.s > 0.55 && !this.slow) { this.slow = true; tempo = 0.34; }
      this.s = Math.min(1, this.s + dt / time); const [x, y, z] = flight(plan, this.s); Object.assign(ball, { x, y, z }); trail(); gk.vx = gk.vz = 0; gk.face = 0; gk.state = {};
      if (!gk.act && this.s > (this.shot ? 0.06 : 0.2)) {
        const [tx, ty] = plan.to, saved = kind == 'ataja', far = Math.abs(tx - k), short = saved ? [tx, ty, 0.75] : [k + side * clamp(far - 1.9, 1.4, SHOT.reach + 1.2), clamp(ty - 0.5, 0.8, 6.2), 0.75];
        gk.settled = false; gk.act = { k: 'dive', dx: side, dy: 0, at: time * (1 - this.s) * (saved ? 1 : 0.94), ok: saved, hit: short, past: saved ? null : [tx, ty, 0.6], face: 0 };
      }
      see(chaseView(f0, plan, this.s, k, x), 14); if (this.s >= 1) land(this);
    },
  },

  final: {
    enter() { show(score()); },
    step() { after(this); const good = this.kind == (this.mine ? 'gol' : 'ataja'); if (clock > (this.kind == 'gol' ? 1.5 : 1.15) && !this.gone) { this.gone = true; const tail = carry(this); wipe(() => (calm || !tape || !good ? advance(tail) : start('replay', tail))); } },
  },

  replay: {
    enter() { this.reel = tape; this.at = this.mine ? Math.max(0, this.kick - 0.42) : Math.max(this.kick, tape[Math.min(tape.hit, tape.length - 1)].t - 0.6); body.classList.add('cine'); hush(); show(`<p class="replay">${pixel ? `<i></i>${px('REPETICIÓN', { size: 2, deep: 2 })}` : 'Repetición'}</p><button class="skip" data-do="salta" aria-label="Saltar repetición"></button>`); world.calmNet(); world.happy = false; this.shotAt = -1; sound.wind(200, 400, 0.05, 0.4, 3); },
    step() {},
    play(real) {
      const { reel, kick, mine } = this, hit = reel[Math.min(reel.hit, reel.length - 1)].t, end = Math.min(reel[reel.length - 1].t, hit + 1.9), t = this.at, pace = t < kick - 0.12 ? 0.8 : t < kick + 0.12 ? 0.2 : t < hit - 0.2 ? 0.55 : t < hit + 0.3 ? 0.3 : 0.7; this.at += real * pace;
      while ((this.i || 0) < reel.length - 1 && reel[(this.i || 0) + 1].t <= this.at) this.i = (this.i || 0) + 1; const frame = reel[this.i || 0], next = reel[Math.min((this.i || 0) + 1, reel.length - 1)], mix = next.t > frame.t ? clamp((this.at - frame.t) / (next.t - frame.t), 0, 1) : 0;
      crew().forEach((one, n) => { thaw(one, frame.who[n].pose); one.body.group.position.lerpVectors(frame.who[n].at, next.who[n].at, mix); shadow(one); }); [ball.x, ball.y, ball.z] = frame.ball.map((v, i) => lerp(v, next.ball[i], mix)); ball.turn.copy(frame.turn).slerp(next.turn, mix); seat();
      if (t < kick && this.at >= kick) { sound.hit(); if (!this.shot) world.dust(ball.x, ball.z, pixel ? 6 : 18, 1, [0, 3]); if (pixel) world.burst(ball.x, this.shot ? ball.y : 0.9, ball.z, 0.7); }
      if (t < hit && this.at >= hit) { sound.hit(); world.happy = true; sound.crowd(0.25, 2.6); if (this.kind == 'gol') { world.net(this.x, ball.y, 2.6); pixel && world.party(0, 2, 1.5, 120); } else if (pixel) world.burst(ball.x, ball.y, ball.z, 1.4); }
      if (this.at > kick + (this.shot ? 0.08 : 0) && this.at < hit) trail();
      const b = new T.Vector3(ball.x, ball.y, ball.z), p = team[this.hero].body.group.position, m = team[this.gk].body.group.position, scene = mine && this.at < kick + 0.1 ? 0 : 1, gone = this.at - kick, up = this.shot ? 4.4 : 0; let want;
      if (!scene) want = { at: new T.Vector3(up ? p.x - 5.4 - gone : ball.x - 7 - gone * 1.4, 1.3 + up * 0.7, (up ? p.z : ball.z) - 5.2 + gone * 2), look: new T.Vector3(up ? p.x : lerp(p.x, ball.x, 0.4), (wide ? 2.6 : 3) + up * 0.75, (up ? p.z : ball.z) + 0.4), fov: wide ? 40 : 62, blur: 1, focus: new T.Vector3(p.x, 2, p.z) };
      else if (!mine) { const s = ease(kick, hit, this.at), w = Math.sign(this.x) || 1; want = { at: new T.Vector3(clamp(this.x, -7, 7) * 0.4 - w * 3.4, 2 + s * 0.5, 12.5 - s * 1.5), look: new T.Vector3(lerp(m.x, this.x, 0.35 + s * 0.35), lerp(3, 3.2, s), 0), fov: wide ? 42 : 70, blur: 0.4, focus: m.clone().setY(2) }; }
      else { const s = ease(kick, hit, this.at), away = Math.sign(m.x - this.x) || 1; want = { at: new T.Vector3(clamp(this.x, -7, 7) * 0.35 + away * 2.6, 2.4 + s * 0.8, -10.5), look: new T.Vector3(b.x * 1.12 - away * 0.2, lerp(2.6, clamp(b.y, 1, 7) * 0.7 + 1.1, s), lerp(12, 1, s)), fov: lerp(wide ? 34 : 50, wide ? 46 : 66, s), blur: 0.45, focus: this.at < hit ? b : m.clone().setY(2) }; }
      see(want, 9); if (scene != this.shotAt) { this.shotAt = scene; cut(); } if (this.at >= end) this.leave();
    },
    leave() { if (this.done) return; this.done = true; wipe(() => { body.classList.remove('cine'); advance(carry(this)); }); },
    press() { this.leave(); }, down() { this.leave(); }, key(code) { if (/Enter|Space|Escape/.test(code)) this.leave(); },
  },

  remate: {
    lead: 'toledo', reel: true,
    enter() { const side = Math.random() < 0.5 ? -1 : 1; this.x = ball.x; this.side = side; this.plan = { from: [ball.x, R, SHOT.far], to: [side * (5 + Math.random() * 2), 1 + Math.random() * 4.4], bend: -side * 1.6, arc: 1.3 }; this.s = 0; this.time = 0.85; this.path = null; name('vega'); show(score() + say(this.second ? 'Queda Vega' : 'Tiro de Halcones')); },
    step(dt) {
      const { toledo, vega, arce } = team, w = 0.42, at = 1.15; toledo.vx = toledo.vz = 0; coast(arce); toledo.state = { face: 'grit', alert: 0.7 }; arce.state = { alert: 0.6 };
      if (!vega.act) { vega.vx = clamp((Math.sin(now * 1.2) * 0.9 - vega.x) * 6, -4, 4); vega.vz = 0; vega.face = 0; vega.state = { brace: 1, alert: 1, face: 'grit' }; } else { vega.vx = vega.vz = 0; vega.face = 0; vega.state = {}; }
      if (clock > at && !this.wound) { this.wound = true; tape = []; toledo.settled = false; toledo.act = { k: 'kick', w, how: 'shot', power: 1, tee: { x: ball.x, y: ball.z } }; sound.wind(300, 900, 0.08, 0.2, 0.4); name(); show(score() + say('Deslizá hacia la pelota')); }
      if (clock > at + w && !this.hit) { this.hit = true; sound.hit(); sound.zap(); buzz(20); shake = 0.2; world.dust(ball.x, ball.z, pixel ? 6 : 16, 0.9, [0, 3]); if (pixel) { world.ring(ball.x, ball.z, 1.6); world.burst(ball.x, 0.6, ball.z - 1, 0.55); } tempo = 0.45; }
      const f0 = aimView(this.x); if (!this.hit) { see(f0, 6); return; }
      this.s = Math.min(1, this.s + dt / this.time); wantTempo = vega.act ? (this.s > 0.8 ? 0.4 : 0.75) : 0.26; const { plan } = this, [x, y, z] = flight(plan, this.s); Object.assign(ball, { x, y, z }); trail(); if (this.want && !vega.act && this.s > 0.08) { if (this.time * (1 - this.s) < 0.46) this.dive(); }
      see(this.past(f0, this.s, x), 12); if (this.s >= 1) { world.target.visible = false; const { side, saved, time } = this; land({ plan, side, keep: vega.x, kind: saved ? 'ataja' : 'gol', hero: 'toledo', gk: 'vega', mine: false, time, kick: 0.42 }); }
    },
    past(f0, s, x) { const k = ease(0.02, 0.5, s), z = lerp(f0.at.z, 27, k), zoom = Math.min(W * (wide ? 0.62 : 0.98), H * 1.05) * (z / 19), last = { at: new T.Vector3(x * 0.12, pixel ? 10.5 : 7.4, z), look: new T.Vector3(x * 0.16, wide ? 3.7 : 2.4, 0) }; return { at: f0.at.clone().lerp(last.at, k), look: f0.look.clone().lerp(last.look, k), fov: lerp(f0.fov, (Math.atan(H / 2 / zoom) * 360) / Math.PI, k) }; },
    late(t) { const on = this.hit && !this.want; world.target.visible = !!on; if (on) { const [x, y] = this.plan.to; world.target.position.set(x, y, 0.8); world.target.children[1].material.color.set('#ffcf1f'); world.target.scale.setScalar(calm ? 1.3 : 1.35 + Math.sin(now * 12) * 0.12); } },
    dive() {
      const { vega } = team, { want, side, plan, s, time } = this, [tx, ty] = plan.to, left = time * (1 - s); if (left < 0.03) return; this.saved = want == side; vega.settled = false; sound.cut();
      vega.act = { k: 'dive', dx: want, dy: 0, at: left * (this.saved ? 1 : 0.9), ok: this.saved, hit: this.saved ? [tx, ty, 0.75] : [vega.x + want * 4.6, clamp(ty, 1, 4), 0.75], past: this.saved ? null : [tx, ty, 0.6], face: 0 };
    },
    choose(side) { if (this.want || !this.wound) return; this.want = side; buzz(10); show(score()); },
    down(x, y) { this.path = [x, y]; }, move(x) { if (this.path && Math.abs(x - this.path[0]) > 26) this.choose(Math.sign(x - this.path[0])); },
    up() { if (this.path && !this.want) this.choose(Math.sign(mouthAt(...this.path)[0] - team.vega.x) || 1); this.path = null; }, cancel() { this.path = null; },
    key(code) { if (code == 'ArrowLeft') this.choose(-1); if (code == 'ArrowRight') this.choose(1); },
  },

  quita: {
    lead: 'toledo',
    enter() { this.side = Math.random() < 0.5 ? -1 : 1; this.wait = 0; name('arce'); show(score() + say('Se viene Toledo')); },
    step(dt, real) {
      const { toledo, arce, vega } = team, { side } = this, gap = toledo.z - arce.z; vega.vx = Math.sin(now) * 0.8; vega.vz = 0; vega.face = 0; vega.state = { brace: 0.6, alert: 1 };
      if (!this.asked) {
        toledo.vz = lerp(toledo.vz, -13, 0.09); toledo.vx = Math.sin(clock * 5) * 2.4; dribble(toledo, 1.6); toledo.state = { face: 'grit' }; go(arce, toledo.x * 0.4 - side * 2.6, 38, 5); arce.face = 0; arce.state = { brace: 0.7, alert: 1, face: 'grit' };
        if (gap < 9.5) { this.asked = true; wantTempo = 0.4; sound.pop(); name(); show(score() + say('Deslizá hacia la pelota')); }
      } else if (this.want == null) {
        this.wait += real; if (this.wait > 0.35) wantTempo = 0.045; toledo.vx = lerp(toledo.vx, side * 9, 1 - Math.exp(-real * 9)); toledo.vz = lerp(toledo.vz, -7, 0.1); arce.vx *= 0.9; arce.vz *= 0.9; arce.face = 0; const k = 1 - Math.exp(-real * 7); ball.x = lerp(ball.x, toledo.x + side * 2.3, k); ball.z = lerp(ball.z, toledo.z - 1.5, k); ball.y = R;
        if (this.wait > 3.2) this.choose(0);
      } else this.duel(dt);
      const heart = this.hit ? lerp(toledo.x, arce.x, 0.8) : lerp(arce.x, ball.x, 0.62), z = this.asked ? toledo.z : Math.max(toledo.z, arce.z + 8); see(this.asked ? { at: new T.Vector3(heart - side * 2.2, pixel ? 9 : 7, z + (wide ? 12.5 : 14)), look: new T.Vector3(heart, wide ? 1.6 : 2.2, z - 7), fov: wide ? 44 : 58 } : run(toledo.x * 0.3, z - 2, CLOSE, Math.max(z, 46)), this.asked ? 5 : 8);
    },
    choose(side) {
      if (!this.asked || this.want != null) return; const { arce } = team; this.want = side; this.won = side == this.side; this.t = 0; tempo = wantTempo = 0.8; buzz(10); show(score()); sound.cut();
      if (side) { const to = [this.won ? ball.x + side * 0.5 : arce.x + side * 5, this.won ? ball.z - 1.7 : arce.z + 5], time = 0.3; arce.act = { k: 'slide' }; this.rush = [(to[0] - arce.x) / time, (to[1] - arce.z) / time]; arce.face = Math.atan2(...this.rush); arce.body.face = lerp(arce.body.face, arce.face, 0.6); }
    },
    duel(dt) {
      const { toledo, arce } = team, { side, rush, won } = this; this.t += dt; const met = this.t > 0.27;
      if (rush) { const k = met ? Math.exp(-(this.t - 0.27) * 9) * 0.55 : 1; arce.vx = rush[0] * k; arce.vz = rush[1] * k; arce.state = { face: 'grit' }; if (Math.random() < 0.6 && k > 0.2) world.dust(arce.x, arce.z, 1, 0.8); }
      if (!won || !met) { toledo.vx = side * 5; toledo.vz = won ? -6 : -15; ball.x = lerp(ball.x, toledo.x + side * (won ? 2.3 : 1), won ? 0.2 : 0.06); ball.z = toledo.z - 1.7; }
      if (won && met && !this.hit) { this.hit = true; tempo = 0.25; wantTempo = 1; toledo.vx = -side * 9; toledo.vz = -9; Object.assign(ball, { free: true, vx: side * 9, vy: 9, vz: 7 }); sound.hit(); sound.crowd(0.25, 2); buzz(50); shake = 0.45; world.dust(ball.x, ball.z, pixel ? 7 : 18, 1); if (pixel) { world.burst(ball.x, 0.9, ball.z, 0.75); world.ring(ball.x, ball.z, 1.2); } this.fell = 1.1; shout('¡Qué quite!'); tally.wins = (tally.wins || 0) + 1; world.happy = true; }
      if (this.hit) { this.fell -= dt; toledo.vx *= 0.95; toledo.vz *= 0.95; toledo.state = { stun: Math.max(0.3, this.fell), face: 'awe' }; }
      if (!won && this.t > 0.35 && !this.said) { this.said = true; shout('¡Se te fue!', 'rojo'); sound.crowd(0.1, 1); }
      if (this.t > (won ? 1.35 : 1) && !this.gone) { this.gone = true; wipe(() => (won || game.solo ? advance({ kind: won ? 'quite' : 'pasa', mine: won }) : open('remate', { second: true }))); }
    },
    down(x, y) { this.path = [x, y]; }, move(x) { if (this.path && Math.abs(x - this.path[0]) > 26) this.choose(Math.sign(x - this.path[0])); },
    up() { if (this.path && this.want == null) { const [x] = project(team.arce.x, 2, team.arce.z); this.choose(Math.sign(this.path[0] - x) || 1); } this.path = null; }, cancel() { this.path = null; },
    key(code) { if (code == 'ArrowLeft') this.choose(-1); if (code == 'ArrowRight') this.choose(1); },
  },

  corner: {
    lead: 'sosa',
    enter() { this.u = 0; this.air = false; this.from = [ball.x, R, ball.z]; this.path = null; this.aim = [0, 2.4]; name('sosa'); show(score() + say(game.solo ? 'Córner' : 'Córner, la última')); team.sosa.act = { k: 'kick', w: 0.9, how: 'shot', power: 0.8, tee: { x: ball.x, y: ball.z } }; },
    view() { return rig(0.6, 13.5, SHOT, { back: wide ? 19 : 17, high: pixel ? 11 : 8, low: wide ? 0.88 : 0.8, far: 13.5, side: wide ? -2 : -1.4 }); },
    step(dt, real) {
      const { arce, sosa, cabrera, muro } = team, long = 1.15; muro.vz = 0; muro.face = this.over ? 0 : -0.35; muro.state = { brace: 1, alert: 1 }; muro.vx = clamp((-1.4 - muro.x) * 4, -4, 4); arce.state = { ...arce.state, face: 'grit' }; cabrera.state = { alert: 1, ...(this.jumped && this.u > 0.9 ? { leap: 0.35, leapId: this } : {}) }; if (sosa.settled || clock > 1.6) coast(sosa);
      if (!this.air) { arce.face = Math.PI * 1.15; cabrera.face = Math.PI * 1.2; see({ at: new T.Vector3(wide ? -20 : -22, 3.2, 9.5), look: new T.Vector3(-30, 2.9, -0.6), fov: wide ? 34 : 52, blur: 0.5, focus: new T.Vector3(-30, 3, -1) }, 5);
        if (clock > 0.9 && !this.sent) { this.sent = true; sound.hit(); sound.zap(); buzz(12); world.dust(ball.x, ball.z, pixel ? 5 : 10, 0.8); if (pixel) world.burst(ball.x, 0.7, ball.z, 0.4); }
        if (this.sent) { this.u += dt / long; this.fly(); if (this.u > 0.24) { this.air = true; this.u = 0.34; name(); show(score() + say('Deslizá adonde cabecear')); see(this.view()); cut(); } } return; }
      this.u = Math.min(1, this.u + dt / long); const left = (1 - this.u) * long; if (!this.over) wantTempo = this.want ? 0.75 : this.u > 0.55 ? 0.13 : 0.8;
      if (left > 0.19) { go(arce, 0.5, 11.2, 9); go(cabrera, -3.8, 10.6, 8); } else { arce.vx *= 0.8; arce.vz *= 0.8; coast(cabrera); } arce.face = Math.PI + (this.want ? -clamp(this.want[0], -8, 8) * 0.05 : 0.25); cabrera.face = Math.PI * 1.1;
      if (left <= 0.19 && !this.jumped) { this.jumped = true; tape = []; this.reel = true; arce.state = { leap: 0.8, leapId: this, face: 'grit' }; }
      this.fly(); if (!this.want && left < 0.1) this.head([1.2, 2.2]);
      const p = arce.body.group.position; if (pixel && !calm && left < 0.05 && !this.over) { if (smash(this, real, arce, { at: new T.Vector3(p.x - 7.5, 5.6, p.z - 7), look: new T.Vector3(p.x + 0.2, 6, p.z - 0.3), fov: wide ? 36 : 60 })) { this.u = 1; see(this.view()); } else { see(eye.want, 1.4); return; } }
      see(this.view(), 6); if (this.u >= 1) this.nod();
    },
    fly() { const k = this.u, { arce } = team, skull = arce.body.bones.head.localToWorld(new T.Vector3(0, 0.75, 0.62)), near = ease(0.62, 0.95, k), to = [lerp(0.4, skull.x, near), lerp(6.9, skull.y, near), lerp(10.4, skull.z, near)]; ball.free = false; ball.x = lerp(this.from[0], to[0], k); ball.y = lerp(this.from[1], to[1], k) + 5.5 * 4 * k * (1 - k); ball.z = lerp(this.from[2], to[2], k); },
    nod() {
      const [x, y] = this.want, plan = { from: [ball.x, ball.y, ball.z], to: [x, y], bend: 0, arc: 0.15 }, { kind, side, keep } = judge(plan, 4.6); tally.shots++; world.trace(null); world.target.visible = false; if (!this.boom) { sound.hit(); buzz(40); } sound.zap(); shake = 0.3; if (pixel) world.burst(ball.x, ball.y, ball.z, 0.8); team.muro.settled = false;
      start('vuelo', { plan, kind, side, keep, hero: 'arce', gk: 'muro', mine: true, time: 0.46, shot: this.view(), kick: (tape && tape.t) || 0.19 });
    },
    aimAt() { if (this.want) return this.want; if (this.keys) return this.aim; if (!this.path || !this.path[1]) return null; const [x, y] = mouthAt(...this.path[1]); return [clamp(x, -12, 12), clamp(y, 0.6, 11)]; },
    late(t) { const aim = this.air && !this.over && this.aimAt(); world.target.visible = !!aim; if (aim) { const good = Math.abs(aim[0]) < GOAL.half && aim[1] < GOAL.high; world.target.position.set(aim[0], aim[1], 0.7); world.target.children[1].material.color.set(good ? '#ffcf1f' : '#ff4b3a'); world.target.scale.setScalar(1.15); } },
    head(to) { if (!this.air || this.want) return; this.want = to; buzz(10); show(score()); },
    down(x, y) { if (this.air) this.path = [[x, y], null]; }, move(x, y) { if (this.path && Math.hypot(x - this.path[0][0], y - this.path[0][1]) > 14) this.path[1] = [x, y]; },
    up() { if (this.path) { if (!this.path[1]) this.path[1] = this.path[0]; const to = this.aimAt(); if (to) this.head(to); } this.path = null; }, cancel() { this.path = null; },
    key(code) { const step = { ArrowLeft: [-1.7, 0], ArrowRight: [1.7, 0], ArrowUp: [0, 1.2], ArrowDown: [0, -1.2] }[code]; if (step && this.air) { this.keys = true; this.aim = [clamp(this.aim[0] + step[0], -10, 10), clamp(this.aim[1] + step[1], 0.7, 8.4)]; } if (code == 'Enter' || code == 'Space') this.head(this.aim); },
  },

  fin: {
    enter() {
      const { us, them, solo, facts } = game, { kind, mine, read, hero } = this, even = us == them, plural = (n, one, many) => (n ? `${n} ${n > 1 ? many : one}` : '');
      const alone = { carrera: { gol: ['¡Golazo!', 'Pase de Arce, gol de Sosa'], ataja: ['¡La sacó!', read > 0.4 ? 'Te leyó el tiro: dibujalo más rápido' : 'Buscá el palo que deja libre'], palo: ['¡Al palo!', 'Por un pelo'], afuera: ['¡Afuera!', 'Terminá el trazo adentro del arco'] }, corner: { gol: ['¡Golazo!', 'Centro de Sosa, cabezazo de Arce'], ataja: ['¡La sacó!', 'Buscá más cerca del palo'], palo: ['¡Al palo!', 'Por un pelo'], afuera: ['¡Afuera!', 'Terminá el trazo adentro del arco'] }, remate: { ataja: ['¡La sacaste!', 'Vega voló al palo justo'], gol: ['Fue gol', 'Deslizá para el lado del aro'] }, quita: { quite: ['¡Es tuya!', 'Arce fue al piso y salió limpio'], pasa: ['Se te fue', 'Mirá para dónde lleva la pelota'] } };
      const [title, note] = solo ? alone[solo][kind] : [us > them ? '¡Ganamos!' : even ? 'Empate' : 'Perdimos', [plural(facts.gol, 'gol', 'goles'), plural(facts.ataja, 'atajada', 'atajadas'), plural(facts.quite, 'quite', 'quites')].filter(Boolean).join(', ') || 'La próxima es tuya'];
      hush(); body.classList.remove('cine'); world.calmNet(); world.trace(null); world.target.visible = false; world.mode = 0; wantTempo = tempo = 1; name(); const { sosa, arce, muro, vega, toledo } = team, win = (this.win = solo ? mine : us > them); this.win = solo ? kind == 'gol' && solo != 'remate' || kind == 'quite' || (solo == 'remate' && kind == 'ataja') : us > them;
      const cast = solo == 'remate' ? (this.win ? [vega] : [toledo]) : solo == 'quita' ? [arce] : solo && kind == 'ataja' ? [muro] : solo == 'corner' ? (this.win ? [arce, sosa] : [arce]) : this.win ? (solo ? [sosa, arce] : [sosa, arce, vega]) : solo ? [sosa] : [arce, sosa]; this.star = cast[0]; this.cast = cast; this.joy = this.win || [toledo, muro].includes(cast[0]); world.happy = this.win; field(...cast.map((one) => one.name));
      cast.forEach((one, i) => place(one, [0, 3.6, -3.7][i], 24 - i * 1.6, 0)); Object.assign(ball, { x: 1.9, y: R, z: 26, free: false, last: null }); seat();
      show(`${score()}<div class="end" role="status">${pixel ? big(title, this.win ? 'oro' : 'blanco', 5) : `<b>${title}</b>`}<span>${pixel ? px(note.toUpperCase(), { lean: false, deep: 1, size: 1 }) : note}</span></div>${dock('otra', 'again', 'Otra vez')}`); see(this.view()); cut();
    },
    view() { const { z } = this.star, many = this.cast.length, short = wide && H < 481, low = short ? 92 : pixel && wide ? 236 : 186, top = short ? 140 : pixel && wide ? 330 : 250, f = Math.min((16 * (H - low - Math.min(top, H * 0.38))) / 6.6, W * (wide ? 0.95 : many > 2 ? 1.35 : 1.7)), x = many == 2 ? 1.8 : 0; return { at: new T.Vector3(x - 0.8, 3.4, z + 16), look: new T.Vector3(x, (16 * (H / 2 - low)) / f, z), fov: (Math.atan(H / 2 / f) * 360) / Math.PI, blur: 0.7, focus: new T.Vector3(0, 4, z) }; },
    step() { this.cast.forEach((one, i) => { one.face = this.joy ? 0 : 0.1 - i * 0.3; one.state = this.joy ? { cheer: 1, lead: i ? 0 : 1, face: 'joy' } : game.solo || game.us < game.them ? { mood: 'sad' } : { face: 'calm' }; }); see(this.view(), 3); },
    press(what) { if (!this.gone) { this.gone = true; sound.pop(); wipe(() => begin(MINUTE[what] ? what : game.solo)); } },
    key(code) { if (code == 'Enter' || code == 'Space') this.press('otra'); },
  },
};
function judge(plan, reach) {
  const keep = team.muro.x, [x, y] = plan.to, { half, high } = GOAL, side = Math.sign(x - keep) || 1, gap = Math.abs(x - keep) + Math.max(0, y - 4.6) * 0.55, post = (Math.abs(Math.abs(x) - half - 0.1) < 0.42 && y < high + 0.3) || (Math.abs(y - high - 0.1) < 0.42 && Math.abs(x) < half + 0.3);
  return { side, keep, kind: post ? 'palo' : Math.abs(x) > half || y > high ? 'afuera' : gap < reach - Math.abs(plan.bend) * 0.12 ? 'ataja' : 'gol' };
}
function smash(me, real, one, view) {
  me.real = (me.real || 0) + real; wantTempo = tempo = me.real < 0.34 ? 0.12 : 0; const first = !world.mode; world.strike(one.body.group, ball.mesh); world.mode = me.real < 0.34 ? 1 : 2; see(view, 1.4);
  if (first) { me.kept = [eye.at.clone(), eye.look.clone(), eye.fov]; cut(); sound.zap(); } if (world.mode == 2 && !me.boom) { me.boom = true; sound.hit(); buzz(40); }
  if (me.real <= 0.48) return false; me.over = true; world.mode = 0; wantTempo = tempo = 1; [eye.at, eye.look].forEach((v, i) => v.copy(me.kept[i])); eye.fov = me.kept[2]; return true;
}
const aimView = (x) => { const back = wide ? 18 : 14.5; return rig(x * 0.6, SHOT.far, SHOT, { back, side: (x * 0.6 * back) / SHOT.far }); };
const carry = ({ kind, read, plan, x, hero, gk, mine, kick, shot, side }) => ({ kind, read, plan, x: plan ? plan.to[0] : x, hero, gk, mine, kick, shot, side });
const SET = {
  remate() { const { toledo, vega, arce } = team, x = 3.2; field('toledo', 'vega', 'arce'); place(toledo, x - 2.6, SHOT.far + 2.2); place(vega, 0, 0.9, 0); place(arce, -13, 24, 0); arce.face = 0.5; toledo.face = Math.atan2(2.6, -4); toledo.body.face = toledo.body.group.rotation.y = toledo.face; Object.assign(ball, { x, y: R, z: SHOT.far }); see(aimView(x)); },
  quita() { const { toledo, vega, arce } = team; field('toledo', 'vega', 'arce'); place(toledo, 0, 66); place(arce, 1, 37, 0); place(vega, 0, 1, 0); Object.assign(ball, { x: 0.7, y: R, z: 64 }); see(run(0, 64, CLOSE, 64)); },
  carrera() { team.arce.body.face = team.arce.body.group.rotation.y = Math.PI; ball.z = 77.8; see(run(2, 78, CLOSE, 78)); },
  corner() { const { arce, sosa, cabrera, muro } = team; Object.assign(ball, { x: -29.3, y: R, z: 0.9 }); place(sosa, -30.5, -2.3, 1.23); sosa.face = 1.23; place(arce, 2.4, 19, Math.PI); place(cabrera, -5, 15, Math.PI); place(muro, 0, 1, 0); see({ at: new T.Vector3(wide ? -20 : -22, 3.2, 9.5), look: new T.Vector3(-30, 2.9, -0.6), fov: wide ? 34 : 52, blur: 0.5, focus: new T.Vector3(-30, 3, -1) }); },
};
function open(name, more) { reset(); game.min = MINUTE[more && more.second ? 'quita' : name]; SET[name](); const { want } = eye; ball.last = null; start(name, more); phase.step(0.001, 0.001); see(want); cut(); }
function begin(solo = null) { Object.assign(game, { us: 1, them: 1, at: 0, solo, facts: { gol: 0, ataja: 0, quite: 0 } }); open(solo || ORDER[0]); }
function advance(tail) { const { facts, solo } = game; if (tail.mine ? tail.kind != 'ataja' : tail.kind == 'ataja') if (facts[tail.kind] != null) facts[tail.kind]++; body.classList.remove('cine'); if (solo || game.at >= ORDER.length - 1) start('fin', tail); else open(ORDER[++game.at]); }
function land(d) {
  const { plan, kind, side, mine, time } = d, [x, y] = plan.to, speed = plan.from[2] / time; wantTempo = 1; ball.free = true; ball.netted = false; const before = flight(plan, 0.96), vx = (x - before[0]) / (0.04 * time); if (tape) tape.hit = tape.length;
  const sparks = (hex) => { for (let i = 0; i < 6; i++) world.puff(x, y, 1, 0.5, { hex, vx: (Math.random() - 0.5) * 15, vy: (Math.random() - 0.5) * 15, vz: 3, life: 0.35 }); };
  if (kind == 'gol') { Object.assign(ball, { vx: vx * 0.3, vy: 1, vz: -speed * 0.7, netted: true, z: -0.8 }); world.net(x, y, 2.6); sound.hit(); shake = 0.6; if (mine) { game.us++; sound.crowd(0.4, 3.6); buzz([40, 40, 90]); world.happy = true; pixel && world.party(0, 2, 1.5, 120); tally.goals++; shout('¡Gooool!'); } else { game.them++; sound.crowd(0.1, 1.5); shout('Gol de ellos', 'rojo'); } }
  else if (kind == 'ataja') { const m = Math.abs(x) > 5 ? side : -side; Object.assign(ball, { vx: (Math.abs(x) > 5 ? 1 : 0.5) * side * 13, vy: 9, vz: 13 + (m == side ? 0 : 4) }); sound.hit(); shake = 0.5; sparks(pixel ? '#ffffff' : null); if (pixel) world.burst(x, y, 1, 1.4); buzz(60); if (mine) shout('¡La sacó!', 'celeste'); else { world.happy = true; sound.crowd(0.35, 3); shout('¡La sacaste!'); } }
  else if (kind == 'palo') { const over = y > GOAL.high - 0.5; Object.assign(ball, { vx: over ? vx * 0.4 : -Math.sign(x) * 7, vy: over ? 13 : 5, vz: speed * 0.38 }); sound.post(); shake = 0.6; buzz(50); sparks(pixel ? '#ffd21f' : '#d8c9a4'); if (pixel) world.burst(x, y, 0.6, 1.2); shout('¡Al palo!', 'fuego'); }
  else { Object.assign(ball, { vx, vy: (y - before[1]) / (0.04 * time) + 2, vz: -speed * 0.8 }); sound.crowd(0.12, 1.4); shout('¡Afuera!', 'rojo'); }
  start('final', carry(d));
}
function after({ kind, mine, hero, gk }) {
  const one = team[hero], keeper = team[gk], mate = mine ? team[hero == 'sosa' ? 'arce' : 'sosa'] : null, scored = kind == 'gol';
  if (scored) { go(one, hero == 'arce' ? 1.2 : 3, mine ? (hero == 'arce' ? 17.5 : 22) : 30, 13); one.face = null; one.state = { cheer: 1, lead: 1 }; if (mate) { go(mate, -4, hero == 'arce' ? 17 : 26, 13); mate.state = { cheer: 1 }; mate.face = null; } keeper.state = keeper.act ? {} : { mood: 'sad' }; if (hero == 'arce') coast(team.cabrera); if (!mine) { coast(team.arce); team.arce.state = { mood: 'sad' }; } return; }
  one.vx *= 0.9; one.vz *= 0.9; one.state = { mood: 'sad' }; keeper.vx = keeper.vz = 0; keeper.state = keeper.act ? { face: kind == 'ataja' ? 'grit' : 'awe' } : !mine ? { cheer: 1, face: 'joy' } : {}; if (hero == 'sosa') aside(); else coast(...crew().filter((other) => other != one && other != keeper)); if (!mine) { team.arce.state = { cheer: 1 }; }
}

function tick(real) {
  now += real; tempo += (wantTempo - tempo) * (1 - Math.exp(-real * (wantTempo < tempo ? 16 : 9))); let dt = real * tempo;
  if (phase.play) { phase.play(real); } else {
    clock += phase.name == 'inicio' || phase.name == 'tiro' ? real : dt; phase.step(dt, real); dt = real * tempo; crew().forEach((one) => move(one, dt, real)); roll(dt);
    if (tape && (phase.reel || /patada|vuelo|final/.test(phase.name)) && tape.length < 900) { const t = (tape.t = (tape.t ?? -dt) + dt); tape.push({ t, ball: [ball.x, ball.y, ball.z], turn: ball.turn.clone(), who: crew().map((one) => ({ pose: one.seen, at: one.body.group.position.clone() })) }); }
  }
  film(real); world.tick(real, now, { x: ball.x * 0.5, z: phase.name == 'inicio' ? 78 : phase.star ? phase.star.z : clamp(ball.z - 5, 0, 80) }); if (phase.late) phase.late(clock); label();
}
function resize() { if (!world) return; W = innerWidth; H = innerHeight; wide = W > H; world.size(W, H); if (phase && phase.view && phase.air !== false) { see(phase.view()); cut(); } }
const drawMute = () => { mute.innerHTML = icon(sound.on ? 'soundOn' : 'soundOff'); mute.setAttribute('aria-pressed', sound.on); mute.setAttribute('aria-label', sound.on ? 'Apagar sonido' : 'Prender sonido'); };
const drawLooks = () => { looks.innerHTML = [['potrero', 'Potrero'], ['pixel', 'Píxel']].map(([id, text]) => `<button data-look="${id}" aria-pressed="${pixel == (id == 'pixel')}">${pixel ? px(text.toUpperCase(), { lean: false, rim: false, deep: 0, tone: (id == 'pixel') == pixel ? 'tinta' : 'blanco' }) : text}</button>`).join(''); };

async function mount(look) {
  if (busy) return; busy = true; held = true; const load = $('#carga'); load.className = 'on'; const bar = load.querySelector('i'), pause = () => new Promise((done) => setTimeout(done, 30)), fill = (v) => { bar.style.transform = `scaleX(${v})`; return pause(); };
  await fill(0.05); if (world) { world.dispose(); const fresh = document.createElement('canvas'); fresh.id = 'lienzo'; canvas.replaceWith(fresh); canvas = fresh; }
  pixel = look == 'pixel'; LOOK.pixel = pixel; body.dataset.estilo = look; if (!pixel && !art) art = await Potrero.load(); await fill(0.25);
  world = pixel ? new Noche(canvas) : new Potrero(canvas, art); LOOK.earth = world.earth || null; team = {}; let n = 0; for (const who of ['arce', 'sosa', 'cabrera', 'muro', 'toledo', 'vega']) { actor(who); await fill(0.35 + 0.1 * ++n); }
  ball.mesh = world.football(R); ball.shade = world.shade(pixel ? 2 : 1.7); world.scene.add(ball.mesh); phase = null; resize(); start('inicio'); drawLooks(); tick(0.016); world.draw(); await fill(1); load.className = ''; busy = false; held = pinned;
}

let finger = null, pinned = false;
addEventListener('pointerdown', (e) => { if (busy || e.target.closest('button') || finger != null) return; finger = e.pointerId; if (phase.down) phase.down(e.clientX, e.clientY); });
addEventListener('pointermove', (e) => { if (e.pointerId == finger && phase.move) (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach((one) => phase.move(one.clientX, one.clientY)); });
addEventListener('pointerup', (e) => { if (e.pointerId != finger) return; finger = null; if (phase.move) phase.move(e.clientX, e.clientY); if (phase.up) phase.up(); });
const drop = (e) => { if (e && e.pointerId != null && e.pointerId != finger) return; finger = null; if (phase && phase.cancel) phase.cancel(); };
addEventListener('pointercancel', drop); addEventListener('blur', () => drop());
ui.addEventListener('click', (e) => { const button = e.target.closest('[data-do]'); if (button && !busy && phase.press) phase.press(button.dataset.do); });
looks.addEventListener('click', (e) => { const button = e.target.closest('[data-look]'); if (button && !busy && (button.dataset.look == 'pixel') != pixel) { sound.wake(); sound.pop(); mount(button.dataset.look); } });
mute.addEventListener('click', () => { sound.on = !sound.on; drawMute(); if (sound.on) { sound.wake(); sound.pop(); } });
addEventListener('keydown', (e) => { if (busy || (e.repeat && !/^Arrow/.test(e.code)) || (e.target.closest && e.target.closest('button') && /Enter|Space/.test(e.code))) return; if (phase.key) phase.key(e.code); if (/^Arrow|Space/.test(e.code)) e.preventDefault(); });
addEventListener('resize', resize);

Promise.all([document.fonts.load('700 8px Silkscreen', 'REV¡'), document.fonts.load('700 20px Chapa', 'R')]).finally(async () => {
  drawMute(); await mount(/pixel/.test(location.hash) ? 'pixel' : 'potrero');
  let last = performance.now(), slow = 0.016, eased = last; const loop = (time) => { const real = Math.min(0.045, Math.max(0, (time - last) / 1000)); last = time; if (!held && !busy) { if (real < 0.045) slow += (real - slow) * 0.03; if (slow > 0.023 && time - eased > 2000 && !pixel && world.ratio > 0.8) { eased = time; world.ratio = Math.max(0.8, world.ratio - 0.3); world.size(W, H); } tick(real); world.draw(); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  window.JUGADA = { tick, mount, game, begin, draw: () => world.draw(), tally, SHOT, GOAL, ball, eye, project, team: () => team, world: () => world, busy: () => busy, phase: () => phase, clock: () => clock, hold: (on) => { held = pinned = on; }, info: () => world.renderer.info.render };
});
