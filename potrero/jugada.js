import * as T from 'three';
import { Potrero, sunlit } from './potrero.js';
import { Noche } from './noche.js';
import { GOAL } from './escena.js';
import { strideOf } from '../src/gfx/motion.js';
import { Muneco } from './muneco.js';
import { LOOK, tirar } from './figura.js';
import { hornear } from './horno.js';
import { CAST, SIDES } from './gente.js';
import * as liga from './liga.js';
import { menus } from './menus.js';
import { duelo } from './duelo.js';
import { club } from './club.js';
import { copia, llega, traer, recuperar, vigilar, mirar, hasta } from './copia.js';
import { lleva } from './lleva.js';
import { olvidar } from './barrio.js';
import { Partido, PITCH } from './partido.js';
import { sound } from './sonido.js';
import { pix, widthOf, stamp } from './pixel.js';
import { ICONS as BASE } from './base.js';
import { pelota, remera } from './ropa.js';
import { MORE } from './iconos.js';
import { clamp, lerp, calm } from '../src/gfx/core.js';
import { llena } from './sedes.js';

const { OURS, habil, telaOf, libro, guardar, LOOKS, rivalOf, hardness, traitOf, TRAITS, starter, shownBody, settle, regreso, amistoso, nombre, donde, propia, proximo, FINAL, visten, cartel, NIVEL, delDia, hoy, tirada } = liga;
const ICONS = { ...BASE, ...MORE }, MINUTE = { remate: 60, quita: 60, carrera: 60, corner: 60, libre: 60, mirar: 0 }, LAST = 40, game = { us: 0, them: 0, time: 0, solo: null, list: [], flip: 1, corners: 0, giver: 'arce', taker: 'sosa', foe: 'toledo', back: 'arce', speed: 1 };
let sim = null; const minute = () => Math.min(90, Math.floor((game.time / LAST) * 90));
const $ = (id) => document.querySelector(id), ui = $('#ui'), tags = $('#tags'), mute = $('#sonido'), looks = $('#estilos'), curtain = $('#telon'), body = document.body;
const ease = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, icon = (name) => `<svg class="ic" viewBox="0 0 256 256" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
const buzz = (ms) => { if (sound.on && navigator.vibrate) navigator.vibrate(ms); }, R = 0.52, UP = new T.Vector3(0, 1, 0), tally = { goals: 0, shots: 0 };
const SHOT = { far: 34, size: 0.9, reach: 5.6, sway: 3.7, time: 0.66 }, CLOSE = { ...SHOT, size: 0.62 };
let W = 0, H = 0, wide = false, now = 0, held = false, world, phase = null, clock = 0, tempo = 1, wantTempo = 1, shake = 0, pixel = false, art = null, tape = null, busy = false, canvas = $('#lienzo');
const team = {}, ball = { x: 0, y: R, z: 70, vx: 0, vy: 0, vz: 0, free: false, turn: new T.Quaternion(), last: null };
const eye = { at: new T.Vector3(0, 7, 96), look: new T.Vector3(0, 3, 70), fov: 45, want: null, speed: 5, who: null, roll: 0 };

function actor(name) {
  const { look, number, keeper } = CAST[name], figure = new Muneco(look, telaOf(CAST[name], pixel), number, keeper, false), one = (team[name] = { name, keeper: !!keeper, body: figure, bones: Object.values(figure.bones), x: 0, z: 0, vx: 0, vz: 0, face: null, state: {}, act: null, shade: world.shade(pixel ? 3.3 : 3.4), beat: 0 });
  if (!pixel) { sunlit(figure.body.material); figure.body.castShadow = figure.body.receiveShadow = true; }
  world.scene.add(figure.group); figure.onStep = (side, power) => { if (power > 0.55 && phase && name == phase.lead) { sound.step(); if (!pixel) world.dust(one.x, one.z, 1, 0.6); } };
  return one;
}
const rival = () => game.rival, own = () => libro[pixel ? 'pixel' : 'potrero'];
function swap(slot, one) { const old = team[slot]; if (CAST[slot] == one && old) return false; CAST[slot] = one; if (old) { old.body.group.removeFromParent(); old.shade.removeFromParent(); const { geometry } = old.body.body; if (old.body.barrio) olvidar(geometry); if (!Object.values(team).some((other) => other != old && other.body.body.geometry == geometry)) tirar(geometry); old.body.body.material.dispose(); delete team[slot]; } if (one) actor(slot); else delete CAST[slot]; return true; }
const paint = (own) => { const { hue, ink } = rival(); body.style.setProperty('--them', hue); body.style.setProperty('--them-ink', ink); const we = remera(libro.remera); body.style.setProperty('--us', we.hue); body.style.setProperty('--us-ink', we.ink); if (world) { const ground = game.rapido ? llena(game.rapido.sede) : own || game.duelo ? propia() : donde(); world.place(ground, !game.rapido && ground == propia() ? cartel() : null); if (ball.mesh) world.pelota(pelota((game.rapido && game.rapido.pelota) || libro.pelota)); world.mood(rival().sky); } };
async function enlist(those, tell = async () => {}) { const foes = visten(those); game.rival = foes; paint(); let k = 0; const men = Object.entries(foes.men), cooked = men.map(([, one]) => hornear(one)); for (const [i, [slot, one]] of men.entries()) { await cooked[i]; swap(slot, one); await tell(++k / 5); } }
const ahead5 = () => { if (!held) Object.values(rivalOf(libro.level, libro.step).men).forEach(hornear); };
const field = (...names) => Object.values(team).forEach((one) => { one.on = names.includes(one.name); one.body.group.visible = one.shade.visible = one.on; }), crew = () => Object.values(team).filter((one) => one.on);
const place = (one, x, z, turn = Math.PI) => { Object.assign(one, { x, z, vx: 0, vz: 0, act: null, state: {}, face: null, dash: null, live: false, settled: false, landed: false, real: null, seen: null }); one.body.stand(); one.body.face = one.body.group.rotation.y = turn; one.body.group.position.set(x, 0, z); };
const go = (one, x, z, speed) => { const dx = x - one.x, dz = z - one.z, d = Math.hypot(dx, dz); if (d < 0.2) { one.vx *= 0.7; one.vz *= 0.7; return true; } const k = Math.min(speed, d * 5) / d; one.vx = dx * k; one.vz = dz * k; return d < 0.6; };
const MIEN = ['uMouth', 'uBite', 'uBrowL', 'uBrowR', 'uShut', 'uOpen', 'uSlant'];
const freeze = (one) => { const { tilt } = one.body, list = new Float32Array(one.bones.length * 7 + 7), put = (o, i) => { o.quaternion.toArray(list, i); o.position.toArray(list, i + 4); }; one.bones.forEach((bone, i) => put(bone, i * 7)); put(tilt, one.bones.length * 7); const { tones } = one.body.body.material; return { list, turn: one.body.group.rotation.y, look: tones.uLook.value, lid: tones.uLid.value.clone(), brow: tones.uBrow.value.clone(), mien: MIEN.map((key) => tones[key] && tones[key].value.clone()) }; };
const thaw = (one, { list, turn, look, lid, brow, mien }) => { const set = (o, i) => { o.quaternion.fromArray(list, i); o.position.fromArray(list, i + 4); }; one.bones.forEach((bone, i) => set(bone, i * 7)); set(one.body.tilt, one.bones.length * 7); one.body.group.rotation.y = turn; const { tones } = one.body.body.material; tones.uLook.value = look; tones.uLid.value.copy(lid); tones.uBrow.value.copy(brow); MIEN.forEach((key, i) => mien[i] && tones[key].value.copy(mien[i])); };

function move(one, dt, real) {
  const { body: figure } = one, speed = Math.hypot(one.vx, one.vz); if (one.real) thaw(one, one.real);
  if (!one.live) { one.x += one.vx * dt; one.z += one.vz * dt; }
  if (one.face != null) figure.turn(Math.sin(one.face), Math.cos(one.face), dt); else if (speed > 0.6) figure.turn(one.vx, one.vz, dt);
  figure.group.position.set(one.x, 0, one.z);
  figure.pose({ speed, velocity: { x: one.vx, y: one.vz }, act: one.act, ballAt: { x: ball.x, y: ball.y, z: ball.z, r: R }, gaze: 0, ...one.state }, dt, now);
  const m = figure.move, p = figure.group.position;
  if (!one.live && one.act && m && !one.settled && ((m.k == 'kick' && m.after > 0.3) || (m.k == 'dive' && m.after > 0.85))) { one.settled = true; one.x = p.x; one.z = p.z; }
  if (one.act && one.settled && !m) one.act = null;
  if (m && m.k == 'dive' && m.after > 0.34 && !one.landed) { one.landed = true; if (eye.who != one.name) world.dust(p.x, p.z, pixel ? 5 : 14, 1); sound.thud(); }
  if (!m) one.landed = false;
  one.real = freeze(one); one.beat += dt; const pace = m && (m.k == 'dive' || (m.k == 'kick' && m.after < 0.25)) ? 1 / 24 : pixel && Math.hypot(one.vx || 0, one.vz || 0) > 6 ? 1 / 20 : world.step;
  if (one.beat >= pace || !one.seen) { one.beat = pace ? one.beat % pace : 0; one.seen = one.real; } else thaw(one, one.seen);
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

const roomy = () => pixel && wide && H >= 600, reach = () => (pixel ? (wide ? (roomy() ? 88 : 62) : 32) : wide ? 50 : 27);
const lensFor = (shot, far, back) => ((roomy() ? 0.72 : 1) * Math.min(W * shot.size, H * (wide ? 0.62 : 9) * shot.size) * (far + back)) / (GOAL.half * 2 + 1.5);
function rig(x, z, shot, { back = wide ? 18 : 14.5, high = pixel ? (wide ? 13 : 12) : wide ? 7.6 : 8.2, low = wide ? 0.8 : 0.79, far = z, side = 0 } = {}) {
  const f = lensFor(shot, far, back), fall = Math.atan2(high - R, back), pitch = fall - Math.atan(((low - 0.5) * H) / f);
  return { at: new T.Vector3(x + side, high, z + back), look: new T.Vector3(x + side * (1 - 20 / back), high - Math.tan(pitch) * 20, z + back - 20), fov: (Math.atan(H / 2 / f) * 360) / Math.PI };
}
const slant = (x, z) => { const span = wide ? 36 : 25, turn = 0.5, away = 62, fall = 0.6, at = new T.Vector3(x - Math.sin(turn) * Math.cos(fall) * away, Math.sin(fall) * away, z + Math.cos(turn) * Math.cos(fall) * away); return { at, look: new T.Vector3(x, 0, z), fov: (Math.atan(span / 2 / away / (wide ? W / H : W / H)) * 360) / Math.PI * (wide ? 1.25 : 1) }; };
const run = (x, z, shot, far) => (pixel ? slant(x + 1.5, z - (wide ? 3 : 6)) : rig(x, z, shot, { far, back: wide ? 24 : 24, high: wide ? 9 : 11, low: 0.68 }));
const tele = (x, z, near = 1) => {
  if (pixel) { const span = reach() * near, turn = 0.42, away = 90, fall = 0.74, at = new T.Vector3(x - Math.sin(turn) * Math.cos(fall) * away, Math.sin(fall) * away, z + Math.cos(turn) * Math.cos(fall) * away); return { at, look: new T.Vector3(x, 0, z), fov: (Math.atan((span / 2 / away) * (H / W)) * 360) / Math.PI }; }
  const span = (wide ? 50 : 27) * near, away = wide ? 46 : 52, fall = wide ? 0.5 : 0.64, at = new T.Vector3(x * 0.8, Math.sin(fall) * away, z + Math.cos(fall) * away); return { at, look: new T.Vector3(x * 0.9, wide ? 2 : 0, z), fov: (Math.atan((span / 2 / away) * (H / W)) * 360) / Math.PI };
};
const lente = new T.PerspectiveCamera(), encuadra = (view, x, z) => {
  const right = new T.Vector3(), deep = new T.Vector3(); lente.fov = view.fov; lente.aspect = W / H; lente.updateProjectionMatrix();
  for (let i = 0; i < 4; i++) { lente.position.copy(view.at); lente.lookAt(view.look); lente.updateMatrixWorld(); const seen = new T.Vector3(x, 2, z).project(lente), away = lente.position.distanceTo(new T.Vector3(x, 2, z)), tall = Math.tan((view.fov * Math.PI) / 360) * away, side = seen.x - clamp(seen.x, -0.62, 0.62), up = seen.y - clamp(seen.y, wide ? -0.5 : -0.35, 0.55); if (!side && !up) break; right.setFromMatrixColumn(lente.matrixWorld, 0).setY(0).normalize(); deep.set(right.z, 0, -right.x); right.multiplyScalar(side * tall * lente.aspect).addScaledVector(deep, (up * tall) / 0.6); view.at.add(right); view.look.add(right); }
  return view;
};
const follow = (x, z, near) => tele(clamp(x, -30, 30) * (wide ? 0.5 : 0.86), clamp(z, wide ? 22 : 24, wide ? 84 : 82), near);
const over = (x, z, span) => { const away = 70, fall = 0.62, turn = 0.3; if (roomy()) span *= 1.35; return { at: new T.Vector3(x + Math.sin(turn) * Math.cos(fall) * away, Math.sin(fall) * away, z - Math.cos(turn) * Math.cos(fall) * away), look: new T.Vector3(x, 1.5, z), fov: (Math.atan((span / 2 / away) * (H / W)) * 360) / Math.PI }; };
const far90 = (x, far, more = {}) => rig(x, far, { size: wide ? 0.84 : 0.64 }, { back: wide ? 27 : 25, high: wide ? 27 : 38, low: wide ? 0.88 : 0.76, ...more, ...(roomy() ? { low: 0.8 } : {}) });
const see = (want, speed = 5) => { eye.want = want; eye.speed = speed; eye.who = want.who || null; }, cut = () => { eye.at.copy(eye.want.at); eye.look.copy(eye.want.look); eye.fov = eye.want.fov; eye.roll = 0; world.lens.reach = eye.want.blur || 0; world.lens.focus = eye.want.focus ? eye.at.distanceTo(eye.want.focus) : 30; };
function film(dt) {
  const { want, speed } = eye, k = 1 - Math.exp(-dt * speed), { camera, lens } = world;
  if (want) { eye.at.lerp(want.at, k); eye.look.lerp(want.look, k); eye.fov += (want.fov - eye.fov) * k; }
  shake *= Math.exp(-dt * 7); const jolt = calm ? 0 : shake; camera.position.copy(eye.at); camera.position.x += Math.sin(now * 71) * jolt; camera.position.y += Math.sin(now * 83) * jolt;
  camera.fov = eye.fov; camera.near = eye.who ? 0.3 : pixel ? Math.max(0.5, eye.at.distanceTo(eye.look) * 0.05) : 0.4; eye.roll += (((want && want.roll) || 0) - eye.roll) * Math.min(1, dt * 7); camera.up.set(calm ? 0 : Math.sin(eye.roll), Math.cos(eye.roll), 0); camera.lookAt(eye.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const reach = want && want.blur || 0; lens.reach += (reach - lens.reach) * Math.min(1, dt * 7); lens.focus += ((want && want.focus ? camera.position.distanceTo(want.focus) : 30) - lens.focus) * Math.min(1, dt * 9);
}
const eyes = (one, look, { back = 0, up = 0.62, fov = wide ? 50 : 70, roll = 0 } = {}) => { const at = one.body.bones.head.getWorldPosition(new T.Vector3()), away = new T.Vector3(look.x - at.x, 0, look.z - at.z).normalize().multiplyScalar(back); at.y += up; return { at: at.sub(away), look, fov, roll, who: one.name }; };
const veil = (on) => Object.values(team).forEach((one) => { const mine = on && one.name == eye.who; one.body.bones.head.scale.setScalar(mine ? 0.001 : pixel ? 0.66 : 1); const { x, z } = one.body.group.position, near = on && eye.who && !mine && Math.hypot(x - eye.at.x, z - eye.at.z) < 2.3; const extra = on && !pixel && phase && /quita|remate|corner|planta|tiro|patada|vuelo|final|replay/.test(phase.name) && !one.keeper && !(/quita|remate/.test(phase.name) ? [foe(), back()] : /planta|tiro|patada/.test(phase.name) ? [shooter()] : [team[phase.hero], foe(), passer(), shooter()]).includes(one) && Math.hypot(x - eye.at.x, z - eye.at.z) < (/planta|tiro|patada/.test(phase.name) ? 17 : phase.name == 'quita' ? 13 : 9.5); const back0 = mine && phase && phase.name == 'quita' && world.camera.position.distanceTo(one.body.bones.head.getWorldPosition(new T.Vector3())) > 2.4, crowd = pixel && world.mode && phase && !one.keeper && one.name != phase.lead; one.body.group.visible = one.on && !back0 && !crowd && !(mine && one.keeper) && !near && !extra; });
const stand = (look) => ({ at: new T.Vector3(0, 4.9, -0.8), look, fov: wide ? 48 : 68, roll: 0, who: 'vega' });
const beside = (w) => { const vega = team.vega.body.group.position, high = clamp(ball.y, 1.4, 5), close = clamp(1 - (ball.z - 2) / 16, 0, 1); return { at: new T.Vector3(w * (wide ? 10.5 : 11.5), 2.1, wide ? 8 : 9), look: new T.Vector3(lerp(vega.x, clamp(ball.x, -9, 9), 0.4 * close), lerp(2.7, high, 0.45 * close), 0.8 + (1 - close) * 1.6), fov: wide ? 44 : 64, roll: 0, blur: 0.3, focus: new T.Vector3(vega.x, 2, 0.9) }; };
const ahead = (px, py, far) => { const { camera } = world; return new T.Vector3((px / W) * 2 - 1, 1 - (py / H) * 2, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(far).add(camera.position); };
const cues = () => { const group = new T.Group(), hoop = (from, to, hex, order) => Object.assign(new T.Mesh(new T.RingGeometry(from, to, 40), new T.MeshBasicMaterial({ color: hex, depthTest: false, transparent: true, fog: false, toneMapped: false })), { renderOrder: order }); const still = [hoop(0.7, 1.12, '#15101f', 11), hoop(0.78, 1.04, '#5dff7a', 12)], closing = [hoop(0.9, 1.12, '#15101f', 11), hoop(0.95, 1.07, '#ffffff', 12)]; const outer = new T.Group(); outer.add(...closing); group.add(...still, outer); group.visible = false; group.inks = [closing[1].material]; group.outer = outer; return group; };
const cue = (at, left, just) => { const { mark } = world; mark.visible = !!at; if (!at) return; mark.position.copy(at); mark.quaternion.copy(world.camera.quaternion); mark.scale.setScalar(pixel ? 1.7 : 1); mark.outer.scale.setScalar(0.9 + Math.max(0, left) * 2.3); const ready = Math.abs(left) < just; if (ready != phase.ready) { phase.ready = ready; show(score() + say(ready ? '¡Ahora!' : phase.ask)); } mark.inks.forEach((ink) => ink.color.set(Math.abs(left) < just ? '#5dff7a' : '#ffffff')); };
const grade = (early, just, before, later) => (Math.abs(early) <= just ? 'justo' : early > 0 ? (early <= before ? 'antes' : 'temprano') : -early <= later ? 'despues' : 'tarde');
const NOTE = { justo: '¡Justo!', antes: 'Te apuraste un poquito', despues: 'Un poquito tarde', temprano: 'Te apuraste', tarde: 'Llegaste tarde' };
const hard = (part, taker) => { if (game.solo || game.watch || !rival()) return 0.1; const calidad = game.rapido && NIVEL[game.rapido.men], trait = traitOf(rival()), lead = game.us - game.them; return clamp((calidad && calidad.hard != null ? calidad.hard : hardness(part, taker, game.rapido || undefined)) + (TRAITS[trait][1] == part ? 0.12 : 0) + (lead > 1 ? 0.34 : lead == 1 ? 0.16 : lead < -1 ? -0.12 : 0), 0, 1.6); };
const passer = () => team[game.giver], shooter = () => team[game.taker], foe = () => team[game.foe], back = () => team[game.back];
const project = (x, y, z) => { const q = new T.Vector3(x, y, z).project(world.camera); return [((q.x + 1) / 2) * W, ((1 - q.y) / 2) * H, q.z]; };
const mouthAt = (px, py) => { const { camera } = world, ray = new T.Vector3((px / W) * 2 - 1, 1 - (py / H) * 2, 0.5).unproject(camera).sub(camera.position), k = -camera.position.z / ray.z; return k > 0 ? [camera.position.x + ray.x * k, camera.position.y + ray.y * k] : [0, 99]; };

const block = () => Math.max(1, world.block || 2), px = (text, more) => pix(text, { block: block(), tall: Math.max(2, (more && more.size) || 1), ...more });
const big = (text, tone, most = 5) => { let size = most; while (size > 1 && widthOf(text.toUpperCase(), size) * block() > W * (wide && phase && /copa|equipo|fin|vestuario|dia|sponsor/.test(phase.name) ? 0.48 : 0.92)) size--; return px(text.toUpperCase(), { size, tone, tall: Math.round(size * 1.9), deep: Math.max(2, size) }); };
const score = () => { const { us, them } = game, min = game.duelo ? game.duelo.reloj() : game.pens ? 'PEN' : `${minute()}'`, foes = rival(), we = game.duelo ? game.duelo.yo : 'Bola', short = we.normalize('NFD').replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase(); return `<div class="score" role="img" aria-label="${we} ${us}, ${foes.name} ${them}, ${game.pens ? 'penales' : `minuto ${minute()}`}">${pixel ? `<span class="tag1">${px(short, { lean: false, rim: false, deep: 0 })}</span><i class="flap">${px(String(us), { size: 2, lean: false, rim: false, deep: 0, tone: 'oro' })}</i><i class="flap">${px(String(them), { size: 2, lean: false, rim: false, deep: 0 })}</i><span class="tag1">${px(foes.code, { lean: false, rim: false, deep: 0, ...(foes.ink == '#23222e' && { tone: 'tinta' }) })}</span><u class="clock">${px(min, { lean: false, rim: false, deep: 0 })}</u>` : `<span>${we}</span><i>${us}</i><u class="clock">${min}</u><i>${them}</i><span>${foes.name}</span>`}</div>`; };
const KEYED = { 'Arrastrá para correr': 'Flechas para correr', 'Tocá el pasto para correr': 'Flechas para correr', 'Tocá a uno para pasarla': 'Enter para pasarla', 'Pateá cuando quieras': 'Espacio para patear', 'Arrastrá la pelota al arco': 'Flechas y Enter', 'Arrastrá desde la pelota': 'Flechas y Enter', 'Deslizá hacia el aro': 'Flecha hacia el aro', 'Aros juntos: deslizá': 'Aros juntos: flecha', 'Aros juntos: deslizá a la pelota': 'Aros juntos: flecha a la pelota', 'Apuntá y soltá con los aros juntos': 'Flechas, y Enter con los aros juntos', 'De cabeza: soltá con los aros juntos': 'De cabeza: Enter con los aros juntos', 'Tocá a quién se la pasás': 'Elegí con las flechas' }, say = (words, text = (keyed && KEYED[words]) || words) => (text ? `<p class="say" role="status">${pixel ? `<b class="plate">${(widthOf(text.toUpperCase(), 1) * block() > W * 0.84 ? rows(text.toUpperCase()) : [text.toUpperCase()]).map((line) => px(line, { lean: false, deep: 1, tall: 2, size: wide && widthOf(text.toUpperCase(), 2) * block() < W * 0.6 ? 2 : 1 })).join('')}</b>` : `<b>${text}</b>`}</p>` : ''), show = (html) => { ui.innerHTML = html; if (pixel && world && drawn != block()) { drawn = block(); body.style.setProperty('--zoom', 1); drawLooks(); } };
let drawn = 0;
const shout = (text, tone = 'oro') => { const old = $('#grito'); old.innerHTML = pixel ? big(text, tone, wide ? 3 : 5) : `<b style="font-size:min(${wide ? '13vh,' : ''}${Math.min(19, Math.round(150 / Math.max(...text.split(' ').map((word) => word.length))))}vw,150px)">${text}</b>`; old.className = 'on'; old.getAnimations({ subtree: true }).forEach((a) => a.cancel()); if (!calm) old.animate(pixel ? [{ transform: 'scale(1.8)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.12 }, { transform: 'scale(1)', opacity: 1, offset: 0.82 }, { transform: 'scale(1)', opacity: 0 }] : [{ opacity: 0, letterSpacing: '.12em' }, { opacity: 1, letterSpacing: '0em', offset: 0.18 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 1500, fill: 'forwards' }); else old.animate([{ opacity: 1 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration: 1600, fill: 'forwards' }); };
const hush = () => { const old = $('#grito'); old.getAnimations().forEach((a) => a.cancel()); old.className = ''; old.innerHTML = ''; };
const main = (id, name, text, { cost = 0, off = false, news = false } = {}) => { const word = cost ? `${text} ${cost}` : text; return `<button class="main${off ? ' off' : ''}${news ? ' news' : ''}" data-do="${id}" aria-label="${text}${cost ? `, ${cost} monedas` : ''}"${off ? ' aria-disabled="true"' : ''}>${pixel ? px(word.toUpperCase(), { size: widthOf(word.toUpperCase(), 2) * block() < Math.min(W * 0.42, 300) ? 2 : 1, lean: false, rim: false, deep: 0, tone: 'tinta' }) + (cost ? '<i class="coin"></i>' : '') : `${icon(name)}<span>${text}</span>${cost ? `<i class="cost">${cost}<i class="coin"></i></i>` : ''}`}</button>`; };
const ticktock = () => { if (game.pens || game.duelo) return; const min = minute(); if (min == game.shown) return; game.shown = min; const node = ui.querySelector('.clock'); if (node) node.innerHTML = pixel ? px(`${min}'`, { lean: false, rim: false, deep: 0 }) : `${min}'`; };
const PICKS = [['remate', 'atajar', 'Atajar'], ['quita', 'quitar', 'Quitar'], ['carrera', 'atacar', 'Atacar'], ['corner', 'corner', 'Córner'], ['libre', 'libre', 'Tiro libre']];
const round = (id, pic, text, news = false) => `<button class="eye${news ? ' news' : ''}" data-do="${id}" aria-label="${text}">${pixel ? stamp(ICONS[pic], block()) : icon(pic)}</button>`;
const picks = () => `<div class="picks" role="group" aria-label="Practicar">${PICKS.map(([what, pic, word]) => `<button data-do="${what}" aria-label="${word}"><i>${pixel ? stamp(ICONS[pic], block()) : icon(pic)}</i>${pixel ? px(word.toUpperCase(), { lean: false, deep: 1 }) : `<span>${word}</span>`}</button>`).join('')}</div>`;
const extra = (id, text, news = false) => `<button class="other${news ? ' news' : ''}" data-do="${id}">${pixel ? px(text.toUpperCase(), { lean: false, deep: 1 }) : text}</button>`;
const dock = (id, icon0, text, sides = '', more = '') => `<div class="dock"><div class="go">${main(id, icon0, text)}${sides}</div>${more}</div>`;
const door = (id, pic, text, { sub = '', gold = false, news = false } = {}) => { const tone = gold ? 'tinta' : 'blanco', print = (words, size = 1) => px(words.toUpperCase(), { lean: false, rim: false, deep: 0, tone, size }); return `<button class="door${gold ? ' gold' : ''}${news ? ' news' : ''}" data-do="${id}" aria-label="${text}${sub ? `, ${sub}` : ''}">${pixel ? stamp(ICONS[pic], block()) : icon(pic)}<span>${pixel ? print(text, gold && text.length < 12 ? 2 : 1) : `<b>${text}</b>`}${sub ? (pixel ? print(sub) : `<small>${sub}</small>`) : ''}</span></button>`; };
const top = (text) => `<div class="bar">${round('vuelve', 'izq', 'Volver')}<h1 class="head">${pixel ? px(text.toUpperCase(), { lean: false, rim: false, deep: 0 }) : text}</h1><i class="gap"></i></div>`;
let named = [];
const name = (...list) => { named = list; const label = (who) => `${CAST[who].name}${phase && phase.name == 'lleva' && OURS.includes(who) ? ` ${starter(who).n}` : ''}`; tags.innerHTML = list.map((who) => `<div class="tag${CAST[who].kit == 'halcones' ? ' them' : ''}">${pixel ? `<span>${px(label(who).toUpperCase(), { lean: false, rim: false, deep: 0, tone: 'tinta' })}</span>` : `<b>${label(who)}</b>`}<i></i></div>`).join(''); };
const label = () => named.forEach((who, i) => { const { x: a, z: b } = team[who].body.group.position, seen = project(a, 3, b); tags.children[i].style.visibility = seen[2] < 1 && seen[0] > -8 && seen[0] < W + 8 && seen[1] < H + 10 ? '' : 'hidden'; const p = team[who].body.crown(), [x, y] = project(p.x, p.y + (pixel ? 1.2 : phase && phase.name == 'corner' ? 2.3 : 1), p.z); tags.children[i].style.transform = `translate(${clamp(x, phase && phase.name == 'lleva' ? 62 : 40, W - (phase && phase.name == 'lleva' ? 62 : 40))}px,${Math.max(y, 90)}px)`; });

const start = (next, data = {}) => { const lead = phase && phase.lead; phase = { lead, ...PHASES[next], name: next, ...data }; clock = 0; if (next != 'fin') Object.values(team).forEach((one) => { one.body.holds = false; }); body.dataset.fase = phase.fase || next; if (phase.enter) phase.enter(); };
let era = 0, later = null;
const wipe = (next, sure) => { const from = phase, age = era, done = () => { if ((sure || phase == from) && age == era) next(); }; if (calm) { later = done; return; } const far = Math.hypot(W, H) / 2 + 20, hole = [{ width: `${far * 2}px`, height: `${far * 2}px`, margin: `${-far}px`, opacity: 1 }, { width: '0px', height: '0px', margin: '0px', opacity: 1 }]; const shut = curtain.animate(hole, { duration: 260, easing: pixel ? 'steps(9)' : 'ease-in', fill: 'forwards' }); shut.onfinish = () => { done(); const open = curtain.animate([...hole].reverse(), { duration: 330, easing: pixel ? 'steps(11)' : 'ease-out', delay: 60, fill: 'backwards' }); open.onfinish = () => { shut.cancel(); open.cancel(); }; }; };
const dribble = (one, close = 1.5) => { const { body: figure } = one, a = figure.face, far = close + 0.45 * (0.5 - 0.5 * Math.cos(figure.cycle * Math.PI * 4)) * clamp(Math.hypot(one.vx, one.vz) / 9, 0, 1); ball.free = false; ball.x = lerp(ball.x, one.x + Math.sin(a) * far - Math.cos(a) * 0.75, 0.5); ball.z = lerp(ball.z, one.z + Math.cos(a) * far + Math.sin(a) * 0.75, 0.5); ball.y = lerp(ball.y, R, 0.4); };
const charge = (one, tee, face, pace, dt, left) => {
  const { body: figure } = one, [sx, sz] = figure.runUp([tee.x, tee.z], face, WIND, left), d = Math.hypot(sx - one.x, sz - one.z), back = Math.min(d * 0.45, 5), dx = sx - Math.sin(face) * back - one.x, dz = sz - Math.cos(face) * back - one.z, far = Math.hypot(dx, dz) || 1, rest = Math.max(d / pace, 0.05), turns = figure.cycle + d / 1.2 / strideOf(pace / 1.2, true) - (left ? 0.25 : 0.75);
  one.vx = lerp(one.vx, (dx / far) * pace, 1 - Math.exp(-dt * 10)); one.vz = lerp(one.vz, (dz / far) * pace, 1 - Math.exp(-dt * 10)); one.face = d < 2.5 ? face : null; figure.cycle -= (turns - Math.round(turns)) * Math.min(1, dt / rest);
  if (d > 5) dribble(one, 1.5); else { const k = Math.min(1, (dt / rest) * 1.5); Object.assign(ball, { free: false, x: lerp(ball.x, tee.x, k), y: R, z: lerp(ball.z, tee.z, k) }); }
  return d < 0.6;
};
const WIND = 0.42, HELD = 0.3;
const swing = (one, tee, more) => { one.vx = one.vz = 0; one.settled = false; one.act = { k: 'kick', w: WIND, how: 'shot', power: 1, left: false, tee: { x: tee.x, y: tee.z }, ...more }; };
const sideOf = (one, tee) => (one.x > tee.x + 0.5 ? 1 : -1), lineTo = (one, tee, flank) => Math.PI + flank * clamp(Math.abs(Math.atan2(one.x - tee.x, one.z - tee.z)), 0.52, 0.75);
const keep = () => { const { muro } = team; go(muro, Math.sin(now * 1.3) * 1.6, 1.2, 4); muro.face = 0; muro.state = { brace: 0.4 }; };
const flight = ({ from, to, bend, arc }, s) => [lerp(from[0], to[0], s) + bend * Math.sin(Math.PI * s) * (1 - s * 0.35), lerp(from[1], to[1], s) + arc * 4 * s * (1 - s), lerp(from[2], 0, s)];
const chaseView = (f0, plan, s, k, x) => { if (pixel) { const near = ease(0.2, 1, s) * 0.16; return { at: f0.at.clone().lerp(new T.Vector3(x * 0.4, 8, 14), near), look: f0.look.clone().lerp(new T.Vector3(x * 0.4, 2, 6), near * 1.4), fov: f0.fov }; } const chase = ease(0.1, 0.95, s), gap = f0.at.z, zoom = Math.min(W * (wide ? 0.56 : 1), H * 1.1) * (gap / 19), last = { at: new T.Vector3((wide ? -4.4 : -5.4) * (wide ? game.flank || 1 : 1) + lerp(x, k, 0.4) * 0.3, 9.4, gap), look: new T.Vector3(lerp(x, k, 0.4) * 0.5 - 0.6 * (wide ? game.flank || 1 : 1), wide ? 4 : 2.6, 0), fov: (Math.atan(H / 2 / zoom) * 360) / Math.PI }; return { at: f0.at.clone().lerp(last.at, chase), look: f0.look.clone().lerp(last.look, chase), fov: lerp(f0.fov, last.fov, chase) }; };
const coast = (...list) => list.forEach((one) => { one.vx *= 0.92; one.vz *= 0.92; });
const PRESS = { block: 0.42, half: 1.1, high: 5, touch: 2.7 };
const encima = () => {
  const men = crew().filter((one) => !one.keeper && !OURS.includes(one.name)), x = phase.name == 'planta' ? phase.tee : ball.x, { far } = SHOT, z = far * (1 - PRESS.block), away = (one, a, b) => Math.hypot(one.x - a, one.z - b);
  const [tapa] = men.filter((one) => one.z < far - 3 && away(one, x * 0.58, z) < 22).sort((a, b) => away(a, x * 0.58, z) - away(b, x * 0.58, z)), [viene, cierra] = men.filter((one) => one != tapa).sort((a, b) => away(a, x, far) - away(b, x, far)), lado = tapa ? Math.sign(tapa.x - x * 0.58) || 1 : 1;
  return { tapa, viene, cierra, x, lado, llega: viene ? Math.sign(viene.x - x) || 1 : 1, detras: cierra && cierra.z > far - 4 ? Math.sign(cierra.x - x) || 1 : 0, from: viene ? Math.max(7, Math.min(13, away(viene, x, far))) : 0 };
};
const marcan = (one) => {
  const plan = (game.vivo.plan ||= encima()), { tapa, viene, x, lado, llega } = plan, { far } = SHOT, hot = phase.name == 'tiro' && phase.apuro || 0;
  if (one == viene) { if (phase.name == 'patada' || phase.name == 'vuelo' || phase.name == 'final') { one.vx *= 0.93; one.vz *= 0.93; return; } const gap = lerp(plan.from, 2.2, hot), to = [x + llega * gap, far - 0.4]; go(one, ...to, hot ? Math.min(20, 3 + Math.hypot(one.x - to[0], one.z - to[1]) * 9) : 16); one.face = Math.hypot(one.vx, one.vz) > 1.5 ? null : Math.atan2(x - one.x, far - one.z); one.state = { face: 'grit' }; return; }
  const to = one == tapa ? [x * (1 - PRESS.block) + lado * 2.2, far * (1 - PRESS.block)] : plan.detras ? [x + plan.detras * 9.5, far - 1] : [-lado * 11.5, Math.min(11, far * 0.5)]; go(one, ...to, one == tapa ? 17 : 13); one.face = Math.hypot(one.vx, one.vz) > 2.5 ? null : Math.atan2(x - one.x, far - one.z); one.state = one == tapa ? { brace: 0.5, face: 'grit' } : { face: 'grit' };
};
const tapado = (plan) => { if (!game.vivo) return null; for (const one of crew()) { if (one.keeper || OURS.includes(one.name)) continue; const at = 1 - one.z / plan.from[2]; if (at < 0.12 || at > 0.94) continue; const [x, y] = flight(plan, at); if (y < PRESS.high && Math.abs(x - one.x) < PRESS.half) return { at, one }; } return null; };
const aside = () => crew().forEach((one, i) => {
  if (one == shooter() || one.keeper || one.name == phase.hero) return; if (game.vivo && !OURS.includes(one.name)) { marcan(one); return; } if (game.wall && game.wall.men.includes(one.name)) { one.vx = one.vz = 0; one.face = Math.atan2(ball.x - one.x, SHOT.far - one.z); one.state = { brace: 0.35, face: 'grit' }; return; } if (one.body.move && one.body.move.k == 'kick') { one.vx *= 0.92; one.vz *= 0.92; return; }
  if (!one.post) { const m = Math.sign(one.x - ball.x) || (i % 2 ? 1 : -1), deep = one.z > SHOT.far - 2; one.post = [m * clamp(Math.abs(one.x), 12.5 + (i % 3) * 2, 22), deep ? SHOT.far - 5 - (i % 3) * 3 : clamp(one.z, 9, SHOT.far - 6)]; }
  go(one, ...one.post, Math.hypot(one.x - ball.x, one.z - ball.z) < 9 ? 18 : 13); one.face = Math.hypot(one.vx, one.vz) < 1 ? Math.atan2(ball.x - one.x, ball.z - one.z) : null; one.state = {};
});
const trail = () => { if (eye.who && ball.z < 7) return; if (pixel) { for (let i = 0; i < 2; i++) world.puff(ball.x + (Math.random() - 0.5) * 0.5, ball.y + (Math.random() - 0.5) * 0.5, ball.z + 1 + Math.random() * 1.2, 0.42, { hex: ['#fff3a0', '#ffd21f', '#ff9a1f', '#ff5a1f'][Math.floor(Math.random() * 4)], vy: 0.6, life: 0.24 }); } else if (Math.random() < 0.5) world.puff(ball.x, ball.y, ball.z, 0.3, { vy: 0, life: 0.45 }); };

function reset() {
  game.wall = game.vivo = null; if (ball.mesh) ball.mesh.scale.setScalar(1);   if (world.trophy) world.trophy.visible = false;
  const { arce, sosa, cabrera, muro, toledo, vega } = team; field('arce', 'sosa', 'cabrera', 'muro'); place(toledo, 0, 60); place(vega, 0, 1, 0); Object.assign(game, { giver: 'arce', taker: 'sosa', foe: 'toledo', back: 'arce', mate: 'sosa' }); SHOT.far = 34; place(arce, 0, 80, 0); place(sosa, 9, 64); place(cabrera, -3, 42, 0); place(muro, 0, 1.2, 0); Object.values(team).forEach((one) => { one.live = false; one.post = null; });
  Object.assign(ball, { x: 1.4, y: R, z: 82.2, vx: 0, vy: 0, vz: 0, free: false, netted: false, last: null }); world.calmNet(); world.happy = false; world.heat = 0; world.mode = 0; world.trace(null); world.target.visible = world.mark.visible = false; eye.who = null; wantTempo = tempo = 1; tape = null; name(); hush(); body.classList.remove('cine');
}

const live = () => {
  const { ball: b } = sim, { owner } = b, has = owner && !owner.gk ? owner.id : null;
  sim.men.forEach((man) => {
    const one = team[man.id], party = sim.party; Object.assign(one, { live: true, x: man.x, z: man.z, vx: man.vx, vz: man.vz, face: man.face, act: man.act });
    if (party) one.state = man.t == party.t && !man.gk && Math.hypot(man.vx, man.vz) < 4 ? { cheer: 1, lead: party.hero == man ? 1 : 0, face: 'joy' } : man.t == party.t ? { face: 'joy' } : { mood: 'sad' };
    else { const near = Math.hypot(man.x - b.x, man.z - b.z), way = Math.atan2(b.x - man.x, b.z - man.z) - man.face; one.state = { gaze: near < 4 ? 0 : clamp(Math.atan2(Math.sin(way), Math.cos(way)), -1.1, 1.1), alert: clamp(1.2 - near / 40, 0.2, 1), stun: man.stun > 0.2 && !man.act ? man.stun : 0, face: near < 9 ? 'grit' : null, brace: man.tell != null ? 1 : man.gk && Math.abs(b.z - man.z) < 34 ? 0.5 : 0 }; }
  });
  if (owner) dribble(team[owner.id], owner.gk ? 1.2 : 1.5); else { ball.free = false; Object.assign(ball, { x: b.x, y: b.y, z: b.z }); if (b.shot) { trail(); } }
  if (game.tagged != has && phase.name == 'juego') { game.tagged = has; if (has) name(has); else name(); }
  const lead = owner ? (owner.t ? 5 : -7) : 0, view = eye.track || (eye.track = { x: ball.x, z: ball.z }); view.x += (ball.x - view.x) * 0.1; view.z += (ball.z + lead - view.z) * 0.08; if (phase.name == 'lleva') { const at = owner && owner.t == 0 ? owner : b, all = [at, ...sim.side(0).filter((one) => !one.gk && one != at && Math.abs(one.z - at.z) < 34 && one.z < at.z + 9)], x = all.map((one) => one.x), x0 = Math.min(...x), x1 = Math.max(...x), near = clamp((x1 - x0 + 14) / reach(), wide ? (roomy() ? 1 : pixel ? 1.15 : 1.25) : 1.25, wide ? (roomy() ? 1.15 : pixel ? 1.35 : 1.5) : 1.6), half = reach() * near * 0.5 - (wide ? 14 : pixel ? 10 : 8.5); view.near = lerp(view.near || near, near, 0.04); const goal = clamp((x0 + x1) / 2, at.x - half, at.x + half); view.mid = clamp(lerp(view.mid ?? at.x, goal, 0.07), at.x - half - 1.5, at.x + half + 1.5); see(encuadra(tele(view.mid, clamp(view.z - (wide ? (pixel ? 13 : 3) : 6), pixel && wide ? 14 : 20, 86), view.near), at.x, at.z), 9); return; } view.near = null; view.mid = null; see(follow(view.x, view.z, phase.name == 'inicio' ? 1.15 : 1), 6);
};
const tied = () => !game.solo && !game.watch && game.us == game.them && !game.pens;
const TURNS = [['arce', 'sosa', 'luna', 'paz'], ['toledo', 'rios', 'ledesma', 'cabrera']];
function spot(kick) {
  if (!game.pens) { game.pens = { goals: [game.us, game.them], n: 0 }; game.us = game.them = 0; }
  const { pens } = game, mine = pens.n % 2 == 0, turn = Math.floor(pens.n / 2) % 4, foot = TURNS[mine ? 0 : 1][turn]; reset(); game.time = LAST; game.last = false; game.shownGoal = true; ball.last = null;
  if (mine) { game.taker = foot; game.giver = TURNS[0][(turn + 1) % 4]; SHOT.far = 17.5; field(foot, game.giver, 'muro'); place(team[foot], -3.4, 26); place(team[game.giver], 15, 46); Object.assign(ball, { x: 0, y: R, z: 17.5 }); see(aimView(0)); start('planta', { tee: 0, penal: true }); }
  else { game.foe = foot; game.back = TURNS[0][turn]; field(foot, 'vega', game.back); place(team[foot], 4, pixel ? 26.5 : 28.5); place(team.vega, 0, 0.9, 0); place(team[game.back], 17, 44); const one = team[foot]; one.face = Math.atan2(-one.x, 17.5 - one.z); one.body.face = one.body.group.rotation.y = one.face; Object.assign(ball, { x: 0, y: R, z: 17.5 }); see(pixel ? saveView() : stand(new T.Vector3(0, 2.9, 24))); start('remate', { penal: true }); }
  cut(); if (!pens.n) shout('Penales', 'blanco'); setTimeout(() => { if (game.pens && phase && /planta|tiro|remate/.test(phase.name)) hush(); }, 1100);
}
function tally5(tail) {
  const { pens } = game; pens.n++; const done = [Math.ceil(pens.n / 2), Math.floor(pens.n / 2)], left = done.map((n) => Math.max(0, 3 - n)), { us, them } = game, over = pens.n > 5 ? done[0] == done[1] && us != them : us > them + left[1] || them > us + left[0];
  if (over) start('fin', { ...tail, penal: true }); else spot();
}
const whistle = () => { sound.crowd(0.2, 2); wipe(() => (tied() ? spot() : start('fin', {}))); phase.step = () => { sim.tick(1 / 120); live(); }; };
const heard = (kind, { one, slide } = {}) => {
  const shows = phase && !lobby(), mine = one && one.t == 0; if (kind == 'pase' && shows) { sound.step(); if (pixel) world.ring(ball.x, ball.z, 0.7); else world.dust(ball.x, ball.z, 2, 0.4); }
  if (kind == 'robo' && shows && !game.watch && game.want == 'def' && one.t == 1 && phase.name == 'juego' && !phase.told) { phase.told = true; show(score() + say(TEXT.def)); phase.text = TEXT.def; phase.till = phase.min + 1.3; }
  if (kind == 'robo' || kind == 'cruce') { if (shows) sound.cut(); world.dust(one.x, one.z, pixel ? 3 : 8, 0.7); if (pixel) world.burst(ball.x, 0.9, ball.z, 0.6); if (mine && phase.name == 'juego') sound.crowd(0.08, 1); }
  if (kind == 'tiro' && shows) { sound.hit(); sound.zap(); world.dust(ball.x, ball.z, pixel ? 4 : 10, 0.8); if (pixel) world.ring(ball.x, ball.z, 1.2); }
  if (kind == 'ataja') { if (shows) { sound.hit(); sound.crowd(0.2, 1.5); shout('¡La sacó!', 'celeste'); } if (pixel) world.burst(ball.x, ball.y, ball.z, 1.2); }
  if (kind == 'afuera' && shows) shout('¡Afuera!', 'blanco');
  if (kind == 'gol') { world.net(ball.x * (one.t ? -1 : 1), ball.y, 2.4); if (pixel) world.party(ball.x, 2, one.t ? 102 : 2, 90); if (shows) { mine ? game.us++ : game.them++; shake = 0.4; sound.crowd(0.4, 3); shout(mine ? '¡Gooool!' : 'Gol de ellos', mine ? 'oro' : 'rojo'); const node = ui.querySelector('.score'); if (node) node.outerHTML = score(); } }
  if (kind == 'corner' && phase.name == 'juego' && !phase.gone) { phase.gone = true; wipe(() => open('corner')); }
};
const kick = (want, { from, id, t = 0, spots } = {}) => { sim = new Partido(SIDES, { on: heard }); if (from) sim.restart(from, id); else sim.kickoff(t); if (spots) { Object.entries(spots).forEach(([who, [x, z]]) => { const man = sim.man(who); man.x = clamp(x, -PITCH.half + 2, PITCH.half - 2); man.z = clamp(z, 8, PITCH.long - 8); if (who == game.foe) man.stun = 0.7; }); sim.give(sim.man(id)); } sim.want = want; eye.track = null; game.tagged = null; sim.men.forEach((man) => place(team[man.id], man.x, man.z, man.face)); };

const row = () => (pixel ? 37 : 24), title = (text) => `<h2>${pixel ? wrap(text.toUpperCase(), 2).map((row) => px(row, { size: 2, tone: 'oro' })).join('') : text}</h2>`, wrap = (text, size) => text.split(' ').reduce((all, word) => { const next = all.length ? `${all[all.length - 1]} ${word}` : word; if (all.length && widthOf(next, size) * block() < Math.min(W * (wide ? 0.42 : 0.88), 560)) all[all.length - 1] = next; else all.push(word); return all; }, []);
const PHASES = {}, K = { extra: (...all) => extra(...all), door: (...all) => door(...all), guia: () => guia(), dribble, others: (t, not) => others(t, not), hard, live, libro, guardar, LAST, CAST, sign: (what) => (pixel ? stamp(ICONS[what], block()) : icon(what)), get sim() { return sim; }, top: (text) => top(text), viste: (slot, id) => { const one = (CAST[slot] = shownBody(starter(slot), slot, id)); team[slot].body.viste(one.look, telaOf(one, pixel), one.number); }, habil: (slot) => { const men = game.rapido && game.rapido.men; return men == 'cracks' || (men != 'flojos' && habil(starter(slot))); }, teeUp: (...all) => teeUp(...all), advance: (tail) => advance(tail), easeTempo: (v) => { wantTempo = v; }, $, row, title, wrap, ui, px, big, icon, stamp, show, main, round, dock, start, wipe, reset, hush, field, place, see, cut, seat, ball, game, sound, ICONS, block, PHASES, shout, enlist, buzz, calm, R, eye, begin: () => begin(), widthOf, get W() { return W; }, get H() { return H; }, trophy: (on) => trophy(on), paint: (own) => paint(own), roomy: () => roomy(), wantTempo: (v) => { wantTempo = tempo = v; }, dress: (slot) => swap(slot, shownBody(starter(slot), slot)), guest: (one) => swap('prueba', one), keyed: () => keyed, get team() { return team; }, get wide() { return wide; }, get pixel() { return pixel; }, get phase() { return phase; }, go, charge, swing, get aimView() { return aimView; }, project, mouthAt, SHOT, name, say, score, aside, coast, crew, over, shake: (v) => { shake = v; }, get world() { return world; }, get now() { return now; }, get clock() { return clock; }, tempo: (v) => { wantTempo = tempo = v; }, get busy() { return busy; }, set busy(on) { busy = on; } }, M = menus(K); Object.assign(K, { lineup: M.lineup, loading: M.loading, line: M.line }); const RED = duelo(K), CLUB = club(K, RED.kit); let llegado = null;
const lobby = () => !!phase && /^(inicio|modos|practica|miclub)$/.test(phase.name), going = () => libro.level > 1 || libro.round > 0 || libro.step > 0;
const LOBBY = {
    lead: 'arce',
    enter() { if (copia.choque && !copia.luego && this.back == null) { start('elige', { choque: true }); return; } if (this.soft) { this.draw(); see(this.view()); return; } Object.assign(game, { us: 0, them: 0, solo: null, flip: 1, min: 0, pens: null, watch: false, duelo: null, rapido: null }); reset(); paint(true); this.draw(); if (RED.red.listo) RED.aviso().then((on) => { if (on && phase == this && !this.gone) { this.calls = true; this.draw(); } }); if (pixel) { kick(null); sim.auto = true; field(...SIDES.flat().map(([id]) => id)); live(); eye.want = { ...eye.want }; } else see(this.view()); cut(); },
    fit() { const node = ui.querySelector('.dock'); this.low = node ? H - node.getBoundingClientRect().top + 30 : 200; const logo = ui.querySelector('.logo'); this.roof = logo ? logo.getBoundingClientRect().bottom + 6 : 84; },
    view() { if (pixel) return eye.want; const short = wide && H < 481, low = short ? 26 : wide ? H * 0.2 : this.low || 200, top = short ? 34 : wide ? H * 0.1 : this.roof || 84, f = Math.min((15 * (H - low - top)) / 6.3, W * (wide ? 1 : 2.1)), x = wide ? (-W * (short ? 0.36 : 0.22) * 15) / f : 0, y = (15 * (H / 2 - low)) / f; return { at: new T.Vector3(x, 3.6, 95), look: new T.Vector3(x, y, 80), fov: (Math.atan(H / 2 / f) * 360) / Math.PI, blur: 0.7, focus: new T.Vector3(0, 4, 80) }; },
    step(dt) { if (pixel) { sim.tick(dt * 1.25); live(); return; } keep(); const { arce, sosa, cabrera } = team; arce.face = wide ? -0.2 : 0; arce.state = { face: clock % 5 > 3.4 ? 'joy' : 'smile', gaze: Math.sin(clock * 0.8) * 0.3 }; sosa.face = Math.PI * 0.1; cabrera.face = 0; see(this.view()); },
    press(what) {
      if (this.gone) return; sound.wake(); sound.pop(); const next = { jugar: 'modos', practica: 'practica', club: 'miclub', vuelve: this.back }[what]; this.gone = true;
      if (next) { start(next, { soft: true, calls: this.calls }); if (keyed) { const node = ui.querySelector('.gold,.picks button,.main'); if (node) node.focus({ preventScroll: true }); } return; }
      sound.crowd(0.07, 3); wipe(() => (/historia|sigue/.test(what) ? start(libro.seen.cuento ? 'copa' : 'cuento') : /^(equipo|estadio|vestuario)$/.test(what) ? start(what, { from: 'miclub' }) : /online|rapido|dia|trae|guarda/.test(what) ? start(what) : begin(what)));
    },
    key(code) { if (code == 'Enter' || code == 'Space') this.press(this.yes); if (code == 'Escape' && this.back) this.press('vuelve'); },
};
Object.assign(PHASES, M, RED.phases, CLUB, {
  inicio: { ...LOBBY, yes: 'jugar', draw() { const sub = going() ? `Nivel ${libro.level}, ${nombre(libro.level)}` : 'Hoy se gana', next = going() ? regreso() : ''; show(`<div class="logo" role="heading" aria-level="1" aria-label="Bola Fútbol">${pixel ? (wide ? big('Bola Fútbol', 'oro', 5) : `<span class="marca">${big('Bola', 'oro', 4)}${big('Fútbol', 'oro', 4)}</span>`) + px(sub.toUpperCase(), { lean: false, deep: 1, size: wide ? 2 : 1 }) + (next && px(next.toUpperCase(), { lean: false, deep: 1, size: wide && H > 480 ? 2 : 1 })) : `<span class="marca"><b>Bola</b><b>Fútbol</b></span><u>${sub}</u>${next && `<u>${next}</u>`}`}</div>${dock('jugar', 'play', 'Jugar', '', `<div class="go">${going() ? extra('sigue', 'Seguir Historia') : ''}${extra('club', 'Mi club', M.canGrow() || M.canBuild())}${going() || !RED.red.listo ? '' : extra('trae', 'Traer mi club')}</div>`)}`); this.fit(); } },
  modos: { ...LOBBY, yes: 'historia', back: 'inicio', draw() { const foes = rivalOf(libro.level, libro.step); show(`${top('Jugar')}<div class="dock doors">${door('historia', 'copa', 'Historia', { gold: true, sub: libro.seen.cuento ? `Contra ${foes.name}` : 'Empezá acá' })}${door('rapido', 'rapidos', 'Partido rápido')}${libro.seen.cuento ? door('dia', 'dia', 'Partido del día', { sub: libro.dia && libro.dia.key == hoy() ? `${libro.dia.us} a ${libro.dia.them}` : `Contra ${rivalOf(delDia().level, delDia().step).name}` }) : ''}${RED.red.listo ? door('online', 'mundo', 'Online', { news: this.calls }) : ''}${door('practica', 'practica', 'Práctica')}</div>`); this.fit(); } },
  miclub: { ...LOBBY, yes: 'equipo', back: 'inicio', draw() { show(M.hub()); this.fit(); } },
  practica: { ...LOBBY, yes: 'remate', back: 'modos', draw() { show(`${top('Práctica')}<div class="dock">${picks()}</div>`); this.fit(); } },

  largada: {
    enter() {
      const { pick } = this, was = pick.dia ? null : game.rapido && game.rival.key, one = pick.dia ? pick : { ...amistoso(was), ...pick, pick }; if (one.sede < 0) one.sede = Math.floor(Math.random() * 5); game.rapido = one; hush(); const foes = rivalOf(one.level, one.step), go = () => { begin(); shout(rival().name); };
      if (game.rival.key == foes.key && game.rival.vs == libro.remera) { paint(); go(); } else M.loading((tell) => enlist(foes, tell)).then(go);
    },
    step() {},
  },

  juego: {
    enter() { hush(); field(...SIDES.flat().map(([id]) => id)); this.lead = null; game.shown = null; this.min = 0; name(); const { watch } = game; show(score() + (watch ? `<div class="speeds" role="group" aria-label="Velocidad">${[1, 2, 4].map((n) => `<button data-do="x${n}" aria-pressed="${game.speed == n}" aria-label="Velocidad ${n}">${pixel ? px(`x${n}`, { lean: false, rim: false, deep: 0, tone: game.speed == n ? 'tinta' : 'blanco' }) : `${n}×`}</button>`).join('')}</div>` : say(this.text))); tempo = Math.max(tempo, 1); },
    step(dt, real) {
      wantTempo = (pixel ? 1.45 : 1.3) * (game.watch ? game.speed : 1); this.min += real; if (this.min > (this.till || 1.5) && this.text) { this.text = null; const node = ui.querySelector('.say'); if (node) node.remove(); } sim.want = game.watch ? null : game.want; sim.auto = !!game.watch; sim.brio = (game.rapido && NIVEL[game.rapido.men] && NIVEL[game.rapido.men].brio) || 1; sim.fast = game.watch ? 1 : 0.96 + hard('quita') * 0.12; sim.tick(dt); live();
      if (game.watch) { game.time += real * game.speed; if (game.time >= LAST && !sim.party && !sim.ball.shot) whistle(); return; }
      if (!game.solo) { game.time = Math.min(LAST, game.time + real); if (game.time >= LAST && (!game.last || this.min > 9)) { whistle(); return; } }
      const { ball: b } = sim, { owner } = b, late = this.min > 2.4; if (game.want == 'def' && !game.solo && !this.gone && (game.contra || 0) < 2 && owner && owner.t == 0 && !owner.gk && !owner.wind && owner.held > 0.3 && this.min > 0.6 && owner.z < 90 && owner.z > 12) { game.contra = (game.contra || 0) + 1; game.list.unshift(game.next); game.next = 'carrera'; game.want = 'atk'; shout('¡Contra!', 'oro'); start('lleva'); return; }
      if (this.min > 4 && !this.gone && game.want) this.hurry(owner); if (this.min > (/libre|penal/.test(game.next) ? 8 : 6) && !this.gone && game.want && ((!b.shot && !b.dead) || this.min > 8)) { if (game.want == 'def') this.danger(sim.near(sim.side(1).filter((one) => !one.gk), b)[0]); else { this.gone = true; wipe(() => (game.solo ? flow({ from: 'robo', id: 'sosa' }) : open('corner'))); } return; }
      if (game.want == 'atk' && owner && owner.t == 0 && !owner.gk && !owner.wind && owner.held > 0.2 && this.min > (/libre|penal/.test(game.next) ? 1.2 : 0.5) && owner.z < (/libre|penal/.test(game.next) && !late ? 68 : 90) && owner.z > 12) { if (!/libre|penal/.test(game.next)) { start('lleva'); return; } const [rough, reach] = sim.near(sim.side(1).filter((man) => !man.gk), owner); if (/libre|penal/.test(game.next) && !this.gone && ((owner.z > (game.next == 'penal' ? 62 : 48) && reach < 5) || this.min > 6)) { this.gone = true; const dx = owner.x - rough.x, dz = owner.z - rough.z, d = Math.hypot(dx, dz) || 1; Object.assign(rough, { act: { k: 'slide', left: 0.8 }, face: Math.atan2(dx, dz), vx: (dx / d) * 15, vz: (dz / d) * 15 }); owner.stun = 1.2; owner.wind = null; sound.whistle(); shout(game.next == 'penal' ? '¡Penal!' : '¡Falta!', 'blanco'); const { next: part } = game; setTimeout(() => phase == this && wipe(() => open(part, { taker: owner.id })), calm ? 0 : 620); return; } }
      if (game.want == 'def' && owner && owner.t == 1 && !owner.gk && owner.held > 0.15 && this.min > 1.2 && owner.z > (late ? 14 : game.next == 'remate' ? 62 : 54)) this.danger(owner);
    },
    hurry(owner) {
      const need = game.want == 'def' ? 1 : 0; if (this.pushed > this.min) return; if (owner && owner.t == need && !owner.gk) { if (need == 0 && game.want == 'corner' && !owner.wind) { this.pushed = this.min + 2; sim.shoot(owner, true); } return; }
      const { ball: b } = sim; if (b.shot || b.corner || b.dead) return; const [man, far] = sim.near(sim.side(need).filter((one) => !one.gk), owner || b); man.goal = { x: b.x, z: b.z }; if (far > 5.5 && this.min < 6) { man.x += (b.x - man.x) * 0.02; man.z += (b.z - man.z) * 0.02; return; } this.pushed = this.min + 1.5; if (owner) { owner.wind = null; owner.stun = 0.5; } sim.give(man); heard('robo', { one: man });
    },
    danger(owner) { if (this.gone) return; this.gone = true; const { next: part } = game, near = sim.near(sim.side(0).filter((one) => !one.gk), owner)[0]; wipe(() => open(part, { foe: owner.id, back: near.id })); },
    press(what) { if (/^x\d/.test(what)) { game.speed = +what[1]; sound.pop(); const { min } = this; start('juego', { min }); } },
    key(code) { if (game.watch && /Digit[124]/.test(code)) this.press(`x${code[5]}`); },
  },

  lleva: lleva(K),

  planta: {
    down(x, y) { this.path = [[x, y]]; }, move(x, y) { if (this.path) this.path.push([x, y]); }, up() { this.path = null; }, cancel() { this.path = null; },
    enter() { this.lead = shooter().name; show(score()); shooter().state = { face: 'grit', coil: 0 }; tape = []; this.spot = { x: this.tee, z: SHOT.far }; game.flank = sideOf(shooter(), this.spot); this.face = lineTo(shooter(), this.spot, game.flank); },
    step(dt) { const sosa = shooter(), { far } = SHOT, x = this.tee; keep(); aside(); const near = charge(sosa, this.spot, this.face, 15.5, dt, game.flank > 0); see(aimView(x), 5); if (near || clock > 2.2) { Object.assign(ball, { x, y: R, z: far }); hush(); start('tiro', { face: this.face, early: finger != null && this.path }); game.flip = x > 0 ? 1 : -1; } },
  },

  tiro: {
    enter() { name(); this.lead = shooter().name; this.x = ball.x; this.aim = [0, 2.6]; this.path = this.early || []; this.lean = !game.drawn || Math.random() < 0.5 ? game.flip : -game.flip; this.phase = game.drawn ? 0.3 + Math.random() * 1.2 : 0.6; this.read = 0; swing(shooter(), { x: this.x, z: SHOT.far }, { hold: HELD, left: game.flank > 0 }); this.begin = now; this.lost = guia() ? 0 : 1e9; this.guide = guia(); sound.crowd(0.05, 4); show(score() + say(game.wall && !libro.seen.libre ? 'Por arriba de la barrera' : !guia() ? '' : 'Arrastrá la pelota al arco') + '<div class="hand"></div>'); if (game.wall) libro.seen.libre = true; this.hand = ui.querySelector('.hand'); },
    step(dt, real) {
      if (this.robada) { this.robada += dt; coast(...crew()); if (this.robada > 0.85 && !this.gone) { this.gone = true; advance({ kind: 'robada', mine: true, why: 'quite', foe: this.ladron }); } return; }
      this.apura(real); const { muro } = team, sosa = shooter(), { far, sway } = SHOT, drawn = this.keys || this.hint(); aside(); Object.assign(ball, { x: this.x, y: R, z: far, free: false });
      const { move: m } = sosa.body, loaded = m && m.t > HELD - 0.05; this.full = loaded && m.t >= HELD - 0.001; wantTempo = loaded ? 0.22 : 1; sosa.vx = sosa.vz = 0; sosa.face = this.face; this.coil = lerp(this.coil || 0, drawn ? 1 : 0.35 + Math.sin(now * 2.2) * 0.15, 1 - Math.exp(-0.016 * 8)); sosa.state = { face: 'grit', coil: this.coil * (pixel ? 0.5 : 1), open: drawn ? clamp((this.keys ? this.aim[0] : drawn[0]) / -8, -1, 1) : 0 };
      this.read = drawn ? (this.keys ? 0.25 : Math.min(0.85, this.read + dt * (0.3 + Math.min(1, hard('atk', game.taker)) * 0.65))) : Math.max(0, this.read - dt * 2);
      const free = Math.sin((now - this.begin) * (1.05 + hard('atk', game.taker) * 0.7) + this.phase) * Math.max(1.2, sway - hard('atk', game.taker) * 1.9) * this.lean, want = lerp(free, drawn ? clamp(this.keys ? this.aim[0] : drawn[0], -7, 7) : 0, this.read);
      muro.vx = clamp((want - muro.x) * 9, -9, 9) / tempo; muro.vz = (0.9 - muro.z) * 4; muro.face = 0; muro.state = { brace: 1, alert: 1 }; see(aimView(this.x), 6);
    },
    apura(real) {
      const { plan } = game.vivo || {}; if (!plan || !plan.viene || guia()) return; const most = (this.keys || calm ? 1.6 : 1) * clamp(5.4 - hard('atk', game.taker) * 1.6, 3, 5.4); this.pasa = (this.pasa || 0) + real; this.apuro = clamp(this.pasa / most, 0.001, 1); const { viene } = plan, eye1 = ui.querySelector('.ojo');
      if (this.apuro > 0.68 && !eye1) { ui.insertAdjacentHTML('beforeend', '<div class="ojo">!</div>'); sound.tone(520, 380, 0.08, 0.1); } if (eye1) { const [a, b] = project(viene.x, 7.6, viene.z); eye1.style.transform = `translate(${a}px,${b}px) translate(-50%,-50%)`; }
      if (this.apuro < 1 || Math.hypot(viene.x - this.x, viene.z - SHOT.far) > PRESS.touch) return; this.robada = 0.001; this.ladron = viene.name; this.path = []; this.keys = false; world.trace(null); world.target.visible = false; viene.act = { k: 'slide', left: 0.8 }; viene.settled = false; shooter().act = null; Object.assign(ball, { free: true, vx: -plan.llega * 13, vy: 3, vz: 7 }); wantTempo = tempo = 1; shout('¡Te la sacó!', 'rojo'); sound.crowd(0.1, 1.2); buzz(40); show(score());
    },
    late(t) {
      if (this.robada) return; const hint = this.path.length > 1 && this.hint(), plan = this.plan() || (hint && this.make([clamp(hint[0], -14, 14), clamp(hint[1], R, 7)], 0)), on = plan && Math.abs(plan.to[0]) < 40 && (this.guide || this.keys);
      if (on) { world.trace(Array.from({ length: 24 }, (_, i) => flight(plan, (i + 1.2) / 25)), (i, n) => lerp(0.16, 0.3, i / n)); const good = Math.abs(plan.to[0]) < GOAL.half && plan.to[1] < GOAL.high; world.target.visible = true; world.target.position.set(plan.to[0], plan.to[1], 0.7); world.target.children[1].material.color.set(good ? '#ffcf1f' : '#ff4b3a'); world.target.scale.setScalar(calm ? 1 : 1 + Math.sin(t * 9) * 0.08); }
      else { world.trace(null); world.target.visible = false; }
      const idle = !this.path.length && !this.keys; if (idle && !this.guide && !this.helped && !this.nudge && t > 5) { this.nudge = true; ui.insertAdjacentHTML('beforeend', say('Arrastrá la pelota al arco')); } this.hand.style.visibility = idle && t > 0.35 + this.lost ? '' : 'hidden';
      if (idle) { const k = calm ? 0.6 : (t % 1.8) / 1.25, u = ease(0, 1, k), a = project(this.x, R, SHOT.far), b = project(-5.4 * this.lean, 4.6, 0); this.hand.style.transform = `translate(${lerp(a[0], b[0], u) - Math.sin(u * Math.PI) * W * 0.06}px,${lerp(a[1], b[1], u)}px)`; this.hand.style.opacity = calm ? 1 : k > 1 ? 0 : 1 - ease(0.85, 1, k); }
    },
    plan() {
      if (this.keys) return this.make(this.aim, 0);
      if (this.path.length < 3) return null;
      const [ax, ay] = this.path[0], [bx, by] = this.path[this.path.length - 1], long = Math.hypot(bx - ax, by - ay), floor = project(0, 0, 0)[1];
      if (ay - by < 36) return null; if (by > floor + 30) { const [x, y] = this.hint(); return this.make([clamp(x, -14, 14), clamp(y, R, 7)], 0); }
      let far = 0; this.path.forEach(([x, y]) => { const off = ((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / long; if (Math.abs(off) > Math.abs(far)) far = off; });
      const bend = Math.abs(far) < long * 0.05 ? 0 : clamp((far / long) * 20, -5.4, 5.4), [x, y] = mouthAt(bx, by); return this.make([clamp(x, -14, 14), clamp(y, R, 12)], -bend);
    },
    hint() { if (this.path.length < 3) return null; const [ax, ay] = this.path[0], [bx, by] = this.path[this.path.length - 1]; if (ay - by < 36) return null; const y = Math.min(by, project(0, 2, 0)[1]), k = (ay - y) / (ay - by); return mouthAt(ax + (bx - ax) * k, y); },
    make(to, bend) { return { from: [this.x, R, SHOT.far], to: [...to], bend, arc: game.wall ? 3.4 : 0.7 + SHOT.far * 0.022 }; },
    down(x, y) { if (this.robada) return; this.keys = false; this.path = y > project(0, 0, 0)[1] + 30 ? [[x, y]] : []; if (!this.path.length) this.help(); },
    help(short) { this.lost = 0; clock = 0.36; this.helped = true; show(score() + say(short ? 'Más largo, hasta el arco' : 'Arrastrá desde la pelota') + '<div class="hand"></div>'); this.hand = ui.querySelector('.hand'); },
    move(x, y) { if (!this.path.length) return; const [lx, ly] = this.path[this.path.length - 1]; if (Math.hypot(x - lx, y - ly) > 4) this.path.push([x, y]); },
    up() { const plan = this.plan(), { path } = this, tried = path.length, short = tried > 1 && Math.hypot(path[tried - 1][0] - path[0][0], path[tried - 1][1] - path[0][1]) > 12; this.path = []; if (plan) this.fire(plan); else if (tried) this.help(short); },
    cancel() { this.path = []; },
    key(code) {
      const step = { ArrowLeft: [-0.85, 0], ArrowRight: [0.85, 0], ArrowUp: [0, 0.7], ArrowDown: [0, -0.7] }[code];
      if (step) { this.keys = true; this.aim = [clamp(this.aim[0] + step[0], -10, 10), clamp(this.aim[1] + step[1], 0.7, 8.4)]; }
      if ((code == 'Enter' || code == 'Space') && this.keys) this.fire(this.plan());
    },
    fire(plan) {
      if (this.robada) return;
      game.drawn = true; libro.seen.tiros = (libro.seen.tiros || 0) + 1; guardar();
      const { kind, side, keep: keepX } = judge(plan, SHOT.reach - 0.2 - (game.pens ? Math.max(0, game.pens.n - 5) * 0.5 : 0) + Math.min(1.7, hard('atk', game.taker) * 1.35) - (SHOT.far < 18 ? 0.7 : 0) + (game.wall || SHOT.far < 18 ? 0 : clamp((SHOT.far - 29) * 0.08, -0.5, 0.6)) - (game.vivo && game.vivo.plan && game.vivo.plan.tapa ? 1.15 : 0));
      tally.shots++; world.target.visible = false; world.trace(null); buzz(10); start('patada', { plan, keep: keepX, side, kind, read: this.read, face: this.face, coil: this.coil, open: clamp(plan.to[0] / -8, -1, 1) });
    },
  },

  patada: {
    enter() { const sosa = shooter(), { move: m } = sosa.body; name(); show(score()); sosa.act.hold = null; this.w = WIND - (m ? m.t : 0); wantTempo = tempo = 1; this.real = 0; sound.wind(300, 900, 0.08, 0.2, 0.4); },
    step(dt, real) {
      aside(); const { muro } = team, sosa = shooter(); muro.vx *= 0.8; muro.vz = 0; muro.face = 0; sosa.face = this.face; sosa.state = { face: 'grit', coil: this.coil * (pixel ? 0.5 : 1), open: this.open }; see(aimView(this.plan.from[0]), 6);
      if (pixel && !calm && clock > this.w - 0.09 && !this.over && (this.real > 0 || game.last || !game.smashed || (Math.abs(this.plan.to[0]) > 5.4 && Math.abs(this.plan.to[0]) < GOAL.half))) { game.smashed = true;
        const p = sosa.body.group.position; if (smash(this, real, sosa, { at: new T.Vector3(p.x - 9, 2.2, p.z - 7.5), look: new T.Vector3(p.x + 0.3, 3.1, p.z - 0.4), fov: wide ? 36 : 62 })) { see(aimView(this.plan.from[0]), 6); clock = this.w; }
      }
      if (clock >= this.w) { if (!this.boom) { sound.hit(); buzz(40); } sound.zap(); shake = 0.3; world.dust(ball.x, ball.z, pixel ? 6 : 16, 0.9, [0, 3]); if (pixel) { world.ring(ball.x, ball.z, 1.6); world.burst(ball.x, 0.6, ball.z - 1, 0.55); } const { plan, keep: k, side, kind, read } = this; start('vuelo', { plan, keep: k, side, kind, read, hero: shooter().name, gk: 'muro', mine: true, time: SHOT.time, kick: tape.t }); }
    },
  },

  vuelo: {
    enter() { this.s = 0; show(score()); world.heat = 0.4; },
    step(dt) {
      const { plan, kind, side, keep: k, time } = this, gk = team[this.gk], f0 = this.shot || aimView(plan.from[0]); if (this.shot) coast(...crew()); else aside(); team[this.hero].state = { face: 'shout' }; wantTempo = this.s > 0.55 && this.s < 0.97 ? 0.3 : 1; if (this.s > 0.55 && !this.slow) { this.slow = true; tempo = 0.34; }
      this.s = Math.min(1, this.s + dt / time); const [x, y, z] = flight(plan, this.s); Object.assign(ball, { x, y, z }); trail(); gk.vx = gk.vz = 0; gk.face = 0; gk.state = {};
      if (!gk.act && !/barrera|tapada/.test(kind) && !(game.duelo && !this.dive) && this.s > (this.shot ? 0.06 : 0.2)) {
        const [tx, ty] = plan.to, saved = kind == 'ataja', far = Math.abs(tx - k), gap = gk.barrio ? 2.6 : 1.9, short = saved ? [tx, ty, 0.75] : this.dive ? [k + side * Math.max(1.2, Math.abs(this.dive[0] - k)), clamp(this.dive[1], 0.8, 6.2), 0.75] : [k + side * clamp(far - gap, 1.2, SHOT.reach + 1.2), clamp(ty - 0.5, 0.8, 6.2), 0.75];
        gk.settled = false; gk.act = { k: 'dive', dx: side, dy: 0, at: time * (1 - this.s) * (saved ? 1 : 0.94), ok: saved, hit: short, past: saved ? null : [tx, ty, 0.6], face: 0 };
      }
      see(chaseView(f0, plan, this.s, k, x), 14); if (/barrera|tapada/.test(kind) && this.s >= plan.stop) { land(this); return; } if (this.s >= 1) land(this);
    },
  },

  final: {
    enter() { show(score() + say(this.kind == 'gol' && this.mine ? '' : this.note)); },
    step() { after(this); if (!pixel && this.mine && this.kind == 'gol' && clock > 0.75) { const { position: p } = team[this.hero].body.group; see({ at: new T.Vector3(p.x + (wide ? 2.4 : 1), 4.3, p.z + (wide ? 11 : 12.5)), look: new T.Vector3(p.x + (wide ? 0.8 : 0), 3.5, p.z), fov: wide ? 42 : 52, blur: 0.5, focus: p.clone().setY(3.6) }, 12); if (!this.faced) { this.faced = true; cut(); } } if (this.gk == 'vega' && !game.duelo) team.vega.body.watch = pixel ? null : world.camera.position; if (this.gk == 'vega' && !game.duelo) { if (pixel || clock < 0.3) see(pixel ? saveView() : beside(this.side), 5); else { const { position: p } = team.vega.body.group, w = Math.sign(p.x) || 1; see({ at: new T.Vector3(p.x - w * (wide ? 3.4 : 1.6), 3, 14.5), look: new T.Vector3(p.x + w * (wide ? 0.4 : 1.1), wide ? 2 : 2.6, 0.8), fov: wide ? 40 : 64, blur: 0.4, focus: new T.Vector3(p.x, 1.5, 0.9) }, 6); if (!this.faced) { this.faced = true; cut(); } } } const good = this.kind == (this.mine ? 'gol' : 'ataja'); if (clock > (this.kind == 'gol' ? (!pixel && this.mine ? 2.15 : 1.5) : 1.15) && !this.gone) { this.gone = true; const tail = carry(this); wipe(() => (game.duelo || calm || !tape || !good || this.gk == 'vega' || (game.shownGoal && !game.solo) ? advance(tail) : (game.shownGoal = true, start('replay', tail)))); } },
  },

  replay: {
    enter() { this.reel = tape; this.at = this.tackle ? 0 : this.mine ? Math.max(0, this.kick - 0.75) : Math.max(this.kick, tape[Math.min(tape.hit, tape.length - 1)].t - 0.6); body.classList.add('cine'); hush(); eye.who = null; show(`<p class="replay">${pixel ? `<i></i>${px('REPETICIÓN', { size: 2, deep: 2 })}` : 'Repetición'}</p><button class="skip" data-do="salta" aria-label="Saltar repetición"><i>${icon('salta')}</i></button>`); world.calmNet(); world.happy = false; this.shotAt = -1; sound.wind(200, 400, 0.05, 0.4, 3); },
    step() {},
    play(real) {
      const { reel, kick, mine } = this, hit = reel[Math.min(reel.hit, reel.length - 1)].t, end = Math.min(reel[reel.length - 1].t, hit + (this.tackle ? 0.95 : 1.35)), t = this.at, pace = t < kick - 0.12 ? 1 : t < kick + 0.12 ? 0.28 : t < hit - 0.2 ? 0.7 : t < hit + 0.3 ? 0.42 : 1; this.at += real * pace;
      while ((this.i || 0) < reel.length - 1 && reel[(this.i || 0) + 1].t <= this.at) this.i = (this.i || 0) + 1; const frame = reel[this.i || 0], next = reel[Math.min((this.i || 0) + 1, reel.length - 1)], mix = next.t > frame.t ? clamp((this.at - frame.t) / (next.t - frame.t), 0, 1) : 0;
      crew().forEach((one, n) => { thaw(one, frame.who[n].pose); one.body.group.position.lerpVectors(frame.who[n].at, next.who[n].at, mix); shadow(one); }); [ball.x, ball.y, ball.z] = frame.ball.map((v, i) => lerp(v, next.ball[i], mix)); ball.turn.copy(frame.turn).slerp(next.turn, mix); seat();
      if (t < kick && this.at >= kick) { sound.hit(); if (!this.shot) world.dust(ball.x, ball.z, pixel ? 6 : 18, 1, [0, 3]); if (pixel) world.burst(ball.x, this.shot ? ball.y : 0.9, ball.z, 0.7); }
      if (t < hit && this.at >= hit) { sound.hit(); world.happy = true; sound.crowd(0.25, 2.6); if (this.kind == 'gol') { world.net(this.x, ball.y, 2.6); pixel && world.party(0, 2, 1.5, 120); } else if (pixel) world.burst(ball.x, ball.y, ball.z, 1.4); }
      if (!this.tackle && this.at > kick + (this.shot ? 0.08 : 0) && this.at < hit) trail();
      const b = new T.Vector3(ball.x, ball.y, ball.z), p = team[this.hero].body.group.position, m = team[this.gk].body.group.position, scene = mine && this.at < kick + 0.1 ? 0 : 1, gone = this.at - kick, up = this.shot && !this.foot ? 4.4 : 0; let want;
      if (pixel) { const z = lerp(b.z, 0, 0.12); want = tele(b.x * 0.7 + (this.tackle ? 0 : 1), this.tackle ? b.z : z, this.tackle ? 0.55 : 0.62); }
      else if (this.tackle) { const x = (p.x + m.x) / 2, z = (p.z + m.z) / 2, w = this.side; want = { at: new T.Vector3(x + w * (wide ? 9 : 10.5), 2.4, z + 3.5), look: new T.Vector3(x + w * 0.6, wide ? 2.2 : 2.6, z), fov: wide ? 40 : 58, blur: 0.5, focus: new T.Vector3(x, 2, z) }; }
      else if (!scene) want = { at: new T.Vector3(up ? p.x - 7.4 - gone : p.x - 9.6 - gone * 0.6, 1.3 + up * 0.7, (up ? p.z : ball.z) - 5.2 + gone * 2), look: new T.Vector3(up ? p.x : lerp(p.x, clamp(ball.x, p.x - 2, p.x + 2), 0.4), (wide ? 2.6 : 3) + up * 0.75, (up ? p.z : ball.z) + 0.4), fov: wide ? 40 : 62, blur: 1, focus: new T.Vector3(p.x, 2, p.z) };
      else if (!mine) { const s = ease(kick, hit, this.at), w = Math.sign(this.x) || 1; want = { at: new T.Vector3(clamp(this.x, -7, 7) * 0.4 - w * 3.4, 2 + s * 0.5, 12.5 - s * 1.5), look: new T.Vector3(lerp(m.x, this.x, 0.35 + s * 0.35), lerp(3, 3.2, s), 0), fov: wide ? 42 : 70, blur: 0.4, focus: m.clone().setY(2) }; }
      else { const s = ease(kick, hit, this.at), away = Math.sign(m.x - this.x) || 1; want = { at: new T.Vector3(clamp(this.x, -7, 7) * 0.35 + away * 2.6, 2.4 + s * 0.8, -10.5), look: new T.Vector3(b.x * 1.12 - away * 0.2, lerp(2.6, clamp(b.y, 1, 7) * 0.7 + 1.1, s), lerp(12, 1, s)), fov: lerp(wide ? 34 : 50, wide ? 46 : 66, s), blur: 0.45, focus: this.at < hit ? b : m.clone().setY(2) }; }
      see(want, 9); if (scene != this.shotAt) { this.shotAt = scene; cut(); } if (this.at >= end) this.leave();
    },
    leave() { if (this.done) return; this.done = true; wipe(() => { body.classList.remove('cine'); advance(carry(this)); }); },
    press() { this.leave(); }, down() { this.leave(); }, key(code) { if (/Enter|Space|Escape/.test(code)) this.leave(); },
  },

  remate: {
    reel: true, get turned() { return pixel ? 1 : -1; },
    enter() { this.lead = game.foe; const side = Math.random() < 0.5 ? -1 : 1; this.x = ball.x; this.side = side; this.spot = { x: ball.x, z: ball.z }; this.flank = sideOf(foe(), this.spot); this.turn = lineTo(foe(), this.spot, this.flank); { const one = foe(), away = Math.atan2(this.spot.x - one.x, this.spot.z - one.z); one.vx = Math.sin(away) * 12; one.vz = Math.cos(away) * 12; Object.assign(ball, { x: one.x + Math.sin(away) * 1.7, z: one.z + Math.cos(away) * 1.7 }); } this.plan = { from: [this.spot.x, R, this.spot.z], to: [side * (4.6 + Math.random() * 2.2), 1 + Math.random() * 4.6], bend: -side * 1.6, arc: 1.3 }; this.s = 0; { const h = hard('save'); this.h = h; this.time = Math.max(0.5, 0.92 - h * 0.24); this.late0 = !this.penal && h > 0.3 && Math.random() < h * 0.5 ? 0.2 : 0; if (this.late0) this.plan.bend = -side * (3.6 + h * 1.6); } this.path = null; show(score() + say(this.second ? `Quedás vos, ${CAST.vega.name}` : `Atajás vos, ${CAST.vega.name}`)); if (pixel) name('vega'); },
    step(dt) {
      const { vega } = team, toledo = foe(), arce = back(), w = WIND; if (this.wound) { toledo.vx = toledo.vz = 0; toledo.face = this.turn; } else if (charge(toledo, this.spot, this.turn, pixel ? 10.5 : 14.5, dt, this.flank > 0) || clock > 2) this.near = true; coast(arce); toledo.state = { face: 'grit', coil: 1 }; arce.state = { alert: 0.6 };
      if (!vega.act) { vega.vx = clamp((Math.sin(now * 1.2) * 0.5 - vega.x) * 6, -4, 4); vega.vz = 0; vega.face = 0; vega.state = { brace: 0.5, alert: 1, face: 'grit' }; } else { vega.vx = vega.vz = 0; vega.face = 0; vega.state = {}; } this.crowd();
      if (this.near && !this.wound) { this.wound = true; this.at = clock; tape = []; Object.assign(ball, { x: this.spot.x, y: R, z: this.spot.z }); swing(toledo, this.spot, { left: this.flank > 0 }); sound.wind(300, 900, 0.08, 0.2, 0.4); show(score() + say('Deslizá hacia el aro')); }
      if (this.wound && clock > this.at + w && !this.hit) { this.hit = true; sound.hit(); sound.zap(); buzz(20); world.dust(ball.x, ball.z, pixel ? 6 : 16, 0.9, [0, 3]); if (pixel) { world.ring(ball.x, ball.z, 1.6); world.burst(ball.x, 0.6, ball.z - 1, 0.55); } tempo = 0.45; }
      if (!this.hit) { see(pixel ? saveView() : stand(new T.Vector3(this.x * 0.4, 2.9, 24)), 7); return; }
      this.s = Math.min(1, this.s + dt / this.time); wantTempo = this.out ? (!vega.act ? 1.15 : this.s > 0.72 ? 0.3 : 0.5) : Math.min(0.25 + this.h * 0.62, (this.time * (0.95 - Math.min(1.5, this.h) * 0.32 - this.late0)) / Math.max(0.29, 0.52 - this.h * 0.125)); const { plan, s } = this, [x, y, z] = flight(plan, s); Object.assign(ball, { x, y, z }); if (pixel || s < 0.6) trail(); if (this.want && !vega.act && s > 0.08 && this.time * (1 - s) < 0.5) this.dive();
      if (!this.out && ((this.want && s > 0.1) || s > 0.6)) { this.out = true; if (!pixel) { see(beside(this.want || this.side)); cut(); } }
      if (pixel) see(saveView(s), 6); else if (this.out) see(beside(this.want || this.side), 7); else see(stand(new T.Vector3(lerp(this.x * 0.4, x * 0.5, s), lerp(2.9, y, s * 0.5), 24)), 9);
      if (s >= 1) { world.target.visible = false; const { side, saved, time } = this; land({ plan, side, keep: vega.x, kind: saved ? 'ataja' : 'gol', note: saved ? '' : this.want ? (this.late0 ? 'La pelota dobló' : 'Era al otro palo') : 'Deslizá hacia el aro', hero: game.foe, gk: 'vega', mine: false, time, kick: 0.42 }); }
    },
    late() { const on = this.hit && !this.want && !this.out && this.s >= this.late0; world.target.visible = !!on; if (on && pixel) { const { plan } = this; world.target.position.set(plan.to[0], plan.to[1], 0.7); world.target.quaternion.identity(); world.target.children[1].material.color.set('#ffcf1f'); world.target.scale.setScalar(calm ? 1.5 : 1.5 + Math.sin(now * 12) * 0.14); } else if (on) { const { side, plan } = this, far = 9; world.target.position.copy(ahead(W / 2 - side * W * (wide ? 0.27 : 0.34), H * (0.56 - (plan.to[1] / 7.2) * 0.24), far)); world.target.quaternion.copy(world.camera.quaternion); world.target.children[1].material.color.set('#ffcf1f'); world.target.scale.setScalar((calm ? 0.62 : 0.62 + Math.sin(now * 12) * 0.06) * (wide ? 0.8 : 1)); } },
    crowd() { crew().forEach((one, i) => { if (one.keeper || one == foe() || one == back()) return; one.face = Math.atan2(ball.x - one.x, ball.z - one.z); one.state = { alert: 0.7 }; const to = one.post || (one.post = [one.x, one.z]); go(one, to[0] + Math.sin(now * 1.1 + i) * 0.8, to[1], 5); }); },
    dive() {
      const { vega } = team, { want, side, plan, s, time } = this, [tx, ty] = plan.to, left = time * (1 - s); if (left < 0.03) return; this.saved = want == side; vega.settled = false; sound.cut();
      vega.act = { k: 'dive', dx: want, dy: 0, at: this.saved ? left : left * 0.9, ok: this.saved, hit: this.saved ? [tx, ty, 0.75] : [vega.x + want * 4.6, clamp(ty, 1, 4), 0.75], past: this.saved ? null : [tx, ty, 0.6], face: 0 };
    },
    choose(side) { if (!this.wound) { if (!this.soon) { this.soon = true; show(score() + say('Esperá a que patee')); } return; } if (this.want || this.s > 0.95 - this.h * 0.32) return; this.want = side; buzz(10); show(score()); },
    down(x, y) { this.path = [x, y]; }, move(x) { if (this.path && Math.abs(x - this.path[0]) > 26) this.choose(this.turned * Math.sign(x - this.path[0])); },
    up() { if (this.path && !this.want) this.choose((this.path[0] > W / 2 ? 1 : -1) * this.turned); this.path = null; }, cancel() { this.path = null; },
    key(code) { if (code == 'ArrowLeft') this.choose(-this.turned); if (code == 'ArrowRight') this.choose(this.turned); },
  },

  quita: {
    reel: true, turned: -1, reach: 7,
    enter() { this.lead = game.foe; this.side = Math.random() < 0.5 ? -1 : 1; this.h = hard('quita'); this.pace = 11.2 + this.h * 4.6; const trick = rival() && traitOf(rival()) == 'amagan' && !game.solo; this.fakes = Math.random() < this.h * 0.7 + (trick ? 0.25 : 0) - 0.12 ? (this.h > 0.75 && Math.random() < 0.4 ? 2 : 1) : 0; show(score() + say(`Se viene ${CAST[game.foe].name}. Vas con ${CAST[game.back].name}`)); if (pixel) name(game.back); },
    early() { return (ball.z - back().z - this.reach) / this.pace; },
    step(dt) {
      const { vega } = team, toledo = foe(), arce = back(), { side, pace } = this; vega.vx = Math.sin(now) * 0.8; vega.vz = 0; vega.face = 0; vega.state = { brace: 0.6, alert: 1 };
      if (this.want == null) {
        const gap = ball.z - arce.z; toledo.vz = lerp(toledo.vz, -pace, 0.09); toledo.state = { face: 'grit' }; arce.vx = arce.vz = 0; arce.face = 0; arce.state = { brace: 0.5, alert: 1, face: 'grit' };
        if (!this.asked) { toledo.vx = Math.sin(clock * 5) * 2.4 - toledo.x * 0.8; dribble(toledo, 1.6); if (gap < 17) { this.asked = true; wantTempo = 0.5 + this.h * 0.16; sound.pop(); name(); this.ask = game.slid ? 'Aros juntos: deslizá' : 'Aros juntos: deslizá a la pelota'; this.ready = false; show(score() + say(this.ask)); } }
        else { if (this.fakes && gap < Math.max((this.fakes > 1 ? 15 : 12.9) - this.h * 2, this.reach + pace * wantTempo * 0.36)) { this.fakes--; this.side = -side; this.old = side; this.since = now; sound.step(); toledo.face = null; } toledo.vx = (arce.x + this.side * 1.7 - toledo.x) * (3.4 + this.h * 2); const k = 1 - Math.exp(-dt * 12); ball.x = lerp(ball.x, toledo.x + this.side * 1.15, k); ball.z = toledo.z - 1.75; ball.y = R; }
        if (this.early() < -0.3) this.go(0);
      } else this.duel(dt);
      crew().forEach((one) => { if (one.keeper || one == toledo || one == arce) return; const mate = CAST[one.name].kit == CAST[game.foe].kit; one.vz = lerp(one.vz, -pace * (this.want == null ? (mate ? 1 : 1.04) : 0.5), 0.08); one.vx *= 0.9; one.state = { gaze: 0 }; });
      if (pixel) { const z = lerp(arce.z, ball.z, 0.45); see(over(lerp(arce.x, ball.x, 0.4), clamp(z, 30, 60), wide ? 62 : 34), 7); return; }
      if (this.want != null && this.t > 0.05) { const chase = this.won ? 0.5 : lerp(0.55, 1, ease(0.12, 0.5, this.t)), x = lerp(arce.x, toledo.x, chase), z = lerp(arce.z, toledo.z, chase) - (this.lost ? 1.5 : 0), w = this.side, { x: hx } = ball; see({ at: new T.Vector3(x + w * (wide ? 11 : 13), 2.7, z + 4.5), look: new T.Vector3(lerp(x, hx, 0.25), wide ? 2.3 : 2.8, z), fov: wide ? 42 : 58, blur: 0.35, focus: new T.Vector3(x, 2, z) }, this.won ? 9 : 16); if (!this.out) { this.out = true; cut(); tempo = 0.4; } return; }
      const low = this.want ? ease(0, 0.24, this.t) : 0, look = this.hit ? new T.Vector3(lerp(toledo.x, ball.x, 0.35), 2, lerp(toledo.z, ball.z, 0.35) + 2) : new T.Vector3(lerp(toledo.x, ball.x, 0.5), lerp(2.9, 1.4, low), toledo.z + 2); if (this.lost) look.z = Math.max(look.z, arce.z + 3);
      see(eyes(arce, look, { up: lerp(0.62, 0.9, low), back: -0.25 * low, fov: wide ? 54 : 74, roll: this.want && !this.hit ? this.want * 0.1 : 0 }), this.want == null ? 8 : 12);
    },
    late() { const on = this.asked && this.want == null; cue(on && new T.Vector3(ball.x, ball.y, ball.z), on ? this.early() * 1.1 : 0, (game.slid ? 0.11 * Math.max(0.55, 1.35 - this.h * 0.7) : 0.17) * 1.1); },
    go(side) {
      if (!this.asked || this.want != null) return; const arce = back(), early = this.early(), easy = game.slid ? Math.max(0.55, 1.35 - this.h * 0.7) : 1.5, mark = side ? grade(early, 0.11 * easy, 0.26 * easy, 0.17 * easy) : 'tarde', right = side == this.side; game.slid = true; this.want = side; this.note = NOTE[mark]; this.why = side && !right ? 'lado' : mark; this.won = right && /justo|antes|despues/.test(mark); this.t = 0; this.met = 0.26; tape = []; tempo = wantTempo = 0.7; world.mark.visible = false; buzz(10); show(score()); sound.cut();
      if (side) { const to = this.won ? [ball.x + side * 0.2, ball.z - this.pace * this.met - 1.7] : [arce.x + side * 3, arce.z + 4]; arce.act = { k: 'slide' }; this.rush = [(to[0] - arce.x) / this.met, (to[1] - arce.z) / this.met]; arce.face = Math.atan2(...this.rush); arce.body.face = lerp(arce.body.face, arce.face, 0.6); }
    },
    duel(dt) {
      const toledo = foe(), arce = back(), { side, rush, won, met: when } = this; this.t += dt; const met = this.t > when;
      if (rush && this.hit && this.t > when + 0.3) arce.state = this.t > when + 0.55 ? { cheer: 1, lead: 1, face: 'joy' } : { face: 'joy' }; if (rush) { const k = met ? Math.exp(-(this.t - when) * 9) * 0.5 : 1; arce.vx = rush[0] * k; arce.vz = rush[1] * k; if (!this.hit || this.t < when + 0.3) arce.state = { face: 'grit' }; if (Math.random() < 0.6 && k > 0.2) world.dust(arce.x, arce.z + 1, 1, 0.6); }
      if (!won || !met) { toledo.vx = won ? 0 : (this.want ? -this.want : side) * 9; toledo.vz = -this.pace * (won ? 1 : 1.15); ball.x = lerp(ball.x, toledo.x + side * 1.15, 0.2); ball.z = toledo.z - 1.75; ball.y = R; if (!won) toledo.state = { face: 'joy' }; }
      if (won && met && !this.hit) { this.hit = true; tape.hit = tape.length; tempo = 0.2; wantTempo = 1; toledo.vx = -side * 5; toledo.vz = -6; Object.assign(ball, { free: true, vx: side * 5, vy: 8, vz: 13 }); sound.hit(); sound.crowd(0.25, 2); buzz(50); shake = 0.35; world.dust(ball.x, ball.z, pixel ? 7 : 18, 1); if (pixel) { world.burst(ball.x, 0.9, ball.z, 0.75); world.ring(ball.x, ball.z, 1.2); } this.fell = 1.1; shout('¡Qué quite!'); show(score()); world.happy = true; }
      if (this.hit) { this.fell -= dt; toledo.vx *= 0.95; toledo.vz *= 0.95; toledo.state = { stun: Math.max(0.3, this.fell), face: 'awe' }; }
      if (!won && this.t > 0.32 && !this.lost) { this.lost = true; shout('¡Se te fue!', 'rojo'); show(score() + say(this.why == 'lado' ? 'Era para el otro lado' : this.note)); sound.crowd(0.1, 1); }
      if (this.t > (won ? 1.45 : 0.95) && !this.gone) { this.gone = true; const tail = { kind: won ? 'quite' : 'pasa', mine: won, note: this.note, why: this.why }; wipe(() => (won || game.solo ? advance(tail) : open('remate', { second: true, foe: game.foe, back: others(0, [game.back])[0] }))); }
    },
    down(x, y) { this.path = [x, y]; }, move(x) { if (this.path && Math.abs(x - this.path[0]) > 26) this.go(-Math.sign(x - this.path[0])); },
    blind() { this.go(this.old && now - this.since < 0.38 ? this.old : this.side); },
    up() { if (this.path) this.blind(); this.path = null; }, cancel() { this.path = null; },
    key(code) { if (code == 'ArrowLeft') this.go(1); if (code == 'ArrowRight') this.go(-1); if (code == 'Enter' || code == 'Space') this.blind(); },
  },

  corner: {
    lead: 'sosa', reel: true, long: 1.5,
    enter() { this.h = hard('corner'); this.long = 1.55 - this.h * 0.35; this.tight = Math.max(0.85, 1.65 - this.h * 0.6); if (!libro.seen.corner) { this.long = 2.3; this.tight = 2.6; } this.u = 0; this.air = false; this.guide = (libro.seen.centros || 0) < 2; this.guard = game.corners && Math.random() < 0.5 ? 1.8 : -1.6; this.foot = game.corners++ % 2 == 0; this.spot = this.foot ? [1.2, 1.4, 11] : [0.5, 6.7, 10.4]; this.lead4 = this.foot ? 0.16 : 0.19; this.from = [ball.x, R, ball.z]; this.path = null; this.aim = [0, 2.4]; name('sosa'); show(score() + say(libro.seen.corner ? 'Córner' : 'Córner: arrastrá al arco')); team.sosa.act = { k: 'kick', w: 0.9, how: 'shot', power: 0.8, tee: { x: ball.x, y: ball.z } }; },
    view() { if (pixel) return far90(0.6, 13.5, { back: wide ? 27 : 26, high: wide ? 24 : 34, low: wide ? 0.82 : 0.66 }); return rig(0.6, 13.5, SHOT, { back: wide ? 19 : 16.5, high: wide ? 9 : 11.5, low: wide ? 0.88 : 0.71, far: 13.5, side: wide ? -2 : -3.4 }); },
    flag() { return tele(wide ? -21 : -20, wide ? 5 : 8, wide ? 0.72 : 0.9); },
    early() { return (1 - this.u) * this.long - this.lead4; },
    step(dt, real) {
      const { arce, sosa, cabrera, muro } = team, { long, spot, foot } = this; muro.vz = 0; muro.face = this.over ? 0 : -0.35; muro.state = { brace: 1, alert: 1 }; muro.vx = clamp((this.guard - muro.x) * 4, -4, 4); cabrera.state = { alert: 1 }; if (sosa.settled || clock > 1.6) coast(sosa); crew().forEach((one, i) => { if (one.keeper || one == arce || one == sosa || one == cabrera) return; one.face = Math.PI * 1.15; one.state = { alert: 1 }; const to = one.post || (one.post = [one.x, one.z]); go(one, to[0] + Math.sin(now * 1.4 + i * 2) * 1.1, to[1], 6); });
      if (!this.air) { arce.state = { face: 'grit' }; arce.face = Math.PI * 1.15; cabrera.face = Math.PI * 1.2; see(pixel ? this.flag() : { at: new T.Vector3(wide ? -20 : -22, 3.2, 9.5), look: new T.Vector3(-30, 2.9, -0.6), fov: wide ? 34 : 52, blur: 0.5, focus: new T.Vector3(-30, 3, -1) }, 5);
        if (clock > 0.9 && !this.sent) { this.sent = true; sound.hit(); sound.zap(); buzz(12); world.dust(ball.x, ball.z, pixel ? 5 : 10, 0.8); if (pixel) world.burst(ball.x, 0.7, ball.z, 0.4); }
        if (this.sent) { this.u += dt / long; this.fly(); if (this.u > 0.17) { this.air = true; this.u = 0.22; name(); this.ask = foot ? 'Apuntá y soltá con los aros juntos' : 'De cabeza: soltá con los aros juntos'; this.ready = false; show(score() + say(this.ask)); see(this.view()); cut(); } } return; }
      this.u += (dt / long) * (this.rate || 1); if (!this.over) wantTempo = this.mark || this.loose ? 0.85 : 0.6; const clean = this.mark && !this.miss;
      if (!this.mark) { arce.state = { face: 'grit' }; if (foot) go(arce, spot[0] - 2, spot[2] + 2.1, 10); else go(arce, 0.5, 11.2, 10); go(cabrera, -8.6, 9.4, 8); } else { arce.vx = arce.vz = 0; coast(cabrera); }
      if (!arce.act) arce.face = Math.PI + (this.mark && !foot ? -clamp(this.want[0], -8, 8) * 0.05 : foot ? 0 : 0.25); cabrera.face = Math.PI * 1.1; if (!this.loose) this.fly();
      if (clean) { const p = arce.body.group.position; if (pixel && !calm && this.mark == 'justo' && this.u > 1 - 0.05 / long && !this.over) { this.u = Math.min(this.u, 0.999); if (smash(this, real, arce, foot ? { at: new T.Vector3(p.x - 9, 2.2, p.z - 7.5), look: new T.Vector3(p.x + 0.3, 3.1, p.z - 0.4), fov: wide ? 36 : 62 } : { at: new T.Vector3(p.x - 7.5, 5.6, p.z - 7), look: new T.Vector3(p.x + 0.2, 6, p.z - 0.3), fov: wide ? 36 : 60 })) { this.u = 1; see(this.view()); } else { see(eye.want, 1.4); return; } } }
      see(this.view(), 6); if (this.u >= 1 && clean) { this.nod(); return; }
      if (this.u >= 1 && !this.loose) { this.loose = 0.001; Object.assign(ball, { free: true, vx: (spot[0] - this.from[0]) / long, vy: foot ? -4 : -12, vz: (spot[2] - this.from[2]) / long }); }
      if (this.loose) { this.loose += dt; if (this.loose > 0.34 && !this.said) { this.said = true; this.why = this.mark || 'tarde'; shout(this.mark ? '¡Le pifiaste!' : '¡Se te pasó!', 'rojo'); show(score() + say(this.mark ? NOTE[this.mark] : 'Soltá con los aros juntos')); sound.crowd(0.1, 1.2); } if (this.said) arce.state = { mood: 'sad' }; if (this.loose > 1.5 && !this.gone) { this.gone = true; wipe(() => advance({ kind: 'pifia', mine: true, why: this.why, foot })); } }
    },
    fly() {
      const k = Math.min(1, this.u), { spot, from, foot } = this, to = [...spot]; ball.free = false;
      if (foot) { const land = 0.82, hop = (k - land) / 0.225; ball.x = lerp(from[0], to[0], k); ball.z = lerp(from[2], to[2], k); ball.y = k < land ? R + 6.2 * 4 * (k / land) * (1 - k / land) : R + 1.4 * 4 * hop * (1 - hop); if (k > land && !this.bounced) { this.bounced = true; world.dust(ball.x, ball.z, pixel ? 3 : 8, 0.6); sound.step(); } return; }
      if (this.mark && !this.miss) { const skull = team.arce.body.bones.head.localToWorld(new T.Vector3(0, 0.75, 0.62)), near = ease(0.8, 0.98, k); [skull.x, skull.y, skull.z].forEach((v, i) => { to[i] = lerp(to[i], v, near); }); }
      ball.x = lerp(from[0], to[0], k); ball.y = lerp(from[1], to[1], k) + 5.5 * 4 * k * (1 - k); ball.z = lerp(from[2], to[2], k);
    },
    nod() {
      const [x, y] = this.want, { mark, foot } = this, to = mark == 'antes' ? [x * 1.12 + Math.sign(x) * 0.8, y + 1.7] : mark == 'despues' ? [x * 0.55, Math.max(0.7, y * 0.6)] : [x, y], plan = { from: [ball.x, ball.y, ball.z], to, bend: 0, arc: 0.15 }, { kind, side, keep } = judge(plan, (mark == 'justo' ? 3.8 : 5.8) + this.h * 1.8); tally.shots++; world.trace(null); world.target.visible = world.mark.visible = false; if (!this.boom) { sound.hit(); buzz(40); } sound.zap(); shake = 0.3; if (foot) world.dust(ball.x, ball.z, pixel ? 5 : 12, 0.8, [0, 3]); if (pixel) world.burst(ball.x, ball.y, ball.z, 0.8); team.muro.settled = false;
      start('vuelo', { plan, kind, side, keep, hero: 'arce', gk: 'muro', mine: true, time: mark == 'justo' ? 0.44 : 0.56, shot: this.view(), foot, note: mark == 'justo' ? '' : NOTE[mark], kick: (tape && tape.t) || 0.19 });
    },
    aimAt() { if (this.want) return this.want; if (this.keys) return this.aim; if (!this.path || !this.path[1]) return null; const [ax, ay] = this.path[0], [bx, by] = this.path[1], floor = project(0, 1.6, 0)[1], up = ay - by; let to = mouthAt(bx, by); if (by > floor) to = up > 24 ? mouthAt(ax + ((bx - ax) * (ay - floor)) / up, floor) : [to[0], 1.2]; return [clamp(to[0], -12, 12), clamp(to[1], 0.6, 11)]; },
    late() {
      const aim = this.air && !this.over && !this.loose && !this.miss && this.aimAt(); world.target.visible = !!aim && (this.guide || !!this.keys); if (aim) { const good = Math.abs(aim[0]) < GOAL.half && aim[1] < GOAL.high; world.target.position.set(aim[0], aim[1], 0.7); world.target.quaternion.identity(); world.target.children[1].material.color.set(good ? '#ffcf1f' : '#ff4b3a'); world.target.scale.setScalar(1.15); }
      const on = this.air && !this.mark && !this.loose; cue(on && new T.Vector3(...this.spot), on ? this.early() * 1.1 : 0, 0.07 * 1.1 * this.tight);
    },
    hit(to) {
      if (!this.air || this.mark || this.loose > 0.3) return; const { arce } = team, early = this.early(), left = (1 - this.u) * this.long; this.mark = grade(early, 0.07 * this.tight, 0.18 * this.tight, 0.1 * this.tight); this.miss = /temprano|tarde/.test(this.mark); if (!this.miss && !libro.seen.corner) { libro.seen.corner = true; guardar(); } this.want = to; libro.seen.centros = (libro.seen.centros || 0) + 1; guardar(); this.lead = 'arce'; buzz(10); show(score() + (this.miss ? say(NOTE[this.mark]) : '')); tape = []; world.mark.visible = false;
      if (this.foot) { const w = this.miss ? 0.16 : clamp(left, 0.07, 0.16); arce.settled = false; arce.vx = arce.vz = 0; arce.face = Math.PI; arce.act = { k: 'kick', w, how: 'shot', power: 1, tee: { x: this.spot[0], y: this.spot[2] } }; if (!this.miss) this.rate = left / w; }
      else { arce.state = { leap: 0.8, leapId: this, face: 'grit' }; if (!this.miss) this.rate = left / this.lead4; }
    },
    down(x, y) { if (this.air) this.path = [[x, y], null]; }, move(x, y) { if (this.path && Math.hypot(x - this.path[0][0], y - this.path[0][1]) > 14) this.path[1] = [x, y]; },
    up() { if (this.path) { if (!this.path[1]) this.path[1] = this.path[0]; const to = this.aimAt(); if (to) this.hit(to); } this.path = null; }, cancel() { this.path = null; },
    key(code) { const step = { ArrowLeft: [-1.7, 0], ArrowRight: [1.7, 0], ArrowUp: [0, 1.2], ArrowDown: [0, -1.2] }[code]; if (step && this.air) { this.keys = true; this.aim = [clamp(this.aim[0] + step[0], -10, 10), clamp(this.aim[1] + step[1], 0.7, 8.4)]; } if (code == 'Enter' || code == 'Space') this.hit(this.aim); },
  },

  fin: {
    enter() {
      const { us, them, solo, facts, pens } = game, { kind, mine, read, hero } = this, even = us == them, plural = (n, one, many) => (n ? `${n} ${n > 1 ? many : one}` : '');
      const alone = { carrera: { tapada: ['¡La taparon!', 'Pateá al lado del defensor'], robada: ['Te la sacó', this.why == 'pase' ? 'Cortaron el pase' : 'Cambiá de lado cuando se tira'], gol: ['¡Golazo!', game.alone ? `Jugada de ${CAST[game.taker].name}` : `Pase de ${CAST[game.giver].name}, gol de ${CAST[game.taker].name}`], ataja: ['¡La sacó!', read > 0.4 ? 'Te leyó: arrastrá más rápido' : 'Buscá el palo libre'], palo: ['¡Al palo!', 'Por un pelo'], afuera: ['¡Afuera!', 'Terminá adentro del arco'] }, corner: { pifia: ['¡Le pifiaste!', { temprano: 'Te apuraste: esperá los aros juntos', tarde: 'Llegaste tarde: soltá con los aros juntos' }[this.why] || 'Soltá con los aros juntos'], gol: ['¡Golazo!', this.foot ? `Centro de ${CAST.sosa.name}, volea de ${CAST.arce.name}` : `Centro de ${CAST.sosa.name}, cabezazo de ${CAST.arce.name}`], ataja: ['¡La sacó!', 'Buscá el palo libre'], palo: ['¡Al palo!', 'Por un pelo'], afuera: ['¡Afuera!', 'Terminá adentro del arco'] }, remate: { ataja: ['¡La sacaste!', `${CAST.vega.name} voló al palo justo`], gol: ['Gol de ellos', 'Deslizá hacia el aro'] }, libre: { gol: ['¡Golazo!', 'Por donde no llega nadie'], barrera: ['¡A la barrera!', 'Más alto o con comba'], ataja: ['¡La sacó!', 'Buscá el palo libre'], palo: ['¡Al palo!', 'Por un pelo'], afuera: ['¡Afuera!', 'Terminá adentro del arco'] }, quita: { quite: ['¡Es tuya!', this.note == NOTE.justo ? 'Justo a tiempo' : 'La punteaste a tiempo'], pasa: ['Se te fue', { temprano: 'Te apuraste: esperá los aros juntos', tarde: 'Llegaste tarde: deslizá con los aros juntos', lado: 'Era para el otro lado' }[this.why] || 'Deslizá con los aros juntos'] } };
      const cupTie = !solo && !game.watch && !game.rapido, home = us > them, foes = rival(), gain = cupTie ? settle(home, us, { key: foes.key, us, them }) : null, next = gain && proximo(); this.crown = !!gain && gain.cup; this.paid = !!gain; if (game.rapido && game.rapido.dia ) { libro.dia = { key: game.rapido.key, us, them, rival: foes.name, pens: !!pens }; guardar(); } if (cupTie) { own().played++; guardar(); setTimeout(ahead5, 600); }
      const line = [facts.gol ? plural(facts.gol, 'gol', 'goles') : '', plural(facts.ataja, 'atajada', 'atajadas'), plural(facts.quite, 'quite', 'quites')].filter(Boolean), told = pens ? `Empate ${pens.goals[0]} a ${pens.goals[1]}. Penales: ${us} a ${them}` : line.length ? line.join(', ') : home ? 'Sufrido, pero sirve' : 'La próxima sale';
      const [title, note] = solo ? alone[solo][kind] : this.crown ? ['¡Campeones!', `${foes.key == 'halcones' && gain.level > 1 ? 'Otra vez le ganamos' : 'Le ganamos'} a ${foes.name}`] : gain && gain.end == 'final' ? ['Se escapó', 'Arrancás con un triunfo'] : gain && gain.end == 'afuera' ? ['Perdimos', 'Tres derrotas. Arrancás de nuevo.'] : [home ? '¡Ganamos!' : even ? 'Empate' : 'Perdimos', gain && !home && foes.key == 'halcones' ? 'Otra vez Halcones. Hay que volver.' : told];
      const other = pixel ? 'potrero' : 'pixel', both = libro.potrero.played && libro.pixel.played; this.vote = cupTie && both && !libro.vote && !libro.seen.voto;
      hush(); body.classList.remove('cine'); world.calmNet(); world.trace(null); world.target.visible = world.mark.visible = false; world.mode = 0; wantTempo = tempo = 1; name(); const { arce, muro, vega } = team, sosa = team[game.taker], toledo = foe(), win = (this.win = solo ? mine : us > them); this.win = solo ? kind == 'gol' && solo != 'remate' || kind == 'quite' || (solo == 'remate' && kind == 'ataja') : us > them;
      const cast = solo == 'remate' ? (this.win ? [vega] : [toledo]) : solo == 'quita' ? [back()] : solo && kind == 'ataja' ? [muro] : solo == 'corner' ? (this.win ? [arce, sosa] : [arce]) : this.crown ? [arce, team.sosa, vega] : this.win ? (solo ? [sosa, passer()] : [team.sosa, arce, vega]) : solo ? [sosa] : [passer(), sosa]; this.star = cast[0]; this.cast = cast; this.joy = this.win || [toledo, muro].includes(cast[0]); world.happy = this.win; field(...cast.map((one) => one.name));
      cast.forEach((one, i) => place(one, [0, 3.6, -3.7][i], row() - i * 1.6, 0)); Object.assign(ball, { x: 1.9, y: R, z: row() + 2, free: false, last: null }); seat();
      show(`${score()}<div class="end" role="status">${pixel ? big(title, this.win ? 'oro' : 'blanco', 5) : `<b>${title}</b>`}<span class="told">${note.split('|').map((line) => (pixel ? rows(line.toUpperCase()).map((row) => px(row, { lean: false, deep: 1, size: wide ? 2 : 1 })).join('') : `<em>${line}</em>`)).join('')}${gain ? `<div class="purse gain" aria-label="Ganaste ${gain.coins} monedas"><i class="coin"></i>${pixel ? px(`+${gain.coins}`, { lean: false, rim: false, deep: 0, tone: 'oro' }) : `<b>+${gain.coins}</b>`}</div>${gain.puso ? `<span class="puso">${M.line(`${gain.puso} de ${gain.marca}`)}</span>` : ''}${next ? `<span class="falta">${M.line(next.left ? `Faltan ${next.left} para ${next.what}` : `Alcanza para ${next.what}`)}</span>` : ''}` : ''}</span></div>${solo || game.watch ? dock('otra', 'again', 'Otra vez', round('casa', 'casa', 'Volver al inicio'), solo ? picks() : '') : game.rapido && game.rapido.dia ? dock('comparte', 'mandar', 'Compartir', round('casa', 'casa', 'Volver al inicio')) : game.rapido ? dock(us > them ? 'rapido' : 'otra', us > them ? 'play' : 'again', us > them ? 'Otro rival' : 'Otra vez', round('casa', 'casa', 'Volver al inicio')) : dock('sigue', 'play', 'Seguir', (next && next.obra ? round('estadio', 'estadio', 'Estadio', !next.left) : round('equipo', 'plantel', 'Tu equipo', M.canGrow())) + round('casa', 'casa', 'Volver al inicio'), libro[other].played ? '' : extra('otro', `Probalo en ${LOOKS[other]}`))}`); if (this.crown) { trophy(true); world.party(0, 6, row(), 120); } see(this.view()); cut();
    },
    view() { if (pixel) { const { z } = this.star, alone = this.cast.length < 2, near = this.solo ? (wide ? 0.34 : 0.32) : alone ? (wide ? 0.3 : 0.24) : wide ? 0.42 : 0.4; const shot = tele(wide ? (alone ? 0 : 1) : alone ? 0.4 : 0.6, z - (this.solo ? 3.4 : alone ? 2.2 : wide ? 1 : H < 621 ? 4.6 : 3.4), wide ? near * 1.15 : near); if (wide) { const off = -62 * near * 1.15 * 0.25; [shot.at, shot.look].forEach((v) => { v.x += Math.cos(0.42) * off; v.z += Math.sin(0.42) * off; }); } return shot; } const { z } = this.star, many = this.cast.length, short = wide && H < 481, small = !wide && H < 621, low = short ? 92 : wide ? H * 0.24 : small ? 128 : 186, top = short ? 20 : wide ? H * 0.12 : small ? (this.paid ? 246 : 200) : this.paid ? 276 : 250, f = Math.min((16 * (H - low - Math.min(top, H * 0.44))) / 6.6, W * (wide ? 0.95 : many > 2 ? 1.35 : 1.7)), x = (many == 2 ? 1.8 : 0) - (wide ? (W * 0.24 * 16) / f : 0); return { at: new T.Vector3(x - 0.8, 3.4, z + 16), look: new T.Vector3(x, (16 * (H / 2 - low)) / f, z), fov: (Math.atan(H / 2 / f) * 360) / Math.PI, blur: 0.7, focus: new T.Vector3(0, 4, z) }; },
    step() { this.cast.forEach((one, i) => { one.face = this.joy ? 0 : 0.1 - i * 0.3; one.body.holds = !!this.crown && !i; one.state = this.joy ? { cheer: 1, lead: i || this.crown ? 0 : 1, face: 'joy' } : game.solo || game.us < game.them ? { mood: 'sad' } : { face: 'calm' }; }); if (this.crown) lift(this.star); see(this.view(), 3); },
    press(what) { if (!this.gone) { this.gone = true; sound.pop(); if (what == 'comparte') { this.gone = false; M.manda(this, M.parte()); return; } if (what == 'otro') { mount(pixel ? 'potrero' : 'pixel'); return; } const { cast, star } = this; wipe(() => (this.vote && what != 'casa' ? start('voto', { cast, star }) : what == 'casa' ? start('inicio') : what == 'rapido' ? start('largada', { pick: game.rapido.pick }) : what == 'sigue' ? start('copa') : /^(equipo|estadio)$/.test(what) ? start(what, { from: 'copa' }) : begin(MINUTE[what] != null ? what : game.watch ? 'mirar' : game.solo))); } },
    key(code) { if (code == 'Enter' || code == 'Space') this.press(ui.querySelector('.main').dataset.do); if (code == 'Escape') this.press('casa'); },
  },
});
const lift = (one) => { const hand = one.body.bones.foreR.localToWorld(new T.Vector3(0, -0.98, 0)); world.trophy.scale.setScalar(0.85); world.trophy.position.set(hand.x, hand.y - 0.35, hand.z + 0.12); };
const trophy = (on) => { if (on && !world.trophy) world.scene.add((world.trophy = goblet())); if (!world.trophy) return; world.trophy.scale.setScalar(1); world.trophy.position.set(-1.9, 0, row() + 2.4); world.trophy.visible = on; };
const goblet = () => { const curve = [[0, 0], [0.62, 0], [0.62, 0.22], [0.24, 0.36], [0.16, 0.95], [0.34, 1.15], [0.72, 1.6], [0.86, 2.3], [0.74, 2.3], [0.6, 1.65], [0, 1.35]].map(([x, y]) => new T.Vector2(x, y)), gold = pixel ? new T.MeshLambertMaterial({ color: '#ffc21f', emissive: '#7a4a00', flatShading: true }) : sunlit(new T.MeshStandardMaterial({ color: '#e0a02c', roughness: 0.55 })) || new T.MeshStandardMaterial({ color: '#e0a02c', roughness: 0.55 }), group = new T.Group(), cup = new T.Mesh(new T.LatheGeometry(curve, pixel ? 10 : 28), gold); gold.side = T.DoubleSide; group.add(cup, ...[-1, 1].map((s) => { const ear = new T.Mesh(new T.TorusGeometry(0.42, 0.09, 8, 18), gold); ear.position.set(s * 0.92, 1.85, 0); return ear; })); group.children.forEach((one) => { one.castShadow = true; }); return group; };
const guia = () => (libro.seen.tiros || 0) < 2, kindNote = ({ kind, read, shot }) => (!guia() ? '' : kind == 'ataja' ? (shot ? 'Buscá el palo libre' : read > 0.4 ? 'Te leyó: arrastrá más rápido' : 'Buscá el palo libre') : kind == 'barrera' ? 'Más alto o con comba' : kind == 'tapada' ? 'Buscá al lado del defensor' : kind == 'afuera' ? 'Terminá adentro del arco' : kind == 'palo' ? 'Por un pelo' : '');
function judge(plan, reach) {
  const keep = team.muro.x, [x, y] = plan.to, { half, high } = GOAL, side = Math.sign(x - keep) || 1, gap = Math.abs(x - keep) + Math.max(0, y - 4.6) * 0.55, post = (Math.abs(Math.abs(x) - half - 0.1) < 0.42 && y < high + 0.3) || (Math.abs(y - high - 0.1) < 0.42 && Math.abs(x) < half + 0.3);
  const stop = tapado(plan); if (stop) { plan.stop = stop.at; return { side, keep, kind: 'tapada' }; }
  if (game.wall) { const { z: zone, men } = game.wall, at = 1 - zone / plan.from[2], [wx, wy] = flight(plan, at); plan.stop = at; if (wy < 5.3 && men.some((id) => Math.abs(team[id].x - wx) < 1.35)) return { side, keep, kind: 'barrera' }; }
  return { side, keep, kind: post ? 'palo' : Math.abs(x) > half || y > high ? 'afuera' : gap < reach - Math.abs(plan.bend) * 0.12 ? 'ataja' : 'gol' };
}
function smash(me, real, one, view) {
  me.real = (me.real || 0) + real; wantTempo = tempo = me.real < 0.34 ? 0.12 : 0; const first = !world.mode; world.strike(one.body.group, ball.mesh); world.mode = me.real < 0.34 ? 1 : 2; see(view, 1.4);
  if (first) { me.kept = [eye.at.clone(), eye.look.clone(), eye.fov]; cut(); sound.zap(); } if (world.mode == 2 && !me.boom) { me.boom = true; sound.hit(); buzz(40); }
  if (me.real <= 0.48) return false; me.over = true; world.mode = 0; wantTempo = tempo = 1; [eye.at, eye.look].forEach((v, i) => v.copy(me.kept[i])); eye.fov = me.kept[2]; return true;
}
const aimView = (x) => { const flank = game.flank || -1; if (pixel) return far90(x * 0.6, SHOT.far); const back = wide ? 20 : 21, mid = x + flank * (wide ? 3.6 : 0.8); return rig(mid, SHOT.far, { ...SHOT, size: wide ? 0.86 : 0.76 }, { back, high: (wide ? 8.4 : 9.6) + (game.wall || (game.duelo && wide) ? 3.4 : 0), low: wide ? 0.8 : 0.77, side: (mid * back) / SHOT.far - flank * 2.6 }); };
const carry = ({ kind, read, plan, x, hero, gk, mine, kick, shot, side, note, foot, why }) => ({ kind, read, plan, x: plan ? plan.to[0] : x, hero, gk, mine, kick, shot, side, note, foot, why });
const saveView = (s = 0) => rig(0, 26, { size: wide ? 1.05 : 0.86 }, { back: (wide ? 27 : 25) - s * 1.5, high: wide ? 24 : 34, low: roomy() ? 0.8 : wide ? 0.9 : 0.8 });
const others = (t, not) => SIDES[t].map(([id]) => id).filter((id) => !CAST[id].keeper && !not.includes(id));
const SET = {
  remate() { const { vega } = team, toledo = foe(), arce = back(), x = [3.2, -3.2, 0.4][Math.floor(Math.random() * 3)], [m1, m2] = others(0, [game.back]), [f1, f2] = others(1, [game.foe]); field(game.foe, 'vega', game.back, m1, m2, f1, f2); place(toledo, x + (x > 0 ? 1 : -1) * (pixel ? 4.5 : 7), pixel ? 34 : 38); place(vega, 0, 0.9, 0); place(arce, x > 0 ? -13 : 13, 24, 0); [[m1, 14, 17], [f1, 16.5, 21], [f2, -15, 14], [m2, -17.5, 19]].forEach(([id, a, z]) => place(team[id], a, z, 0)); arce.face = 0.5; toledo.face = Math.atan2(x - toledo.x, 26 - toledo.z); toledo.body.face = toledo.body.group.rotation.y = toledo.face; Object.assign(ball, { x, y: R, z: 26 }); see(pixel ? saveView() : stand(new T.Vector3(x * 0.4, 2.9, 24))); },
  quita() { const { vega } = team, toledo = foe(), arce = back(), [m1, m2] = others(0, [game.back]), [f1, f2] = others(1, [game.foe]); field(game.foe, 'vega', game.back, m1, m2, f1, f2); place(toledo, 0, 66); place(arce, 0, 36, 0); place(vega, 0, 1, 0); [[f1, -15, 62], [m1, -12, 67], [f2, 17, 69], [m2, 8, 78]].forEach(([id, a, z]) => place(team[id], a, z)); Object.assign(ball, { x: 0.7, y: R, z: 64 }); see(pixel ? over(0, 50, wide ? 62 : 34) : eyes(arce, new T.Vector3(0, 3, 60))); },
  corner() { const { arce, sosa, cabrera, muro, rios, luna, ledesma } = team; field('arce', 'sosa', 'cabrera', 'muro', 'rios', 'luna', 'ledesma'); Object.assign(ball, { x: -29.3, y: R, z: 0.9 }); place(sosa, -30.5, -2.3, 1.23); sosa.face = 1.23; place(arce, 2.4, 19, Math.PI); place(cabrera, -5, 15, Math.PI); place(muro, 0, 1, 0); place(rios, 9.5, 9); place(luna, 12, 12); place(ledesma, -11, 9); see(pixel ? PHASES.corner.flag() : { at: new T.Vector3(wide ? -20 : -22, 3.2, 9.5), look: new T.Vector3(-30, 2.9, -0.6), fov: wide ? 34 : 52, blur: 0.5, focus: new T.Vector3(-30, 3, -1) }); },
};
const freeKick = () => { const x = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 5), far = 26, men = ['cabrera', 'rios', 'toledo'], zone = far - 11, near = lerp(x, Math.sign(x) * 3.4, 0.42); SHOT.far = far; game.flip = x > 0 ? 1 : -1; game.wall = { men, z: zone }; return { x, near, zone, men, far }; };
Object.assign(SET, {
  libre(taker) { const { x, near, zone, men, far } = freeKick(), foot = taker && !CAST[taker].keeper ? taker : 'luna', giver = others(0, [foot])[0]; Object.assign(game, { taker: foot, giver }); field(foot, giver, 'muro', 'ledesma', ...men); place(team[foot], x + 5, far + 11); place(team[giver], x - 13, far + 3); place(team.ledesma, x > 0 ? -13 : 13, 14, 0); place(team.muro, x > 0 ? -1.6 : 1.6, 1, 0); men.forEach((id, i) => place(team[id], near + (i - 1) * 2.05, zone, 0)); Object.assign(ball, { x, y: R, z: far }); see(aimView(x)); return x; },
  penal(taker) { const foot = taker && !CAST[taker].keeper ? taker : 'arce', giver = others(0, [foot])[0]; Object.assign(game, { taker: foot, giver }); SHOT.far = 17.5; field(foot, giver, 'muro'); place(team[foot], -3.4, 26); place(team[giver], 15, 46); place(team.muro, 0, 0.9, 0); Object.assign(ball, { x: 0, y: R, z: 17.5 }); see(aimView(0)); return 0; },
});
const mix = (list, roll1 = Math.random) => list.map((one) => [roll1(), one]).sort((a, b) => a[0] - b[0]).map((one) => one[1]);
const rows = (text) => text.split(' ').reduce((all, word) => { const last = all[all.length - 1]; if (last && last.length + word.length < (text.length < 25 ? 25 : Math.min(24, text.length / 2 + 3))) all[all.length - 1] = `${last} ${word}`; else all.push(word); return all; }, []);
function open(name, { foe: who, back: own, taker, ...more } = {}) { game.flip = 1; reset(); if (who) game.foe = who; if (own) game.back = own; const tee = SET[name](taker); const { want } = eye; ball.last = null; if (/libre|penal/.test(name)) { start('planta', { tee, ...more }); hush(); } else start(name, more); phase.step(0.001, 0.001); see(want); cut(); }
const TEXT = { atk: 'Vamos al ataque', def: 'A defender', corner: 'Por la banda' };
function flow(from) {
  const left = LAST - game.time, { solo } = game; let part = solo || (left < 10 ? 'carrera' : game.list.shift() || 'carrera'); if (!solo && part == 'carrera' && !game.list.length && !game.pushed && game.us > game.them && left > 10) { game.pushed = true; part = 'remate'; } game.next = part; game.want = { carrera: 'atk', libre: 'atk', penal: 'atk', corner: 'corner', quita: 'def', remate: 'def' }[part] || null;
  const last = (game.last = !solo && left < 10); const flows = from && from.from == 'sigue'; if (flows) sim.want = game.want; else { reset(); kick(game.want, from); } live(); if (from && !flows) { eye.track = { x: ball.x, z: ball.z }; live(); } start('juego', { text: last ? 'Última jugada' : game.want == 'def' && sim.ball.owner && sim.ball.owner.t == 0 ? '' : game.want == 'atk' && sim.ball.owner && sim.ball.owner.t == 1 ? '' : game.want ? TEXT[game.want] : '' }); if (!flows) cut();
}
const teeUp = ({ id, x, z }) => { game.taker = id; team[id].body.receive(); sound.step(); SHOT.far = clamp(z - 6, 15, 40); crew().forEach((man) => { man.live = false; man.act = null; man.post = null; }); game.vivo = {}; start('planta', { tee: clamp(x * 0.8, -11, 11), lead: id }); };
const agenda = () => {
  const roll1 = game.rapido && game.rapido.dia ? tirada(game.rapido.seed) : Math.random, bonus = roll1(), first = libro.won || libro.round || libro.step || own().played; if (!first && !game.rapido) return ['carrera', 'quita', 'remate', 'corner'];
  const trait = traitOf(rival()), set = bonus < 0.42 ? 'corner' : bonus < 0.8 ? 'libre' : 'penal', theirs = { rapidos: 'quita', amagan: 'quita', arquero: set == 'corner' ? 'libre' : 'corner', pegan: 'remate' }[trait], open = roll1(), more = roll1() < 0.15 + hard('save') * 0.35 ? ['quita'] : [];
  const lead = open < 0.3 ? ['remate', 'carrera'] : open < 0.65 ? ['carrera'] : ['quita', 'carrera'], rest = [set, theirs, ...more, ...(lead.includes('remate') ? [] : ['remate']), ...(lead.includes('quita') || theirs == 'quita' ? [] : ['quita'])]; return [...lead, ...mix(rest, roll1)];
};
function begin(solo = null) { const watch = solo == 'mirar'; Object.assign(game, { us: 0, them: 0, time: MINUTE[solo] ? (MINUTE[solo] / 90) * LAST : 0, solo: watch ? null : solo, watch, pens: null, speed: 1, shownGoal: false, taught: false, list: agenda(), last: false, pushed: false, contra: 0, combo: false, facts: { gol: 0, ataja: 0, quite: 0, tiros: 0 } }); if (watch) { reset(); kick(null); live(); start('juego'); cut(); } else if (solo && solo != 'carrera') open(solo); else flow(solo ? { from: 'robo', id: 'sosa' } : undefined); }
function advance(tail) {
  if (game.duelo) { body.classList.remove('cine'); game.duelo.sigue(tail); return; }
  if (game.pens) { body.classList.remove('cine'); tally5(tail); return; } const { facts, solo } = game, { kind, mine } = tail; if (mine ? kind != 'ataja' : kind == 'ataja') if (facts[kind] != null) facts[kind]++; body.classList.remove('cine'); if (mine && /gol|ataja|palo|afuera|pifia|barrera/.test(kind)) facts.tiros++; if (!solo && (game.last || game.time >= LAST - 3)) { if (kind != 'gol' && kind != 'ataja' && !mine) game.last = true; game.time = LAST; } if (solo || game.time >= LAST) { if (tied()) spot(); else start('fin', tail); return; }
  const spots = kind == 'quite' && Object.fromEntries(crew().filter((one) => !one.keeper).map((one) => [one.name, [-one.x, PITCH.long - one.z]]));
  flow(kind == 'gol' ? { t: mine ? 1 : 0 } : kind == 'quite' ? { from: 'robo', id: game.back, spots } : kind == 'robada' ? { from: 'sigue' } : mine ? { from: 'saque', id: 'muro' } : { from: 'saque', id: 'vega' });
}
function land(d) {
  if (d.mine && !d.note) d.note = kindNote(d); const { plan, kind, side, mine, time } = d, [x, y] = plan.to, speed = plan.from[2] / time; wantTempo = 1; ball.free = true; ball.netted = false; const before = flight(plan, 0.96), vx = (x - before[0]) / (0.04 * time); if (tape) tape.hit = tape.length;
  const sparks = (hex) => { if (!mine) return; for (let i = 0; i < 6; i++) world.puff(x, y, 1, 0.5, { hex, vx: (Math.random() - 0.5) * 15, vy: (Math.random() - 0.5) * 15, vz: 3, life: 0.35 }); };
  if (kind == 'gol') { Object.assign(ball, { vx: vx * 0.3, vy: 1, vz: -speed * 0.7, netted: true, z: -0.8 }); world.net(x, y, 2.6); sound.hit(); shake = 0.6; if (mine) { game.us++; sound.crowd(0.4, 3.6); buzz([40, 40, 90]); world.happy = true; pixel && world.party(0, 2, 1.5, 120); tally.goals++; shout('¡Gooool!'); } else { game.them++; sound.crowd(0.1, 1.5); shout('Gol de ellos', 'rojo'); } }
  else if (kind == 'ataja') { const m = Math.abs(x) > 5 ? side : -side; Object.assign(ball, { vx: (Math.abs(x) > 5 ? 1 : 0.5) * side * 13, vy: 9, vz: 13 + (m == side ? 0 : 4) }); sound.hit(); shake = 0.5; sparks(pixel ? '#ffffff' : null); if (pixel) world.burst(x, y, ball.z, mine ? 1.4 : 0.34); buzz(60); if (mine) shout('¡La sacó!', 'celeste'); else { world.happy = true; sound.crowd(0.35, 3); shout('¡La sacaste!'); } }
  else if (/barrera|tapada/.test(kind)) { Object.assign(ball, { vx: (Math.random() - 0.5) * 10, vy: 7, vz: 15 }); sound.hit(); shake = 0.35; buzz(40); sound.crowd(0.12, 1.2); shout(kind == 'tapada' ? '¡La taparon!' : '¡A la barrera!', 'rojo'); }
  else if (kind == 'palo') { const over = y > GOAL.high - 0.5; Object.assign(ball, { vx: over ? vx * 0.4 : -Math.sign(x) * 7, vy: over ? 13 : 5, vz: speed * 0.38 }); sound.post(); shake = 0.6; buzz(50); sparks(pixel ? '#ffd21f' : '#d8c9a4'); if (pixel) world.burst(x, y, 0.6, 1.2); shout('¡Al palo!', 'fuego'); }
  else { Object.assign(ball, { vx, vy: (y - before[1]) / (0.04 * time) + 2, vz: -speed * 0.8 }); sound.crowd(0.12, 1.4); shout('¡Afuera!', 'rojo'); }
  start('final', carry(d));
}
function after({ kind, mine, hero, gk, shot }) {
  const one = team[hero], keeper = team[gk], corner = !!shot, mate = !mine ? null : corner ? team.sosa : passer(), scored = kind == 'gol';
  if (scored) { const far = !pixel && mine; if (far && !one.dash) one.dash = [one.x * 0.6, one.z + 13]; go(one, ...(far ? one.dash : [corner ? 1.2 : pixel ? 3 : 4.5, mine ? (corner ? 17.5 : 22) : 30]), far ? 10 : 14); one.face = null; one.state = { cheer: 1, lead: 1 }; if (mate) { go(mate, far ? one.x - 3.2 : -4, far ? one.z - 2.6 : corner ? 17 : 26, 14); mate.state = { cheer: 1 }; mate.face = null; } keeper.state = keeper.act ? {} : { mood: 'sad' }; if (corner) coast(team.cabrera); if (!mine) { coast(...crew().filter((other) => other != one && other != keeper)); back().state = { mood: 'sad' }; } else if (!corner) coast(...crew().filter((other) => other != one && other != keeper && other != mate)); return; }
  one.vx *= 0.9; one.vz *= 0.9; one.state = { mood: 'sad' }; keeper.vx = keeper.vz = 0; keeper.state = keeper.act ? { face: kind == 'ataja' ? 'grit' : 'awe' } : !mine ? { cheer: 1, face: 'joy' } : {}; if (mine && !corner && !game.vivo) aside(); else coast(...crew().filter((other) => other != one && other != keeper)); if (!mine) back().state = { cheer: 1 };
}

function tick(real) {
  if (later) { const go = later; later = null; go(); }
  now += real; veil(false); tempo += (wantTempo - tempo) * (1 - Math.exp(-real * (wantTempo < tempo ? 16 : 9))); let dt = real * tempo;
  if (phase.play) { phase.play(real); } else {
    clock += lobby() || phase.name == 'tiro' ? real : dt; phase.step(dt, real); dt = real * tempo; crew().forEach((one) => move(one, dt, real)); roll(dt);
    if (tape && (phase.reel || /planta|patada|vuelo|final/.test(phase.name) || (phase.name == 'tiro' && !phase.full)) && tape.length < 900) { const t = (tape.t = (tape.t ?? -dt) + dt); tape.push({ t, ball: [ball.x, ball.y, ball.z], turn: ball.turn.clone(), who: crew().map((one) => ({ pose: one.seen, at: one.body.group.position.clone() })) }); }
  }
  if (/planta|patada|vuelo|remate|quita|corner/.test(phase.name) && !game.solo) game.time = Math.min(LAST, game.time + dt); if (phase.name == 'final' && !game.solo && !game.pens && (game.last || game.time >= LAST - 3)) { game.time = Math.min(LAST, game.time + real * 11); if (game.time >= LAST && !phase.blown && clock > 0.7) { phase.blown = true; sound.whistle(); } } if (phase.name != 'inicio' && phase.name != 'fin') ticktock();
  film(real); veil(true); world.tick(real, now, { all: /juego|lleva/.test(phase.name), x: ball.x * 0.5, z: lobby() ? 78 : phase.star ? phase.star.z : clamp(ball.z - 5, 0, 80) }); if (phase.late) phase.late(clock); label();
}
function resize() { if (!world) return; W = innerWidth; H = innerHeight; wide = W > H; world.size(W, H); if (pixel && phase && drawn) { if (lobby() || /^(equipo|vestuario|rapido|sponsor)$/.test(phase.name)) phase.draw(); else body.style.setProperty('--zoom', block() / drawn); } if (phase && phase.view && !(pixel && phase.name == 'inicio') && phase.air !== false) { see(phase.view()); cut(); } }
const drawMute = () => { mute.innerHTML = icon(sound.on ? 'soundOn' : 'soundOff'); mute.setAttribute('aria-pressed', sound.on); mute.setAttribute('aria-label', sound.on ? 'Apagar sonido' : 'Prender sonido'); };
const drawLooks = () => { looks.innerHTML = Object.entries(LOOKS).map(([id, text]) => `<button data-look="${id}" aria-pressed="${pixel == (id == 'pixel')}">${pixel ? px(text.toUpperCase(), { lean: false, rim: false, deep: 0, tone: (id == 'pixel') == pixel ? 'tinta' : 'blanco' }) : text}</button>`).join(''); };

async function mount(look) {
  if (busy) return; busy = true; held = true; const load = $('#carga'); load.className = 'on'; const bar = load.querySelector('i'), pause = () => new Promise((done) => setTimeout(done, 30)), fill = (v) => { bar.style.transform = `scaleX(${v})`; return pause(); };
  await fill(0.05); if (world) { world.dispose(); const fresh = document.createElement('canvas'); fresh.id = 'lienzo'; canvas.replaceWith(fresh); canvas = fresh; }
  pixel = look == 'pixel'; LOOK.pixel = pixel; body.dataset.estilo = look; if (location.hash) history.replaceState(null, '', location.pathname + location.search); if (!pixel && !art) art = await Potrero.load(); await fill(0.25);
  delete CAST.prueba; game.rapido = null; game.rival = visten(libro.seen.cuento ? rivalOf(libro.level, libro.step) : rivalOf(1, 2)); Object.assign(CAST, rival().men, Object.fromEntries(OURS.map((slot) => [slot, shownBody(starter(slot), slot)])));
  world = pixel ? new Noche(canvas) : new Potrero(canvas, art); LOOK.earth = world.earth || null; Object.keys(team).forEach((id) => delete team[id]); let n = 0; const cooked = Object.fromEntries(Object.entries(CAST).map(([who, one]) => [who, hornear(one)])); for (const who of Object.keys(CAST)) { await cooked[who]; actor(who); await fill(0.3 + 0.065 * ++n); } ball.mesh = world.football(R); paint(); if (!libro.first) libro.first = look; libro.last = look; guardar();
  world.mark = cues(); world.scene.add(world.mark); world.pelota(pelota(libro.pelota)); ball.shade = world.shade(pixel ? 2 : 1.7); world.scene.add(ball.mesh); phase = null; resize(); const code = RED.red.listo && RED.invitado(); if (code) start('cita', { code }); else if (llegado) { const [where, data] = llegado; llegado = null; start(where, data); } else start('inicio'); drawLooks(); tick(0.016); world.draw();  await fill(1); load.className = ''; busy = false; held = pinned; ahead5();
}

let finger = null, pinned = false, keyed = false, paused = false;
const PLAY = /cruce|cruza|regate|juego|lleva|planta|tiro|patada|vuelo|final|replay|remate|quita|corner/, veil2 = $('#pausa'), stop = $('#alto');
let asking = false;
function pause(on) { if (on == (paused || asking) || (on && (busy || !PLAY.test(phase.name)))) return; asking = on; paused = on && !game.duelo; if (phase.cancel) phase.cancel(); finger = null; veil2.className = on ? 'on' : ''; veil2.innerHTML = on ? `${title(game.duelo ? '¿Te vas?' : 'Pausa')}${game.duelo ? `<p>${pixel ? px('PERDÉS EL PARTIDO', { lean: false, deep: 1 }) : 'Perdés el partido'}</p>` : ''}${main('sigue', 'play', 'Seguir')}<div class="go">${round('sonido', sound.on ? 'soundOn' : 'soundOff', sound.on ? 'Apagar sonido' : 'Prender sonido')}${round('sale', 'salir', 'Salir del partido')}</div>` : ''; if (on) veil2.querySelector('button').focus({ preventScroll: true }); }
veil2.addEventListener('click', (e) => { const one = e.target.closest('button'); if (!one) return; sound.pop(); if (one.dataset.do == 'sigue') pause(false); if (one.dataset.do == 'sonido') { sound.on = !sound.on; libro.sound = sound.on; guardar(); drawMute(); paused = asking = false; pause(true); } if (one.dataset.do == 'sale') { pause(false); era++; phase.gone = true; body.classList.remove('cine'); hush(); wipe(() => (game.duelo ? game.duelo.sale() : start(game.rapido ? 'modos' : game.solo || game.watch ? 'practica' : 'copa')), true); } });
stop.addEventListener('click', () => { sound.pop(); pause(true); });
addEventListener('visibilitychange', () => { if (document.hidden && !game.duelo) pause(true); });
addEventListener('keydown', () => { keyed = true; }, true); addEventListener('pointerdown', () => { keyed = false; }, true);
addEventListener('pointerdown', (e) => { if (busy || paused || asking || e.target.closest('input')) return; const node = e.target.closest('button'); if (finger != null) { if (phase.touch && e.pointerId != finger) phase.touch(e.clientX, e.clientY, node && node.dataset.do); return; } if (node && !(phase.touch && node.matches('.spot'))) return; finger = e.pointerId; if (phase.down) phase.down(e.clientX, e.clientY); });
addEventListener('pointermove', (e) => { if (e.pointerId == finger && phase.move) (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach((one) => phase.move(one.clientX, one.clientY)); });
addEventListener('pointerup', (e) => { if (e.pointerId != finger) return; finger = null; if (phase.move) phase.move(e.clientX, e.clientY); if (phase.up) phase.up(); });
const drop = (e) => { if (e && e.pointerId != null && e.pointerId != finger) return; finger = null; if (phase && phase.cancel) phase.cancel(); };
addEventListener('pointercancel', drop); addEventListener('blur', () => drop());
ui.addEventListener('click', (e) => { const button = e.target.closest('[data-do]'); if (button && !busy && phase.press) phase.press(button.dataset.do); });
looks.addEventListener('click', (e) => { const button = e.target.closest('[data-look]'); if (button && !busy && (button.dataset.look == 'pixel') != pixel) { sound.wake(); sound.pop(); mount(button.dataset.look); } });
mute.addEventListener('click', () => { sound.on = !sound.on; libro.sound = sound.on; guardar(); drawMute(); if (sound.on) { sound.wake(); sound.pop(); } });
addEventListener('keydown', (e) => { if (e.target.tagName == 'INPUT') return; if (e.repeat && /Enter|Space/.test(e.code)) { e.preventDefault(); return; } if ((e.code == 'KeyP' || e.code == 'Escape') && !busy && (paused || asking || PLAY.test(phase.name)) && phase.name != 'replay') { pause(!(paused || asking)); return; } if (paused || asking || busy || (e.repeat && !/^Arrow/.test(e.code)) || (e.target.closest && e.target.closest('button') && /Enter|Space/.test(e.code))) return; if (phase.key) phase.key(e.code); if (/^Arrow|Space|Enter/.test(e.code)) e.preventDefault(); });
addEventListener('keyup', (e) => { if (phase && phase.keyUp) phase.keyUp(e.code); });
addEventListener('resize', resize);

Promise.all([document.fonts.load('700 8px Silkscreen', 'REV¡'), document.fonts.load('700 20px Chapa', 'R')]).finally(async () => {
  const probe = RED.sondear(), key = llega(), quiet = () => !busy && lobby() && !phase.gone; if (RED.invitado()) await probe; else if (key && key != (libro.red && libro.red.key)) llegado = await traer(key).then((got) => ['elige', got], (error) => ['trae', { nota: error.code == 'club' ? 'Ese club no está' : 'Sin señal. Abrí el link de nuevo.' }]); else probe.then((on) => { if (on && quiet()) phase.draw(); }); probe.then(() => { vigilar(quiet); recuperar().then(async (got) => { if (!got) return; await hasta(quiet); if (!going()) wipe(() => start('elige', { ...got, vuelve: true })); }); mirar(quiet).then(async () => { if (!copia.choque) return; await hasta(quiet); if (copia.choque) wipe(() => start('elige', { choque: true })); }); }); sound.on = libro.sound !== false; stop.innerHTML = icon('pausa'); drawMute(); await mount(/pixel|potrero/.test(location.hash) ? location.hash.slice(1) : libro.last || (Math.random() < 0.5 ? 'pixel' : 'potrero'));
  let last = performance.now(), slow = 0.016, eased = last; const loop = (time) => { const real = Math.min(0.045, Math.max(0, (time - last) / 1000)); last = time; if (!held && !busy && !paused) { if (real < 0.045) slow += (real - slow) * 0.03; if (slow > 0.023 && time - eased > 2000 && !pixel && world.ratio > 0.8) { eased = time; world.ratio = Math.max(0.8, world.ratio - 0.3); world.size(W, H); } tick(real); world.draw(); if (!/inicio|modos|practica|voto|equipo|estadio|vestuario|sponsor|rapido|dia|miclub|copa|cuento|guarda|codigo|trae|elige|online|nombre|cita|sala|busca|clasico|tabla|finRed/.test(phase.name)) own().time += real; } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  window.JUGADA = { start: (...all) => start(...all), sim: () => sim, tick, mount, game, begin, draw: () => world.draw(), tally, SHOT, GOAL, ball, eye, project, team: () => team, world: () => world, busy: () => busy, asking: () => asking, duelo: () => RED.api, phase: () => phase, clock: () => clock, hold: (on) => { held = pinned = on; }, liga, libro, enlist, spot, open, hard, rivalOf, info: () => world.renderer.info.render };
});
