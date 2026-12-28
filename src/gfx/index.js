import { POSTER, RETRO, NIGHT, LINES } from './style.js';
import * as T from 'three';
import { photograph } from './fans.js';
import { W, H, G0, G1, LIFT, BAR, ROUND, clamp, lerp, calm, rim, glow, damp, heaven, dispose, clay } from './core.js';
import { Player } from './players.js';
import { juggle, strideOf } from './motion.js';
import { makeBall, ballHeight, BALLS } from './ball.js';
import { stadium, sky } from './stadium.js';
import { pitch, Ground, turfBlades, quiet } from './pitch.js';
import { dropFacades } from './town.js';
import { PLACES } from './places.js';
import { loaded } from './matter.js';
import { Marks } from './marks.js';
import { Zone, TONES } from '../../muneco/juego/zona.js';
import { phaseOf } from './keeper.js';
import { Cinema } from './cinema.js';
import { shotOf, setOf, trophy, ease } from './scenes.js';
import { Confetti, Smoke, Puffs, Shades, Bursts, Trail, veil, Motes } from './fx.js';

const ROUTES = [[G0 + 1.2, 1], [G0 + 1.2, 5], [G1 - 1.2, 1], [G1 - 1.2, 5]];
const BOARD = { tall: { across: 43, tilt: 0.98, fov: 30, lead: 10, span: [38, 64] }, wide: { high: 43, tilt: 0.92, fov: 26, lead: 7, span: [36, 66] } };
const FOV = 26, HIGH = 0.8, GOLD = '#ffd23f', riskTone = (risk, clean = GOLD) => (risk > 0.6 ? '#ff6b5e' : risk > 0.3 ? '#ff9a2e' : clean);
const smooth = (from, to, v) => { const t = clamp((v - from) / (to - from), 0, 1); return t * t * (3 - 2 * t); };
const touch = matchMedia('(pointer: coarse)').matches;

function lamps(place) {
  const group = new T.Group();
  const sun = new T.DirectionalLight(place.sun[0], place.sun[1]);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(touch ? 1536 : 2048);
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 44, bottom: -44, near: 10, far: 260 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 2.4;
  sun.layers.enable(1);
  sun.aim = new T.Vector3(...place.sun[2]).normalize();
  const halo = new T.DirectionalLight(place.rim, 0);
  halo.behind = new T.Vector3(-Math.sign(sun.aim.x) * 0.75, 0.62, -1);
  halo.ahead = new T.Vector3(-0.55, 0.5, sun.aim.z < 0 ? 1 : -1);
  halo.position.copy(halo.behind);
  group.halo = halo;
  group.add(sun, sun.target, halo);
  group.sun = sun;
  return group;
}

class Engine {
  constructor(describe) {
    this.describe = describe;
    const canvas = document.createElement('canvas');
    canvas.className = 'gl';
    canvas.setAttribute('aria-hidden', 'true');
    this.renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.autoClear = false;
    this.renderer.info.autoReset = false;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.setClearColor('#0b0a16');
    this.cinema = new Cinema(this.renderer);
    this.airs = new Map();
    this.canvas = canvas;
    document.documentElement.dataset.estilo = window.ESTILO || '';
    this.ratio = Math.min(devicePixelRatio || 1, 2);
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(FOV, 1.6, 1, 900);
    this.actors = new Map();
    this.ball = makeBall();
    this.marks = new Marks();
    this.confetti = new Confetti(touch ? 700 : 1300);
    this.smoke = new Smoke();
    this.motes = new Motes(touch ? 90 : 170);
    this.motes.mesh.visible = false;
    this.puffs = new Puffs();
    this.bursts = new Bursts();
    this.shades = new Shades();
    this.soil = new Ground(this.renderer, !touch);
    this.trophy = trophy();
    this.trophy.visible = false;
    this.bounce = { squash: 0, speed: 0, z: 0, vz: 0 };
    this.lane = { of: null, face: 0, s: 1.2, x: 0, v: 0 };
    this.drift = new T.Vector3();
    this.spin = new T.Vector3();
    this.push = new T.Vector3();
    this.hear = () => {};
    this.trail = new Trail();
    this.veil = veil();
    this.zone = new Zone();
    this.scene.add(this.ball, this.confetti.mesh, this.smoke.mesh, this.puffs.mesh, this.bursts.group, this.shades.mesh, this.trail.mesh, this.trophy);
    this.view = { x: 50, z: 32, dist: 90, tilt: 0.8, yaw: 0, y: 1 };
    this.clock = performance.now();
    this.slow = 0;
    this.flash = 0;
    this.hype = 0;
    this.still = null;
    loaded().then(() => { this.airs.clear(); if (this.place && this.match) { this.scene.environment = this.air(this.placeKey.split(',')[0]); this.shadowAt = null; } });
    canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; });
  }

  attach(target) {
    if (RETRO) this.ratio = LINES / Math.max(1, target.clientHeight || 2);
    if (this.canvas.nextSibling !== target) {
      target.parentNode.insertBefore(this.canvas, target);
      this.size = '';
    }
    const width = target.clientWidth || 2, height = target.clientHeight || 2, size = `${width}x${height}x${this.ratio}`;
    if (size !== this.size) {
      this.renderer.setPixelRatio(this.ratio);
      this.renderer.setSize(width, height, false);
      this.size = size;
    }
    this.width = width;
    this.height = height;
    this.cinema.resize(Math.round(width * this.ratio), Math.round(height * this.ratio));
  }

  air(id) {
    if (!this.airs.has(id)) {
      const place = PLACES[id], scene = new T.Scene(), maker = new T.PMREMGenerator(this.renderer), studio = id == 'studio';
      const dome = sky(studio ? { sky: ['#8fb4e8', '#ffe2bd', '#fff4dc'], land: '#8a6a50', stars: 0.3 } : place, id);
      dome.scale.setScalar(0.2);
      scene.add(dome);
      const card = (color, x, y, z, w, h) => { const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(3.2), side: T.DoubleSide })); mesh.position.set(x, y, z); mesh.lookAt(0, 0, 0); scene.add(mesh); };
      card(studio ? '#fff3dc' : place.sun[0], -20, 24, 14, 22, 14);
      card(studio ? '#bcd4ff' : place.rim, 24, 12, -20, 16, 20);
      if (!studio && place.stars > 0.3) card('#ffffff', 6, 34, 4, 30, 16);
      this.airs.set(id, maker.fromScene(scene, 0.03).texture);
      dispose(scene);
      maker.dispose();
    }
    return this.airs.get(id);
  }

  build(match) {
    const kit = match.T[0], key = [match.st.id, match.grass.toFixed(2), match.crowd.toFixed(1), kit.c1, kit.c2, kit.name].join();
    if (key === this.placeKey) return;
    if (this.place) { this.scene.remove(this.place.root, this.lights, this.blades); dispose(this.place.root); dispose(this.blades); dropFacades(); this.lights.sun.shadow.map?.dispose(); }
    photograph(this.renderer, this.describe, kit, this.air('studio'));
    this.place = stadium(match.st, match.grass, match.crowd, kit, !touch, this.soil.stamp);
    this.soil.wipe();
    this.puffs.list = [];
    this.blades = turfBlades(match.st.id, this.place.field.material.map, this.soil.stamp, touch ? 30000 : 95000, 0.14 + match.grass * 0.07, touch ? 4 : 7);
    this.scene.add(this.blades);
    this.blades.visible = !(POSTER || RETRO);
    if (POSTER) this.place.trees.visible = false;
    if (POSTER || RETRO) this.motes.mesh.visible = false;
    this.scene.environment = this.air(match.st.id);
    this.scene.environmentIntensity = this.place.place.air;
    this.lights = lamps(this.place.place);
    this.scene.fog = new T.Fog(this.place.place.fog, 46, 400);
    rim.value.set(this.place.place.rim);
    damp.value = this.place.place.damp ?? 0.35;
    heaven.uShade.value = this.place.night ? 0.1 : 0.46;
    heaven.uPool.value = this.place.night ? 0.5 : 0;
    this.smoke.mesh.visible = false;
    this.scene.add(this.place.root, this.lights);
    this.placeKey = key;
    this.shadowAt = null;
  }

  clear() {
    this.actors.forEach((actor) => actor.remove());
    this.actors.clear();
    if (this.mitts) { this.mitts.drop(); this.mitts = null; }
  }

  cast(match) {
    if (this.match !== match) {
      this.clear();
      this.world3 = null;
      this.match = match;
      this.trail.points = [];
      Object.assign(this, { seat: null, last: null, meet: null, mode: '', held: null, headed: null });
      this.drift.set(0, 0, 0);
      this.push.set(0, 0, 0);
      this.confetti.uniforms.age.value = 99;
      this.fresh = true;
    }
    const people = match.ref ? [...match.ps, match.ref] : match.ps;
    people.forEach((person) => {
      if (this.actors.has(person)) return;
      const { look, kit, number } = this.describe(person, match.T[person.t] || match.T[0]);
      const actor = new Player(look, kit, number, !!person.gk);
      actor.group.scale.setScalar(1.2);
      actor.onStep = (side, power) => this.step(actor, side, power);
      if (!person.ref) actor.weather(this.place.place.dirt, 0.42 * (1 - match.grass), 0.2);
      actor.highlight(person.t === 0 && !person.ref);
      this.scene.add(actor.group);
      this.actors.set(person, actor);
    });
    return people;
  }

  aimCamera(match, plan, dt) {
    const { view } = this, near = match.key && match.mode != 'fast', portrait = this.height > this.width;
    let goal;
    if (match.demo) {
      const sway = calm ? 0.2 : Math.sin(performance.now() / 9000) * 0.42;
      goal = { x: 50, z: portrait ? 24 : 26, y: portrait ? 4 : 5, dist: portrait ? 150 : 112, tilt: portrait ? 0.44 : 0.36, yaw: sway };
    } else if (match.cele > 0 && match.hero && match.scene && match.party > 0.95) {
      const { hero } = match;
      const crowd = match.ps.filter((one) => one.t === hero.t && !one.gk && !one.out && Math.hypot(one.x - hero.x, one.y - hero.y) < 10).map((one) => one.x), low = Math.min(...crowd, hero.x), high = Math.max(...crowd, hero.x), across = 2 * Math.tan((FOV * Math.PI) / 360) * (this.width / this.height) * 0.94;
      goal = { x: portrait ? (low + high) / 2 : hero.x, z: hero.y - 0.6, y: portrait ? 2.2 : 3.6, dist: portrait ? clamp((high - low + 3.4) / across + 1, 34, 78) : 33, tilt: 0.2, yaw: calm ? 0 : (hero.x > 50 ? -1 : 1) * clamp(0.34 - (match.party - 0.95) * 0.09, 0, 0.34) };
    } else if (match.cele > 0) {
      const side = match.ball.x > 50 ? 1 : -1, turn = calm ? 0.35 : 0.2 + (match.party || 0) * 0.16;
      const hero = match.hero || match.ps.find((p) => p === match.ball.lock) || match.ps.find((p) => p.t === match.celeTeam && !p.gk);
      goal = { x: lerp(hero ? hero.x : match.ball.x, side > 0 ? 96 : 4, 0.35), z: lerp(hero ? hero.y : 32, 32, 0.3), y: 3.4, dist: 54, tilt: 0.24, yaw: -side * turn };
    } else {
      const wanted = this.height / (2 * Math.tan((FOV * Math.PI) / 360) * plan.s), dist = wanted, low = { tilt: HIGH, yaw: portrait ? -1.5 : -0.62, fov: portrait ? 50 : 34 };
      const thumbs = !match.key && touch ? 5 : 0, back = !match.key && match.ball.x < 40 ? (touch ? -14 : -9) : match.ball.last == 1 && match.ball.x < 62 ? -9 : 0;
      goal = match.key ? this.board(match) : { x: plan.x + (back || thumbs), z: plan.y - 3 + thumbs * 0.7, y: 1, dist: dist * 0.72, ...low };
    }
    if (match.still && !match.demo && match.ctrl) {
      const { x, z, ...rest } = this.frameChoice(match, goal);
      goal = { ...rest, x: x + match.peek.x, z: z + match.peek.y };
    } else if (!match.demo && match.cele <= 0) this.keepIn(goal, [match.ball.target, match.ball.owner || match.ball].filter(Boolean), match.ball.owner?.set == 'corner' ? 0.92 : undefined);
    if (match.cut) { match.cut = false; this.fresh = true; this.reset = !!match.drill && !match.drill.done && !match.ball.shot; this.confetti.uniforms.age.value = 99; }
    const ease = this.fresh || calm && match.cele <= 0 ? 1 : 1 - Math.exp(-dt * (match.cele > 0 ? (match.party > 0.95 ? 4 : 2.6) : match.still ? 9 : 6));
    if (match.key && !match.demo && match.cele <= 0) this.glide(view, goal, this.fresh || calm ? 0 : dt, match.press && match.press.moved ? 0.12 : 0.42);
    else { this.speed = {}; ['x', 'z', 'y', 'dist', 'tilt', 'yaw', 'fov'].forEach((key) => { view[key] = lerp(view[key] ?? FOV, goal[key] ?? FOV, ease); }); }
    if (!match.still && !match.demo && match.cele <= 0 && !this.near) this.keepIn(view, [match.ball], match.ball.owner?.set == 'corner' ? 0.94 : 0.86);
    this.look(match, dt);
    this.snap = this.fresh;
    this.fresh = false;
    const own = this.place.goals[0], inside = this.near > 0.5 && !!this.spot && this.spot.k == 'save' || !!match.still && !match.demo && !match.aim && (match.guard ? match.guard.o.x : match.ctrl ? match.ctrl.x : 50) < 26 || !match.demo && !match.drill && match.cele <= 0 && this.near < 0.3 && this.camera.position.x < 5 && match.ball.x < 30;
    own.net.visible = !inside;
    if (quiet) quiet(this.near > 0.5 && !!this.spot && this.spot.k == 'save');
    if (this.place.rear) this.place.rear.visible = this.camera.position.x > -5;
    if (inside && !own.ghost) { own.ghost = own.solid.clone(); Object.assign(own.ghost, { transparent: true, opacity: 0.34, depthWrite: false }); }
    own.frame.material = inside ? own.ghost : own.solid;
    this.hand = lerp(this.hand || 0, calm || match.still || match.aim ? 0 : match.cele > 0 ? 1 : 0.4, 1 - Math.exp(-dt * 3));
    this.place3(view, match.shake > 0 ? match.shake : 0, this.near);
  }

  keepIn(goal, spots, edge = 0.66) {
    const half = ((goal.fov || FOV) * Math.PI) / 360, flat = Math.cos(goal.tilt) * goal.dist, height = goal.y + Math.sin(goal.tilt) * goal.dist, wide = (Math.tan(half) * this.width) / this.height, s = Math.sin(goal.yaw), c = Math.cos(goal.yaw);
    const nearest = height / Math.tan(goal.tilt + half * (edge - 0.02)) - flat, farthest = height / Math.tan(goal.tilt - half * Math.min(edge, 0.74)) - flat;
    spots.forEach(({ x, y }) => {
      const dx = x - goal.x, dz = y - goal.z, along = -dx * s - dz * c, across = dx * c - dz * s, room = Math.hypot(flat + Math.max(along, nearest), height) * wide * edge;
      const back = Math.min(0, along - nearest) || Math.max(0, along - farthest), over = across - clamp(across, -room, room);
      goal.x += over * c - back * s;
      goal.z += -over * s - back * c;
    });
  }

  look(match, dt) {
    const pov = match.key && !match.demo ? match.pov() : null, step = calm ? 1 : 1 - Math.exp(-dt * (pov ? pov.k == 'save' ? 14 : 16 : 6));
    const cut = this.fresh || match.cut;
    if (cut) this.spot = null;
    if (cut || !this.near) this.near = cut && pov ? 1 : 0;
    if (pov) {
      const key = `${pov.k}${pov.head ? 'h' : ''}${pov.x.toFixed(1)},${pov.y.toFixed(1)},${this.size}`;
      if (!this.spot || this.spot.key !== key) this.spot = { key, k: pov.k, of: pov.p || (pov.k == 'save' ? match.ps.filter((one) => one.t && !one.gk && !one.out).sort((a, b) => Math.hypot(a.x - pov.x, a.y - pov.y) - Math.hypot(b.x - pov.x, b.y - pov.y))[0] : null), head: !!pov.head, ...this.sightline(pov) };
    }
    if (pov && pov.k != 'hold' && !calm && this.near < 1) {
      const swing = pov.head ? 18 : pov.k == 'save' ? 12 : 10.5, pull = (1 - this.near) * swing * swing - (this.rush || 0) * 2 * swing;
      this.rush = (this.rush || 0) + pull * Math.min(dt, 1 / 30);
      this.near = Math.min(1, this.near + this.rush * Math.min(dt, 1 / 30));
    } else { this.rush = 0; this.near = lerp(this.near, pov ? 1 : 0, step); }
    this.chase(match, pov, dt);
    if (this.near < 0.004) { this.near = 0; this.spot = null; }
    if (pov && this.near > 0.996) this.near = 1;
    match.seated = this.near;
  }

  sightline(pov) {
    if (pov.k == 'hold') return { eye: new T.Vector3(pov.x + 15, 4.2, pov.y + (pov.flat && pov.side ? -pov.side * 5.5 : pov.y > 32 ? -4.5 : 4.5)), at: new T.Vector3(pov.x, pov.flat ? 1.9 : 2.5, pov.y + (pov.flat && pov.side ? Math.sign(pov.side) * 1.7 : 0)), fov: this.width > this.height ? 34 : 50, far: 15, x: pov.x };
    if (pov.k == 'aim') return this.shooterView(pov);
    const far = Math.hypot(W - pov.x, 32 - pov.y), seen = [G0, G1].flatMap((side) => [2, BAR].map((height) => new T.Vector3(0, height, side)));
    const lens = new T.PerspectiveCamera(40, this.width / this.height, 0.5, 900), eye = this.height > this.width ? new T.Vector3(-20.5, 10.4, 33.2) : new T.Vector3(-9.5, 5.2, 34.4), at = new T.Vector3(4, this.height > this.width ? 4.4 : 2.9, lerp(32, pov.y, 0.08));
    seen.push(new T.Vector3(pov.x, 0, pov.y), new T.Vector3(pov.x, 5, pov.y));
    lens.position.copy(eye);
    lens.lookAt(at);
    const room = [this.height > this.width ? 0.9 : 0.78, 0.74];
    for (let pass = 0; pass < 4; pass++) {
      lens.updateProjectionMatrix();
      lens.updateMatrixWorld();
      const spots = seen.map((point) => point.clone().project(lens)), wide = Math.max(...spots.map((p) => Math.abs(p.x))), high = Math.max(...spots.map((p) => Math.abs(p.y)));
      lens.fov = clamp((Math.atan(Math.tan((lens.fov * Math.PI) / 360) * Math.max(wide / room[0], high / room[1])) * 360) / Math.PI, 8, 78);
    }
    return { eye, at, fov: lens.fov, far, x: pov.x };
  }

  shooterView(pov) {
    const tall = this.height > this.width, aspect = this.width / this.height, far = Math.hypot(W - pov.x, 32 - pov.y), ahead = new T.Vector3(W + 4 - pov.x, 0, 32 - pov.y).normalize(), side = new T.Vector3(-ahead.z, 0, ahead.x);
    const ball = pov.head ? new T.Vector3(...pov.head) : new T.Vector3(pov.x, 0.4, pov.y), foot = pov.head ? Math.max(0, ball.y - 6.4) : 0, body = pov.head ? [ball.x - ahead.x * 1.6, ball.z - ahead.z * 1.6] : pov.p && pov.p.x != null ? [pov.p.x, pov.p.y] : [pov.x, pov.y], goal = [G0, G1].flatMap((z) => [0, BAR].map((y) => new T.Vector3(W, y, z)));
    const room = tall ? { left: 0.84, right: 0.84, top: 0.62, bottom: 0.6 } : { left: 0.86, right: 0.86, top: 0.72, bottom: 0.76 }, eye = new T.Vector3(), at = new T.Vector3(), up = new T.Vector3(0, 1, 0), way = new T.Vector3(), right = new T.Vector3(), over = new T.Vector3(), d = new T.Vector3();
    const flat = (point) => { d.copy(point).sub(eye); const z = Math.max(d.dot(way), 0.3); return [d.dot(right) / z, d.dot(over) / z]; }, box = (list) => ({ left: Math.min(...list.map((p) => p[0])), right: Math.max(...list.map((p) => p[0])), low: Math.min(...list.map((p) => p[1])), high: Math.max(...list.map((p) => p[1])) });
    let best = null;
    for (const hand of [-1, 1]) for (const lean of [0.1, 0.18, 0.27, 0.38, 0.5, 0.64, 0.82, 1]) for (const back of tall ? [9, 11.5, 14, 17, 21, 26] : [9, 13, 17, 22, 28, 35, 43, 54]) for (const lift of tall ? [6.5, 8.5, 10.5, 13] : [4, 5.4, 7]) {
      eye.copy(ball).addScaledVector(ahead, -back * Math.cos(lean)).addScaledVector(side, hand * back * Math.sin(lean)).setY(lift);
      if (eye.z < 0.6 || eye.z > 63.4 || Math.hypot(eye.x - body[0], eye.z - body[1]) < 6.4) continue;
      way.copy(ball).setY(pov.head ? ball.y : 1.4).lerp(d.set(W, 3, 32), 0.5).sub(eye).normalize();
      let half = 1;
      for (let pass = 0; pass < 5; pass++) {
        right.crossVectors(way, up).normalize(); over.crossVectors(right, way);
        const man = [0, 6.6].flatMap((y) => [-1.5, 1.5].map((x) => new T.Vector3(body[0], foot + y, body[1]).addScaledVector(right, x))), all = box([...goal, ...man, ball].map(flat));
        half = Math.max((all.right - all.left) / (room.left + room.right) / aspect, (all.high - all.low) / (room.top + room.bottom));
        const dx = all.left + room.left * half * aspect + (all.right - all.left - (room.left + room.right) * half * aspect) / 2, dy = all.low + room.bottom * half + (all.high - all.low - (room.top + room.bottom) * half) / 2;
        way.addScaledVector(right, dx).addScaledVector(over, dy).normalize();
      }
      right.crossVectors(way, up).normalize(); over.crossVectors(right, way);
      const mouth = box(goal.map(flat)), man = box([0, 6.4].flatMap((y) => [-1.2, 1.2].map((x) => new T.Vector3(body[0], foot + y, body[1]).addScaledVector(right, x))).map(flat)), at0 = flat(ball), size = 0.45 / d.copy(ball).sub(eye).length();
      const lap = Math.max(0, Math.min(mouth.right, man.right) - Math.max(mouth.left, man.left)) * Math.max(0, Math.min(mouth.high, man.high) - Math.max(mouth.low, man.low)) / ((mouth.right - mouth.left) * (mouth.high - mouth.low)), hit = at0[0] > man.left - size && at0[0] < man.right + size ? Math.min(at0[0] - man.left + size, man.right + size - at0[0]) / (man.right - man.left) : 0;
      let shade = 0;
      if (!pov.head) {
        const feet = [ball.x - ahead.x * 0.6 + ahead.z * 0.3, ball.z - ahead.z * 0.6 - ahead.x * 0.3], after = box([0, 6].flatMap((y) => [-1, 1].map((x) => new T.Vector3(feet[0], y, feet[1]).addScaledVector(right, x))).map(flat));
        for (const [z, y] of ROUTES) for (const u of [0.3, 0.5, 0.7, 0.9]) { const [px, py] = flat(new T.Vector3(lerp(ball.x, W, u), lerp(0.5, y, u), lerp(ball.z, z, u))); if (px > after.left && px < after.right && py > after.low && py < after.high) shade += 1 / (ROUTES.length * 4); }
      }
      const share = (mouth.right - mouth.left) / (2 * half * aspect), fov = (Math.atan(half) * 360) / Math.PI, score = -6 * shade - 14 * lap - 7 * hit - (tall ? 24 : 70) * Math.max(0, (tall ? 0.56 : 0.42) - share) - back * 0.012 + share - Math.max(0, fov - 58) * 0.05 - Math.max(0, 14 - fov) * 0.03 - lean * 0.5;
      if (!best || score > best.score) best = { score, eye: eye.clone(), at: at.copy(eye).addScaledVector(way, far + back).clone(), fov, share, lap, hit, shade, lean: lean * hand, back, lift };
    }
    return { ...best, far, x: pov.x };
  }

  chase(match, pov, dt) {
    const { spot } = this;
    if (!spot || spot.k != 'aim') return;
    const reached = pov && pov.sent && !match.ball.owner ? clamp((match.ball.x - spot.x) / Math.max(W - spot.x - 4, 1), 0, 1) : 0;
    spot.run = calm ? 0 : lerp(spot.run || 0, Math.max(reached, spot.reached || 0), 1 - Math.exp(-dt * 11));
    spot.reached = Math.max(reached, spot.reached || 0);
  }

  covers(person, match) {
    const { ball } = match, { owner } = ball;
    if (this.spot && this.spot.k == 'aim' && person === this.spot.of) return false;
    if (match.key && !match.demo && !this.near && match.cele <= 0 && !match.still && person !== owner && this.seat) return this.masks(person);
    if (this.spot && this.spot.k == 'save' && this.near > 0.5 && !person.gk && !person.ref && person !== owner && person !== match.ctrl) {
      const { x, z } = this.camera.position, dx = ball.x - x, dz = ball.y - z, far = dx * dx + dz * dz || 1, u = ((person.x - x) * dx + (person.y - z) * dz) / far;
      return u > 0 && u < 1 && Math.hypot(person.x - x - dx * u, person.y - z - dz * u) < 2.4;
    }
    if (!match.key || match.demo || this.near || match.cele > 0 || !match.still) { person.veil = false; return false; }
    const { main, rest } = this.wanted(match), mine = this.outline(person);
    if (person === main.of) { person.veil = false; return false; }
    const list = rest.some((spot) => spot.of === person) ? [main] : [main, ...rest];
    person.veil = list.some((spot) => this.overlap(mine, spot.box) > (person.veil ? 0.42 : 0.55));
    return person.veil;
  }

  masks(person) {
    const [x, y] = this.project(this.seat.x, this.seat.z, this.seat.y), { left, right, top, bottom, far } = this.outline(person), room = (right - left) * (person.veil ? 0.35 : 0.1);
    person.veil = far < Math.hypot(this.seat.x - this.camera.position.x, this.seat.z - this.camera.position.z) - 0.4 && x > left - room && x < right + room && y > top - room && y < bottom;
    return person.veil;
  }

  outline(person) {
    const [x, foot] = this.project(person.x, person.y), [, head] = this.project(person.x, person.y, 5.2), half = (foot - head) * 0.17;
    return { left: x - half, right: x + half, top: head, bottom: foot, far: Math.hypot(person.x - this.camera.position.x, person.y - this.camera.position.z) };
  }

  overlap(front, back) {
    if (front.far >= back.far - 0.3) return 0;
    const wide = Math.min(front.right, back.right) - Math.max(front.left, back.left), tall = Math.min(front.bottom, back.bottom) - Math.max(front.top, back.top);
    return wide > 0 && tall > 0 ? (wide * tall) / ((back.right - back.left) * (back.bottom - back.top)) : 0;
  }

  wanted(match) {
    if (this.seeing && this.seeing.at === this.clock) return this.seeing;
    const { ball, guard, deciding, ctrl } = match, body = (of) => ({ of, box: this.outline(of) }), main = guard ? guard.o : deciding ? ctrl : ball.owner || ball.target || ctrl || ball, rest = [];
    const mark = (x, y, wide) => { const [px, py] = this.project(x, y), size = Math.abs(this.project(x + wide, y)[0] - px) + 4; rest.push({ box: { left: px - size, right: px + size, top: py - size * 0.7, bottom: py + size * 0.7, far: Math.hypot(x - this.camera.position.x, y - this.camera.position.z) } }); };
    if (guard) { guard.picks.forEach((of) => rest.push(body(of))); const run = match.guardGoes(guard.o); mark(run.x, run.y, 1.6); [0.3, 0.5, 0.7].forEach((u) => mark(lerp(guard.o.x, run.x, u), lerp(guard.o.y, run.y, u), 0.5)); }
    else if (deciding) match.offers.forEach((of) => rest.push(body(of)));
    if (this.seat) mark(this.seat.x, this.seat.z, 0.6);
    this.seeing = { at: this.clock, main: body(main), rest };
    return this.seeing;
  }

  cropped(person, match) {
    const { ball, guard, deciding } = match, wanted = person === ball.owner || person === match.ctrl || person === ball.lock || guard && guard.picks.includes(person) || deciding && person.t === 0;
    if (!match.key || match.demo || match.cele > 0 || this.near || this.snap || wanted) { person.cut = false; return false; }
    person.cut = this.project(person.x, person.y)[1] > this.height * (person.cut ? 0.93 : 1);
    return person.cut;
  }

  blocksMouth(person, match) {
    if (!this.spot || this.spot.k != 'aim' || this.near < 0.5 || person.gk || person.ref || person === this.spot.of || person.t !== 0 && !(match.cele > 0) && !(this.spot.shot && !match.ball.owner && person.x < match.ball.x - 1)) return false;
    const { x, z } = this.camera.position, u = (person.x - x) / (W - x);
    return u > 0 && u < 1.02 && person.y > lerp(z, G0 - 1.4, u) && person.y < lerp(z, G1 + 1.4, u);
  }

  overBall(person, match) {
    const { ball } = match, [x, y] = this.project(this.seat ? this.seat.x : ball.x, this.seat ? this.seat.z : ball.y, this.seat ? this.seat.y : 1), actor = this.actors.get(person), { left, right, top, bottom } = this.outline(actor ? { x: actor.group.position.x, y: actor.group.position.z } : person), slim = (right - left) * (this.height > this.width ? 0 : 0.2);
    return ball.shot && x > left + slim && x < right - slim && y > top && y < bottom;
  }

  shadesBall(actor) {
    const { x, z } = this.camera.position, { group } = actor, dx = this.seat.x - x, dz = this.seat.z - z, far = Math.hypot(dx, dz) || 1, u = ((group.position.x - x) * dx + (group.position.z - z) * dz) / far;
    return u > 0 && u < far - 0.8 && Math.abs((group.position.x - x) * dz - (group.position.z - z) * dx) / far < 1.7;
  }

  wound(match, clock) {
    const { press, aim } = match, want = press && press.path ? match.inkPow(press.path) : aim.key ? clamp(0.3 + aim.load * 0.8, 0.3, 1) : 0;
    this.coil = calm ? want : (this.coil || 0) + (want - (this.coil || 0)) * Math.min(1, clock * 9);
    return this.coil;
  }

  behindHero(person, hero) {
    const { x, z } = this.camera.position, dx = hero.x - x, dz = hero.y - z, far = Math.hypot(dx, dz) || 1, u = ((person.x - x) * dx + (person.y - z) * dz) / far;
    return u > 0 && u < far * 2.2 && Math.abs((person.x - x) * dz - (person.y - z) * dx) / far < 3 * Math.max(1, u / far);
  }

  blocksHero(person, match) {
    const { hero } = match, on = match.cele > 0 && !match.demo && !!hero && !!match.scene && this.near < 0.5 && person !== hero && !person.ref;
    if (!on || person.gk) { person.shy = false; return false; }
    const { x, z } = this.camera.position, dx = hero.x - x, dz = hero.y - z, far = Math.hypot(dx, dz) || 1, u = ((person.x - x) * dx + (person.y - z) * dz) / far, wide = Math.abs((person.x - x) * dz - (person.y - z) * dx) / far, blocks = u > 0 && u < far - 0.5 && wide < (person.shy ? 1.9 : 1.5);
    person.shy = person.shy || blocks;
    return person.shy;
  }

  hides(person, match) {
    const { spot } = this, { hero } = match, party = match.cele > 0 && !match.demo && !!hero && !!match.scene && match.party > 0.95 && this.near < 0.5;
    if (person === match.ctrl && (match.ball.owner === person || match.deciding) && !match.aim && !(match.cele > 0)) return false;
    if (party && !person.gk && person !== hero && Math.hypot(person.x - this.camera.position.x, person.y - this.camera.position.z) < Math.max(13, this.height > this.width ? Math.hypot(hero.x - this.camera.position.x, hero.y - this.camera.position.z) - 5 : 0)) return true;
    if (party && person.ref) return true;
    if (party && !person.gk && person.t !== match.celeTeam && (Math.hypot(person.x - hero.x, person.y - hero.y) < 8 || this.behindHero(person, hero))) return true;
    if (party && person !== hero && !(person.gk && person.t !== match.celeTeam)) {
      const { x, z } = this.camera.position, dx = hero.x - x, dz = hero.y - z, u = ((person.x - x) * dx + (person.y - z) * dz) / (dx * dx + dz * dz), wide = Math.hypot(person.x - x - dx * u, person.y - z - dz * u);
      return u > -0.2 && (u < 0.62 && wide < 9 || person.t !== match.celeTeam && u < 1.7 && wide < 9);
    }
    if (spot && spot.k == 'hold' && this.near > 0.3) {
      if (person.gk && person.t === 0) return false;
      if (Math.hypot(person.x - spot.eye.x, person.y - spot.eye.z) < 9 || Math.hypot(person.x - spot.at.x, person.y - spot.at.z) < 5) return true;
      const dx = spot.at.x - spot.eye.x, dz = spot.at.z - spot.eye.z, u = clamp(((person.x - spot.eye.x) * dx + (person.y - spot.eye.z) * dz) / (dx * dx + dz * dz), -0.3, 1);
      return Math.hypot(person.x - spot.eye.x - dx * u, person.y - spot.eye.z - dz * u) < 4.2;
    }
    if (spot && spot.k == 'save' && this.near > 0.4 && !person.gk && person !== spot.of) return person.x < spot.x + 3 && person !== match.ball.owner;
    if (!spot || spot.k != 'aim' || this.near < (person === spot.of && match.aim ? 0.12 : 0.5)) return false;
    return person === spot.of && (!spot.head || spot.run > 0.2) && (spot.head ? this.camera.position.x > person.x - 12 : Math.hypot(person.x - this.camera.position.x, person.y - this.camera.position.z) < 6) || person !== spot.of && !person.gk && (spot.head || this.crowds(person, spot) || person.x < Math.max(spot.x + spot.far * 0.42, this.camera.position.x + (spot.run ? 8 : 3)));
  }

  leaves(person, match, now) {
    const { spot } = this;
    if (this.overBall(person, match)) spot.over = now;
    spot.gone = spot.gone || (spot.run || 0) > 0.6;
    return spot.gone || now - spot.kicked > 0.012 && now - (spot.over ?? -1) < 0.05;
  }

  crowds(person, spot) {
    const { x, z } = this.camera.position, { top, bottom } = this.outline(person);
    if (Math.hypot(person.x - x, person.y - z) < 17 || bottom - top > this.height * (this.height > this.width ? 0.17 : 0.34)) (spot.shut = spot.shut || new Set()).add(person);
    return !!spot.shut && spot.shut.has(person);
  }

  board(match) {
    const upright = this.height > this.width, { ball } = match, at = ball.owner || ball, ours = (ball.owner ? ball.owner.t : ball.last) === 0, { across, high, tilt, fov, lead, span } = upright ? BOARD.tall : BOARD.wide;
    const dist = (upright ? (across * this.height) / this.width : high) / (2 * Math.tan((fov * Math.PI) / 360)), side = upright ? across / 2 : high / 2;
    return { x: clamp(at.x + (ours ? lead : -lead * 0.6), ...span), z: clamp(at.set == 'corner' ? lerp(at.y, 32, 0.6) : at.y, side - 6, H + 6 - side), y: 1, dist, tilt, yaw: upright ? -Math.PI / 2 : 0, fov };
  }

  glide(view, goal, dt, lag) {
    const speed = this.speed || (this.speed = {});
    ['x', 'z', 'y', 'dist', 'tilt', 'yaw', 'fov'].forEach((key) => {
      const to = goal[key] ?? FOV, from = view[key] ?? to;
      if (!dt) { view[key] = to; speed[key] = 0; return; }
      const pull = 2 / (key == 'x' || key == 'z' ? lag : 0.6), step = pull * dt, fade = 1 / (1 + step + 0.48 * step * step + 0.235 * step ** 3), gap = from - to, push = ((speed[key] || 0) + pull * gap) * dt;
      speed[key] = ((speed[key] || 0) - pull * push) * fade;
      view[key] = to + (gap + push) * fade;
    });
  }

  frameChoice(match, goal) {
    if (this.choice && this.choice.of === match.fit && this.choice.size === this.size) return this.choice.goal;
    const upright = this.height > this.width, half = Math.tan((goal.fov * Math.PI) / 360), wide = (half * this.width) / this.height, short = this.height < 500;
    const pad = upright ? { left: 24, right: 24, top: 84, bottom: 104 } : { left: 48, right: 48, top: short ? 54 : 84, bottom: short ? 48 : 96 };
    const c = Math.cos(goal.yaw), s = Math.sin(goal.yaw), up = Math.sin(goal.tilt), flat = Math.cos(goal.tilt);
    const ahead = new T.Vector3(-s * flat, -up, -c * flat), right = new T.Vector3(c, 0, -s), above = new T.Vector3(-s * up, flat, -c * up), spots = match.sights(match.ctrl).map(([x, y, height]) => new T.Vector3(x, height, y));
    const home = new T.Vector3(goal.x, goal.y, goal.z).addScaledVector(ahead, -goal.dist), nearest = Math.min(...spots.map((spot) => spot.dot(ahead)));
    const fit = (axis, more, less) => {
      const most = Math.max(...spots.map((spot) => spot.dot(axis) - more * spot.dot(ahead))), least = Math.max(...spots.map((spot) => -spot.dot(axis) - less * spot.dot(ahead)));
      return { need: (most + least) / (more + less), at: (far) => clamp(home.dot(axis), most - more * far, less * far - least) };
    };
    const across = fit(right, wide * (1 - (2 * pad.right) / this.width), wide * (1 - (2 * pad.left) / this.width)), down = fit(above, half * (1 - (2 * pad.top) / this.height), half * (1 - (2 * pad.bottom) / this.height));
    const back = Math.max(-home.dot(ahead), across.need, down.need, 20 - nearest), eye = right.clone().multiplyScalar(across.at(back)).addScaledVector(above, down.at(back)).addScaledVector(ahead, -back), dist = (eye.y - goal.y) / up;
    const next = { ...goal, dist, x: eye.x - s * flat * dist, z: eye.z - c * flat * dist };
    this.choice = { of: match.fit, size: this.size, goal: next };
    return next;
  }

  place3(view, shake, near = 0) {
    const jolt = () => (Math.random() - 0.5) * shake * 1.4, flat = Math.cos(view.tilt) * view.dist;
    this.camera.position.set(view.x + Math.sin(view.yaw) * flat + jolt(), view.y + Math.sin(view.tilt) * view.dist + jolt(), view.z + Math.cos(view.yaw) * flat);
    const mark = new T.Vector3(view.x, view.y, view.z), { spot } = this;
    this.camera.fov = view.fov || FOV;
    if (near && spot) {
      const run = smooth(0, 1, spot.run || 0), mouth = new T.Vector3(W, BAR / 2, 32), sizeOf = (from, fov) => from.distanceTo(mouth) * Math.tan((fov * Math.PI) / 360), goal = new T.Vector3(Math.max(spot.eye.x, W - 17), 6.4, lerp(spot.eye.z, 32, 0.55));
      const start = sizeOf(spot.eye, spot.fov), apart = this.match && !this.match.ball.owner ? clamp(Math.abs(this.match.ball.y - 32) + 2.6, 0, 15) : 0, end = Math.max(Math.min(start, Math.max(sizeOf(goal, Math.max(spot.fov, 33)), (8.4 * this.height) / this.width)), (spot.apart = lerp(spot.apart || 0, apart, 0.12)) * this.height / this.width), eye = goal.sub(spot.eye).multiplyScalar(run).add(spot.eye).add(new T.Vector3(0, 0, spot.head ? 0 : Math.sin(Math.PI * Math.sqrt(run)) * 2.4)), fov = (Math.atan(lerp(start, end, run) / eye.distanceTo(mouth)) * 360) / Math.PI;
      this.camera.position.lerp(eye, near);
      const { owner } = this.match ? this.match.ball : {}, down = spot.k == 'aim' && !this.match.aim && (this.match.cele > 0 || owner && owner.gk);
      spot.dip = lerp(spot.dip || 0, down ? 1 : 0, 0.07);
      mark.lerp(new T.Vector3(W, BAR * 0.44 - spot.dip * 0.6, 32).sub(spot.at).multiplyScalar(run).add(spot.at), near);
      this.camera.fov = lerp(view.fov || FOV, fov, near);
    }
    this.camera.lookAt(mark);
    if (near > 0.5 && spot && spot.k == 'aim' && spot.shot && this.seat && this.match && !this.match.ball.owner && !(this.match.cele > 0)) {
      this.camera.updateMatrixWorld();
      const flight = this.camera.worldToLocal(this.seat.clone()), wide = (Math.tan((this.camera.fov * Math.PI) / 360) * this.width) / this.height, side = flight.x / Math.max(-flight.z, 1) / wide, over = side - clamp(side, -0.82, 0.82);
      this.camera.rotateY(-Math.atan(over * wide));
    }
    if (this.hand > 0.001) { const t = this.clock / 1000, by = this.hand * 0.0034; this.camera.rotateX((Math.sin(t * 1.3) + Math.sin(t * 2.9 + 1) * 0.5) * by); this.camera.rotateY((Math.sin(t * 1.05 + 2) + Math.sin(t * 2.3) * 0.5) * by); this.camera.rotateZ(Math.sin(t * 0.8 + 4) * by * 0.8); }
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  light() {
    const { sun } = this.lights, wide = Math.max(this.view.dist * 0.62, this.world3 && !this.match ? 9 : 24);
    const reach = Math.min(wide, 74), step = (reach * 2) / 2048 * 8;
    const x = Math.round(this.view.x / step) * step, z = Math.round(this.view.z / step) * step;
    sun.target.position.set(x, 0, z);
    sun.position.copy(sun.target.position).addScaledVector(sun.aim, 120);
    const { camera } = sun.shadow;
    if (Math.abs(camera.right - reach) > 4) {
      Object.assign(camera, { left: -reach, right: reach, top: reach * 0.8, bottom: -reach * 0.8 });
      camera.updateProjectionMatrix();
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  act(match, people, clock, now) {
    match.viewFrom = this.near < 0.1 ? { x: this.camera.position.x, y: this.camera.position.z } : null;
    const { ball } = match, frozen = !!match.still && !match.demo && !(match.deciding && match.slow > 0), dt = frozen ? 0 : match.deciding ? clock * match.slow : clock * (match.key && !match.demo && !(match.cele > 0) ? clamp(match.tempo, 0.15, 1.3) : 1);
    people.forEach((person) => {
      const actor = this.actors.get(person);
      if (this.reset) actor.stand();
      actor.group.visible = !person.out && !this.hides(person, match) && !this.blocksMouth(person, match);
      if (person.out) return;
      const act0 = person.act, close = this.spot && this.spot.k == 'aim', facing = this.spot && this.spot.k == 'save' && match.eye && match.eye.k == 'save';
      if (close && this.spot.of === person && ball.strike && !ball.owner && !match.aim && !this.spot.shot) { this.spot.shot = true; this.spot.kicked = now; }
      const crop = false, inFront = crop || this.blocksHero(person, match), inTheWay = person.gk && !inFront ? person.t === 0 && facing   : inFront || this.covers(person, match), gone = !person.gk && close && this.spot.of === person && this.spot.shot && !match.aim && this.near > 0.5 && this.leaves(person, match, now);
      actor.fade(gone ? (this.spot.gone ? 0 : 0.42) : inFront ? (match.cele > 0 || this.near > 0.5 ? 0 : 0.45) : inTheWay ? (person.gk ? (match.parry && !(act0 && act0.k == 'dive' && act0.t > act0.at * 0.42) ? 0.4 : 1) : 0.4) : 1, inFront && !crop ? 1 : crop ? clock * 14 : gone ? clock * 45 : calm || this.snap || match.cele > 0 && !person.shy || close && this.spot.of === person && !this.spot.shot ? 1 : close && this.spot.of === person ? clock * 14 : clock * (person.gk ? 45 : inTheWay ? 30 : 9));
      actor.big = match.demo ? 1 : lerp(1.18, this.spot && this.spot.k == 'save' && !person.gk ? (this.height > this.width ? 1.5 : 1.2) : 1, smooth(0, 0.6, this.near));
      actor.group.position.set(person.x, 0, person.y);
      if (close && this.spot.head && this.spot.of === person) this.behind(actor, person, match, clock);
      const { act } = person, aiming = frozen && person === match.ctrl && !!match.aim, poised = frozen && !!match.aim && !!person.gk && person.t !== match.ctrl.t;
      const rests = !!match.still && !match.demo && !aiming && !poised && !act && !actor.move && !(person.stun > 0), pace = rests ? (frozen ? 0 : match.slow) : 1;
      if (frozen && !aiming && !poised && !rests && !this.reset && actor.posed) { actor.posed = true; return; }
      if (aiming) actor.turn(W - person.x, match.aim.y - person.y, clock);
      else if (poised || person.gk && !act && ball.owner !== person && this.alarm(match, person)) actor.turn(ball.x - person.x, ball.y - person.y, clock);
      else if (act && act.k == 'slide') actor.turn(act.dx, act.dy, dt * 3);
      else if (act && act.k == 'head' && !match.ball.owner) actor.turn(match.ball.vx, match.ball.vy, dt * 0.7);
      else if (act && act.k == 'dive') actor.turn(person.t ? -1 : 1, 0, dt * 2);
      else if (person.wind && !person.gk && person.set != 'throw') actor.turn(person.wind.a[0], person.wind.a[1], dt * 1.6);
      else if (match.cele > 0 && person.t === match.celeTeam && Math.hypot(person.vx || 0, person.vy || 0) < 1.5) actor.turn(this.camera.position.x - person.x, this.camera.position.z - person.y, dt * 0.6);
      else actor.turn(person.fx, person.fy, actor.move && actor.move.k == 'kick' ? dt * 0.35 : dt);
      const vx = (person.vx || 0) * pace, vy = (person.vy || 0) * pace, dx = ball.x - person.x, dy = ball.y - person.y, near = Math.hypot(dx, dy);
      const wanted = Math.atan2(dx, dy) - actor.face, gaze = near < 1.6 ? 0 : clamp(Math.atan2(Math.sin(wanted), Math.cos(wanted)), -1.25, 1.25);
      const party = match.cele > 0 && !person.ref;
      actor.pose({
        speed: Math.hypot(vx, vy), real: frozen && !rests ? 0 : clock, velocity: { x: vx, y: vy }, act: person.act, stun: person.stun, ballZ: ball.z,
        gaze: party && person.t === match.celeTeam || Math.abs(wanted) > 9 ? 0 : gaze, nod: near < 1.6 && ball.owner === person ? 0.28 : 0, alert: person.ref ? 0.1 : clamp(1.25 - near / 34, 0.15, 1),
        cheer: party && person.t === match.celeTeam && !(match.party < 0.4 && person === match.hero), lead: person === match.hero, arm: party && person.arm && match.hero && Math.hypot(person.x - match.hero.x, person.y - match.hero.y) < 3 ? -person.arm : 0, held: party && person === match.hero && match.ps.some((mate) => mate.arm && mate.t === person.t), mood: party && person.t === match.celeTeam ? 'joy' : party && person.t !== match.celeTeam ? 'sad' : '',
        hold: person.set == 'throw', carry: person.gk && ball.owner === person, crouch: false, charge: aiming && !match.aim.head ? this.wound(match, clock) : null, brace: person.gk && !party ? this.alarm(match, person) : 0, cock: null, punt: !!person.gk, ballAt: this.seat && { x: this.seat.x, y: this.seat.y, z: this.seat.z, r: ROUND * this.ball.steady.scale.x }, ...this.jumpFor(match, person),
      }, aiming || poised || rests ? clock : dt, now);
      actor.posed = true;
    });
    this.reset = false;
    this.reach(match, now);
    this.roll(match, dt, clock);
  }

  behind(actor, person, match, clock) {
    const { ball } = match, far = Math.hypot(W - ball.x, 32 - ball.y) || 1;
    if (match.aim || !this.nod) { const ux = (W - ball.x) / far, uy = (32 - ball.y) / far; this.nod = [ball.x - ux * 0.95 - uy * 1.3, ball.y - uy * 0.95 + ux * 1.3, clamp(ballHeight(ball.z) - 4.3, 0, 1.6)]; }
    else this.nod[2] = Math.max(0, this.nod[2] - clock * 4.5);
    if (match.aim && !match.aim.nod) actor.move = { ...(actor.move && actor.move.k == 'head' ? actor.move : { id: actor.moves++ }), k: 'head', t: 0.09, leap: 0 };
    actor.group.position.set(this.nod[0], this.nod[2], this.nod[1]);
  }

  alarm(match, person) {
    const { ball } = match, { owner } = ball, facing = person.t ? 1 : -1;
    if (owner) return owner.t != person.t && (owner.wind && owner.wind.a[3] || match.aim && owner === match.ctrl) ? (owner.wind ? 1 : 0.55) : 0;
    return ball.shot && ball.vx * facing > 0 ? 1 : 0;
  }

  jumpFor(match, person) {
    const { ball } = match, need = (height) => clamp((height / 1.2 - 4.1) / 1.75, 0.04, 0.75);
    if (person.act && person.act.k == 'head') return { leapNow: need(this.seat ? this.seat.y : 4) };
    if (ball.owner || person.gk || person.ref || person.act || person.stun > 0 || ball.lock === person || ball.z < 0.6 || match.cele > 0) return null;
    const t = 0.16, z = ball.z + ball.vz * t - 15 * t * t, x = ball.x + ball.vx * t, y = ball.y + ball.vy * t;
    if (z < 1.3 || z > 2.8 || Math.hypot(x - person.x - (person.vx || 0) * t, y - person.y - (person.vy || 0) * t) > 1.35) return null;
    return { leap: need(ballHeight(z)), leapId: ball.lock };
  }

  tone(x, z) {
    const { soil } = this.place.field, i = (clamp(Math.round(z + 9), 0, 81) * 118 + clamp(Math.round(x + 9), 0, 117)) * 4, [r, g, b] = [soil[i], soil[i + 1], soil[i + 2]], bare = g <= r + 6;
    return { bare, chip: `rgb(${r},${g},${b})`, dust: bare ? this.place.place.dust : `rgb(${(r + 250) >> 1},${(g + 255) >> 1},${(b + 215) >> 1})` };
  }

  step(actor, side, power) {
    actor.group.updateMatrixWorld(true);
    const foot = actor.bones[side > 0 ? 'footL' : 'footR'].getWorldPosition(new T.Vector3()), { face } = actor;
    this.soil.print(foot.x + Math.sin(face) * 0.12, foot.z + Math.cos(face) * 0.12, 0.34, 0.74, face);
    const { bare, chip, dust } = this.tone(foot.x, foot.z);
    if (power > (bare ? 0.35 : 0.6)) this.puffs.add('dust', foot.x, 0.2, foot.z, -Math.sin(face) * 1.4, 0.9, -Math.cos(face) * 1.4, 0.26 + power * 0.2, 0.34, dust);
    this.hear('step', power);
  }

  reach(match, now) {
    const { parry } = match, diver = match.ps.find((person) => person.gk && person.t === 0), waits = !!parry && !(diver && diver.act && diver.act.k == 'dive'), on = waits && !match.demo && this.near > 0.5;
    if (!on) { if (this.mitts) this.mitts.visible = false; return; }
    const keeper = match.ps.find((person) => person.gk && person.t === 0), actor = this.actors.get(keeper);
    if (this.mitts && this.mitts.of !== actor) { this.mitts.drop(); this.mitts = null; }
    if (!this.mitts) { this.mitts = actor.mitts(); this.mitts.of = actor; this.scene.add(this.mitts); }
    const { y, h } = parry.pick || parry.hand, sway = calm || parry.moved ? 0 : Math.sin(now * 5) * 0.12, was = this.mitts.visible && this.mitts.last ? this.mitts.last : [y, h], lean = [clamp((y - was[0]) * 1.6, -0.5, 0.5), clamp((h - was[1]) * 1.2, -0.4, 0.4)];
    this.mitts.visible = true;
    this.mitts.last = [lerp(was[0], y, 0.3), lerp(was[1], h, 0.3)];
    this.mitts.hands.forEach((hand) => { hand.position.set(0.9, h + sway, y - hand.side * 0.7); hand.rotation.set(-hand.side * 0.2 + lean[0], -Math.atan2(hand.position.z - this.camera.position.z, 0.9 - this.camera.position.x), -0.12 - lean[1], 'YXZ'); });
  }

  hands(actor, ahead) {
    const [left, right] = ['foreL', 'foreR'].map((name) => actor.bones[name].localToWorld(new T.Vector3(0, -0.9, 0.02))), [a, b] = ['foreL', 'foreR'].map((name) => actor.bones[name].getWorldPosition(new T.Vector3()));
    const middle = left.clone().add(right).multiplyScalar(0.5), way = middle.clone().sub(a.add(b).multiplyScalar(0.5)).normalize(), apart = left.distanceTo(right) / 2, need = ROUND * this.ball.steady.scale.x + 0.14;
    return middle.addScaledVector(way, apart < need ? Math.sqrt(need * need - apart * apart) * ahead : 0).setY(middle.y - this.ball.steady.position.y);
  }

  forehead(actor) { actor.group.updateMatrixWorld(true); return actor.bones.head.localToWorld(new T.Vector3(0, 0.82, 0.86 + ROUND * this.ball.steady.scale.x * 0.82)).sub(this.ball.steady.position); }

  apart(seat, actor, name, height, reach) {
    const core = actor.bones[name].localToWorld(new T.Vector3(0, height, 0)).sub(this.ball.steady.position), gap = seat.clone().sub(core), far = gap.length();
    if (far >= reach) return;
    gap.addScaledVector(new T.Vector3(Math.sin(actor.face), 0, Math.cos(actor.face)), (reach - far) * 0.8);
    seat.copy(core).addScaledVector(gap.normalize(), reach);
  }

  boot(owner, actor, seat, size) {
    const pull = new T.Vector3(), { act } = owner;
    if (!owner.wind || !act || act.w == null) return pull;
    const near = smooth(act.w - 0.1, act.w - 0.02, act.t);
    if (near <= 0) return pull;
    actor.group.updateMatrixWorld(true);
    const ball = seat.clone().add(this.ball.steady.position), [gap, way] = ['footL', 'footR'].map((name) => {
      const heel = actor.bones[name].localToWorld(new T.Vector3(0, -0.07, -0.08)), toe = actor.bones[name].localToWorld(new T.Vector3(0, -0.1, 0.26)), line = toe.clone().sub(heel);
      const away = heel.addScaledVector(line, clamp(ball.clone().sub(heel).dot(line) / line.lengthSq(), 0, 1)).sub(ball).setY(0);
      return [away.length() - 0.18 - size, away];
    }).sort((a, b) => a[0] - b[0])[0];
    return way.length() < 0.05 ? pull : pull.copy(way).setLength(1).multiplyScalar(clamp(gap - 0.04, -0.4, 0.4) * near);
  }

  dribble(owner, actor, dt, size) {
    const { group, face, move } = actor, lane = this.lane, turn = Math.atan2(Math.sin(face - lane.face), Math.cos(face - lane.face));
    if (lane.of === owner) lane.face += clamp(turn, -dt * 9, dt * 9); else { const gap = this.seat.clone().sub(group.position); lane.face = gap.length() < 2.6 ? Math.atan2(gap.x, gap.z) : face; }
    const f = new T.Vector3(Math.sin(lane.face), 0, Math.cos(lane.face)), side = new T.Vector3(f.z, 0, -f.x), pace = actor.speed * 1.2;
    if (lane.of !== owner) { const gap = this.seat.clone().sub(group.position); Object.assign(lane, { of: owner, s: clamp(gap.dot(f), 1.1, 2.4), x: clamp(gap.dot(side), -0.3, 0.3), v: 0 }); }
    const striking = !!owner.wind || (move && move.k == 'kick'), calmly = striking || pace < 1.6 || owner.set, stride = strideOf(actor.speed) * 1.2, space = owner.room == null ? 9 : owner.room, open = smooth(4, 8.5, space) * smooth(6.8, 9.8, actor.speed), beat = (stride / Math.max(pace, 1)) * (1 + Math.round(open * 1.4)), roll = stride * (0.068 + open * 0.2);
    if (calmly) { lane.s = lerp(lane.s, 1.2, 1 - Math.exp(-dt * (striking ? 27 : 11))); lane.v = 0; } else { lane.v -= (8 * roll / (beat * beat)) * dt; lane.s += lane.v * dt; }
    lane.x = lerp(lane.x, striking && move ? (move.left ? 0.26 : -0.26) : Math.sign(side.dot(this.camera.position.clone().sub(group.position))) * 0.42, 1 - Math.exp(-dt * 13));
    if (!striking) {
      group.updateMatrixWorld(true);
      ['footL', 'footR'].forEach((name) => {
        [[0, -0.08, 0.3], [0, -0.05, 0.05]].forEach((spot) => {
          const toe = actor.bones[name].localToWorld(new T.Vector3(...spot)).sub(group.position), off = toe.dot(side) - lane.x, up = toe.y - size, thick = size + 0.13, room = thick * thick - off * off - up * up;
          if (room <= 0) return;
          const need = toe.dot(f) + Math.sqrt(room);
          if (lane.s < need) { lane.s = need; if (!calmly && dt > 0) lane.v = Math.max(lane.v, (4 * roll) / beat); }
        });
      });
    }
    const far = 2.5 + open * 2.1;
    if (lane.s > far) { lane.s = lerp(lane.s, far, 1 - Math.exp(-dt * 9)); lane.v = Math.min(lane.v, 0); }
    return group.position.clone().addScaledVector(f, lane.s).addScaledVector(side, lane.x).setY(ROUND);
  }

  roll(match, dt, clock = dt) {
    const { owner } = match.ball, ball = match.ball.bend ? { ...match.ball, y: match.ball.y + match.bendAt(match.ball.x) } : match.ball, speed = Math.hypot(ball.vx, ball.vy), keeper = owner && owner.gk, hop = this.bounce, height = ballHeight(ball.z), size = ROUND * this.ball.steady.scale.x;
    this.ball.wear(match.ballKind || this.place.place.ball, match.st.id == 'potrero' ? 0.35 : 0);
    this.ball.visible = true;
    this.seat = this.seat || new T.Vector3(ball.x, height, ball.y);
    const holder = owner && this.actors.get(owner), mode = !owner ? 'free' : keeper ? 'keeper' : owner.set == 'throw' ? 'throw' : 'feet', seat = new T.Vector3(ball.x, height, ball.y);
    if (holder) holder.group.updateMatrixWorld(true);
    const placedToShoot = match.aim ? !match.aim.head : owner && owner.wind && owner.wind.aim && !match.demo;
    if (mode == 'feet' && placedToShoot) seat.setY(ROUND); else if (mode == 'feet') seat.copy(this.dribble(owner, holder, dt, size)).add(this.boot(owner, holder, seat, size)); else this.lane.of = null;
    if (mode == 'keeper' || mode == 'throw') seat.copy(this.hands(holder, 1));
    const fast = match.key && match.mode == 'fast', headed = !fast && match.ps.find((p) => p.act && p.act.k == 'head' && p.act !== this.headed), punt = !fast && this.mode == 'keeper' && mode == 'free' && ball.lock && ball.lock.gk;
    if (headed) { this.headed = headed.act; this.meet = { actor: this.actors.get(headed), t: 0 }; this.nodder = { actor: this.meet.actor, left: 0.4 }; this.meet.span = clamp(this.seat.distanceTo(this.forehead(this.meet.actor)) / 20, 0.07, 0.15); }
    else if (punt) this.meet = { actor: this.actors.get(ball.lock), t: 0, span: 0.15, foot: true };
    const event = mode !== this.mode || owner !== this.held;
    if (event && !this.meet) this.drift.copy(this.seat).sub(seat);
    if (owner !== this.held) { this.held = owner; if (owner && !match.still) holder.receive(); }
    this.mode = mode;
    const fresh = match.drill && match.aim && match.aim !== this.tried, placed = fresh || this.last && Math.hypot(ball.x - this.last[0], ball.y - this.last[1]) > 4.6;
    this.tried = match.aim;
    this.last = [ball.x, ball.y];
    if (placed || (mode != 'free' && this.seat.distanceTo(seat) > 9)) { this.drift.set(0, 0, 0); this.meet = null; }
    const lag = this.drift.length();
    if (lag > 0) this.drift.setLength(lag - Math.min(lag * (1 - Math.exp(-clock * 14)), (mode == 'free' ? Math.max(7, speed * 0.35) : 15) * clock));
    if (this.meet) {
      const { meet } = this, spot = meet.foot ? meet.actor.group.position.clone().add(new T.Vector3(Math.sin(meet.actor.face) * 1.35, 0.95, Math.cos(meet.actor.face) * 1.35)) : this.forehead(meet.actor);
      meet.t += clock;
      const left = spot.clone().sub(this.seat), far = left.length(), way = this.seat.clone().add(left.setLength(Math.min(far, Math.max(far * clock / Math.max(meet.span - meet.t, 0.016), 14 * clock), 42 * clock)));
      this.drift.copy(way).sub(seat);
      if (meet.t >= meet.span && far < 0.75 || meet.t > meet.span + 0.1 || owner) this.meet = null;
    }
    this.show = lerp(this.show || 0, mode == 'feet' && !placedToShoot && match.still && !match.demo && (match.deciding || match.guard) ? 1 : 0, 1 - Math.exp(-clock * 9));
    if (mode == 'feet' && this.show > 0.01) {
      const { x, z } = holder.group.position, dx = this.camera.position.x - x, dz = this.camera.position.z - z, far = Math.hypot(dx, dz) || 1, hand = (seat.x - x) * -dz + (seat.z - z) * dx < 0 ? -1 : 1;
      seat.lerp(new T.Vector3(x + (dx * 0.75 - hand * dz * 1.35) / far, ROUND, z + (dz * 0.75 + hand * dx * 1.35) / far), this.show);
    }
    seat.add(this.drift);
    if (this.nodder && (this.nodder.left -= clock) > 0 && mode == 'free') this.apart(seat, this.nodder.actor, 'head', 0.6, 0.94 + size); else this.nodder = null;
    if (mode == 'keeper') { if (this.drift.length() > 0.05) this.apart(seat, holder, 'spine', 0.6, 0.98); this.apart(seat, holder, 'head', 0.6, 0.92 + size); }
    const round = seat.clone();
    if (mode == 'free') this.actors.forEach((actor) => { if (actor.move && actor.move.k == 'head') this.apart(round, actor, 'head', 0.6, 0.9 + size); });
    this.push.lerp(round.sub(seat), 1 - Math.exp(-clock * 26));
    seat.add(this.push);
    seat.y = Math.max(seat.y, ROUND);
    const most = Math.max(1.4 * Math.hypot(speed, (ball.vz || 0) * LIFT), 44) * clock * 1.1 + 0.06, leap = seat.distanceTo(this.seat);
    if ((mode == 'feet' || (mode == 'free' && !event)) && !placed && clock > 0 && leap > most && leap < 3) seat.lerpVectors(this.seat, seat, most / leap);
    this.clasp = mode == 'keeper' && !fast ? Math.min(1, (this.clasp || 0) + clock * 3.2) : 0;
    if (this.clasp) seat.lerp(holder.bones.spine.localToWorld(new T.Vector3(0, 0.34, 0.42 + size / 1.2)).sub(this.ball.steady.position), this.clasp * this.clasp * (3 - 2 * this.clasp)).setY(Math.max(seat.y, ROUND));
    const step = seat.clone().sub(this.seat), along = Math.hypot(step.x, step.z);
    if (along > 0.0005 && along < 6 && clock > 0) {
      if (seat.y < ROUND + 0.25) this.spin.set(step.z, 0, -step.x).multiplyScalar(1 / size); else if (mode == 'keeper' || mode == 'throw') this.spin.set(0, 0, 0);
      else if (ball.shot) this.spin.set(-step.z, 0, step.x).multiplyScalar(0.55).setY(-Math.sign(ball.bend ? ball.bend.amt : 0) * Math.sign(ball.vx) * along * 1.1);
      else this.spin.set(step.z, 0, -step.x).multiplyScalar(0.7);
    } else this.spin.set(0, 0, 0);
    const turned = this.spin.length();
    if (turned > 0.0005 && clock > 0) this.ball.skin.rotateOnWorldAxis(this.spin.clone().divideScalar(turned), Math.min(turned, 0.9));
    this.seat.copy(seat);
    this.ball.position.copy(seat);
    this.actors.forEach((actor) => {
      const { move } = actor;
      if (!actor.meet || !move || move.k != 'dive' || !move.save || fast || this.meet) return;
      const phase = phaseOf(move), held = owner && holder === actor, ok = move.save.ok, weight = smooth(ok ? 0.4 : 0.55, 0.94, phase) * (held ? 1 - this.clasp : 1 - smooth(1.02, 1.5, phase));
      if (weight > 0.01 && (held || mode == 'free')) actor.meet(seat.clone().add(this.ball.steady.position), size, weight, ok);
    });
    if (this.clasp) holder.grip(seat.clone().add(this.ball.steady.position), size, Math.min(1, this.clasp * 3));
    const fell = hop.vz < -2 && ball.z < 0.25 && (ball.vz || 0) >= 0 && !keeper, power = clamp(-hop.vz / 13, 0, 1);
    if (fell && dt > 0) {
      const { chip, dust } = this.tone(ball.x, ball.y);
      hop.squash = (0.18 + power * 0.42) * (owner ? 0.35 : 1);
      hop.speed = 0;
      this.soil.print(ball.x, ball.y, 0.7 + power * 0.5, 0.7 + power * 0.5, 0);
      this.puffs.kick(ball.x, ball.y, ball.vx * 0.04, ball.vy * 0.04, 0.3 + power * 0.9, dust, chip);
      this.hear('bounce', power);
    }
    if (dt > 0) { hop.vz = ball.vz || 0; hop.z = ball.z; }
    hop.speed += (-hop.squash * 900 - hop.speed * 22) * dt;
    hop.squash = clamp(hop.squash + hop.speed * dt, -0.3, 0.6);
    const flight = Math.hypot(speed, ball.vz || 0), stretch = keeper ? 0 : clamp((flight - 16) / 90, 0, 0.26) * (1 - clamp(Math.abs(hop.squash) * 3, 0, 1)), { squash } = this.ball;
    if (stretch > 0.01) { const way = new T.Vector3(ball.vx, (ball.vz || 0) * LIFT, ball.vy).normalize(); squash.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), way); squash.scale.set(1 - stretch * 0.45, 1 - stretch * 0.45, 1 + stretch); }
    else { squash.quaternion.identity(); squash.scale.set(1 + hop.squash * 0.42, 1 - hop.squash, 1 + hop.squash * 0.42); if (!keeper) this.ball.position.y -= hop.squash * ROUND; }
    this.ball.steady.quaternion.copy(squash.quaternion).invert();
    this.trail.update({ ...ball, x: seat.x, y: seat.z }, seat.y, match.still ? 0 : flight, this.camera, match.T[ball.last || 0].c1, dt);
    if (this.near > 0.2 || match.still && ball.owner) this.trail.mesh.visible = false;
  }

  shade() {
    const { shades } = this, at = new T.Vector3();
    shades.begin();
    this.actors.forEach((actor) => {
      if (!actor.group.visible || actor.body.material.opacity < 0.3) return;
      ['footL', 'footR'].forEach((name) => { at.setFromMatrixPosition(actor.bones[name].matrixWorld); shades.add(at.x, at.y - 0.2, at.z, 0.62, 0.62); });
      at.setFromMatrixPosition(actor.bones.hips.matrixWorld);
      shades.add(at.x, Math.max(0, at.y - 2.1), at.z, 1.25, 0.36);
    });
    if (this.ball.visible) shades.add(this.ball.position.x, this.ball.position.y - ROUND, this.ball.position.z, 0.5, 0.72);
    shades.end();
  }

  drama(match, dt, now) {
    const { night } = this.place, { ball, cele } = match;
    const threat = !match.demo && ball.x > 72 ? 0.35 : 0;
    this.hype = lerp(this.hype, cele > 0 ? 1 : match.still ? 0.12 : 0.15 + threat, Math.min(1, dt * 3));
    this.place.crowds.forEach((crowd) => { crowd.uniforms.time.value = calm ? 0 : now; crowd.uniforms.hype.value = this.hype; });
    this.place.flags.forEach((cloth) => { cloth.uniforms.time.value = calm ? 0 : now; });
    if (cele > 0 && !this.scored) {
      const side = ball.x > 50 ? 1 : 0, kit = match.T[match.celeTeam];
      this.confetti.burst(side ? 78 : 22, 30, kit.c1, kit.c2);
      const { wave } = this.place.goals[side];
      wave.hit.value.set(side ? W : 0, clamp(ball.z * LIFT, 0.8, BAR), ball.y);
      wave.power.value = 2.4;
      wave.beat.value = 0;
    }
    if (this.place.pecking && (cele > 0 || ball.shot || (!ball.owner && ball.y < 5 && ball.x > 16))) this.place.pecking.startle();
    this.scored = cele > 0;
    this.place.goals.forEach(({ wave }) => { wave.power.value *= Math.exp(-dt * 2.2); wave.beat.value += dt; });
    this.alive(dt, now);
    this.flash = Math.max(0, this.flash - dt * 4.5);
    this.confetti.uniforms.keep.value.set(match.hero && match.cele > 0 ? match.hero.x : -99, 4, match.hero ? match.hero.y : 0);
    this.confetti.update(dt);
    this.smoke.update(dt, night ? (cele > 0 ? 1 : 0.32) : cele > 0 ? 0.6 : 0, match.T[cele > 0 ? match.celeTeam : 0].c1);
    this.puffs.update(dt);
  }

  alive(dt, now) {
    if (!calm) heaven.uDrift.value = (now * 0.006) % 1000;
    const air = this.motes.uniforms, focus = this.near > 0.5 && this.spot ? this.camera.position.clone().lerp(this.spot.at, 0.55) : this.view;
    air.time.value = calm ? 0 : now % 5000;
    air.at.value.set(focus.x, 0, focus.z);
    air.tone.value.set(this.place.place.rim);
    air.power.value = this.place.night ? 0.5 : 0.75;
    air.tall.value = this.height * this.ratio * 0.5;
    this.place.trees.wind(now);
    this.place.movers.forEach((lane) => lane.drive && lane.drive(dt));
    if (this.place.flock) { this.place.flock.uniforms.time.value = calm ? 0 : now; if (!calm) this.place.pecking.live(dt, now % 5000); }
    this.blades.move(this.view.x, this.view.z + 4, now);
  }

  special(match, dt) {
    const { special: now, ball } = match, { zoned } = this.cinema;
    if (!zoned) return;
    if (match.demo || this.fresh && !now) this.zone.shown = null;
    const on = this.zone.follow(match.demo ? null : now, dt, match.still, calm), { sun } = this.lights, seat = this.seat || this.ball.position;
    this.dusk = lerp(this.dusk || 0, on && !this.zone.crack ? 1 : 0, 1 - Math.exp(-dt * 7));
    if (on && !this.heart) this.heart = new T.Vector3(seat.x, 0, seat.z);
    if (!on) this.heart = null;
    if (on && now && now.t != null && !this.launched) { this.launched = true; this.flash = calm ? 0 : 0.45; this.bursts.pop(seat.x, seat.y, seat.z, 2.1, TONES[now.k].hot, 0.45, true); }
    if (!on) this.launched = false;
    if (on && this.dusk > 0.02) this.trail.mesh.visible = false;
    if (!sun.plain) sun.plain = sun.intensity;
    sun.intensity = sun.plain * (1 - this.dusk * 0.25);
    this.zone.feed(zoned, { camera: this.camera, seat: this.ball.position, ball: this.ball.position, heart: this.heart || seat, flying: ball.shot && !ball.owner, dt });
  }

  hits(match, dt) {
    const { bursts, seat } = this, { ball } = match, holder = ball.owner, was = this.held2;
    bursts.group.visible = true;
    bursts.update(dt);
    this.trail.wide = lerp(1.9, 1, this.near);
    if (match.demo || !seat || this.snap) { this.held2 = holder; this.fired = ball.shot; this.struck = ball.wood; return; }
    const spot = this.spark || seat, pop = (wide, tint, life, bits = 0) => {
      if (calm) return;
      bursts.pop(spot.x, spot.y, spot.z, wide, tint, life);
      for (let i = 0; i < bits; i++) { const way = (i / bits) * 6.28 + this.puffs.seed(); this.puffs.add('chip', spot.x, spot.y, spot.z, Math.cos(way) * (3 + this.puffs.seed() * 4), 3 + this.puffs.seed() * 5, Math.sin(way) * (3 + this.puffs.seed() * 4), 0.12 + this.puffs.seed() * 0.12, 0.35 + this.puffs.seed() * 0.25, i % 2 ? '#ffffff' : tint); }
    };
    if (ball.shot && !this.fired) pop(lerp(2.5, 1.15, this.near), '#ffd23f', 0.24, 7);
    else if (was && !holder && !ball.shot) pop(1.1, '#ffe9a8', 0.18);
    if (holder && holder !== was) {
      const actor = this.actors.get(holder), stolen = this.team2 != null && this.team2 !== holder.t;
      if (actor) actor.bump(stolen ? 3 : 1.8);
      if (stolen && !holder.gk && this.near < 0.5) pop(2.3, '#ffd23f', 0.26, 8);
    }
    if (was && !holder) { const actor = this.actors.get(was); if (actor) actor.bump(-1.6); }
    if (ball.wood && ball.wood !== this.struck) pop(2, '#ffd23f', 0.28, 8);
    if (holder) this.team2 = holder.t;
    Object.assign(this, { held2: holder, fired: ball.shot, struck: ball.wood });
    this.spark = seat.clone();
  }

  rival(match) {
    const apart = (a, b) => { const p = new T.Color(a), q = new T.Color(b); return Math.hypot(p.r - q.r, p.g - q.g, p.b - q.b); }, [own, other] = match.T;
    if (this.foe && this.foe.of === match) return this.foe.tint;
    this.foe = { of: match, tint: [other.c1, other.c2, '#1f6bff'].find((tint) => tint && [own.c1, '#4c9a38', '#ffd23f', '#ffffff'].every((taken) => apart(tint, taken) > 0.5)) || '#1f6bff' };
    return this.foe.tint;
  }

  choices(match, now) {
    const { marks } = this, player = match.ctrl;
    marks.begin(match.dim > 0.2 || !!match.guard);
    this.ball.ghost.visible = !match.demo && match.cele <= 0 && this.near < 0.05;
    if (!match.demo && match.cele <= 0 && this.near < 0.5) match.ps.forEach((person) => {
      const actor = this.actors.get(person);
      if (person.out || !actor || !actor.group.visible) return;
      marks.base(person.x, person.y, 1.4, person.t ? this.rival(match) : match.T[0].c1, actor.body.material.opacity * (1 - this.near * 2));
    });
    const mate = match.team ? match.team(0) : [];
    if (match.deciding && player) {
      if (!match.aim) marks.ring(player.x, player.y, 1.7, GOLD, 0.24);
      mate.forEach((other) => {
        if (other.gk || other === player || match.aim || !(other === match.sel || match.offers.includes(other))) return;
        const picked = other === match.sel, pulse = calm ? 0 : Math.sin(now * 5) * 0.12;
        marks.ring(other.x, other.y, picked ? 2.1 + pulse : 1.8, riskTone(match.laneRisk(player, other), picked ? GOLD : '#ffffff'), picked ? 0.34 : 0.22, picked ? 1 : 0.9);
      });
      if (match.sel) {
        const risk = match.laneRisk(player, match.sel), spot = match.meetSpot(player, match.sel);
        marks.arrow(player.x, player.y, spot.x, spot.y, riskTone(risk), { thick: 0.26, dash: risk > 0.6 ? 1.6 : 0 });
        if (Math.hypot(spot.x - match.sel.x, spot.y - match.sel.y) > 2.6) { marks.arrow(match.sel.x, match.sel.y, spot.x, spot.y, '#ffffff', { thick: 0.2, dash: 1.5 }); marks.ring(spot.x, spot.y, 1, riskTone(risk), 0.22); }
      }
      const { press } = match;
      if (press && press.from == 'run' && press.key) { marks.arrow(player.x, player.y, press.x, press.y, GOLD, { thick: 0.24, dash: 1.6 }); marks.ring(press.x, press.y, 1.7, GOLD, 0.24); }
      const plan = match.drawnPass();
      if (plan) {
        const tone = riskTone(plan.risk);
        marks.arrow(plan.q.x, plan.q.y, plan.to.x, plan.to.y, '#ffffff', { thick: 0.2, dash: 1.5, shift: calm ? 0 : now * 6 });
        marks.arrow(player.x, player.y, plan.to.x, plan.to.y, tone, { thick: 0.28 });
        marks.ring(plan.to.x, plan.to.y, 1.9, tone, 0.28);
      }
      if (match.canAim(player) && !match.aim) marks.goal(match.goalOn ? 0.75 : calm ? 0.45 : 0.36 + Math.sin(now * 5) * 0.2);
    } else if (match.guard) {
      const { o, picks } = match.guard, tell = match.guardTell(), pulse = calm ? 0 : Math.sin(now * 5) * 0.14;
      if (tell) { const dash = tell.run ? 1.6 : 0; marks.arrow(o.x, o.y, tell.x, tell.y, '#ffffff', { thick: 0.78, dash }); marks.arrow(o.x, o.y, tell.x, tell.y, '#ff4a3d', { thick: 0.52, dash }); }
      picks.forEach((other) => { const spot = match.guardGoes(other); marks.ring(spot.x, spot.y, (other === match.sel ? 2.4 : 2.1) + pulse, other === match.sel ? GOLD : '#ffffff', 0.3); });
    } else if (!match.demo) {
      const { trail } = match;
      if (trail) {
        const alpha = clamp(trail.t / 0.6, 0, 1) * 0.85;
        if (trail.k != 'shot') marks.arrow(trail.x0, trail.y0, trail.x, trail.y, riskTone(trail.risk), { thick: 0.2, dash: trail.k == 'run' || trail.risk > 0.6 ? 1.6 : 0, alpha });
        if (trail.to && match.ball.owner !== trail.to) marks.ring(trail.to.x, trail.to.y, 1.8, GOLD, 0.24, alpha);
        if (trail.k == 'run') marks.ring(trail.x, trail.y, 1.7, GOLD, 0.22, alpha);
      }
      if (player && match.cele <= 0 && !match.eye && !this.near && !(match.key && match.ball.owner && match.ball.owner.t) && !(match.trail && match.trail.to && match.key) && !(match.key && match.mode != 'atk')) marks.ring(player.x, player.y, 1.55, GOLD, 0.2);
    }
    if (!match.ball.owner && match.ball.z > 0.4) marks.ring(match.ball.x, match.ball.y + match.bendAt(match.ball.x), 0.3, '#1b1220', 0.3, clamp(0.5 - match.ball.z * 0.07, 0.2, 0.45));
    marks.end();
  }

  frame(match, target, plan) {
    if (this.lost) return null;
    const time = performance.now(), dt = clamp(match.frames ? match.frames / 60 : (time - this.clock) / 1000, 0, 0.05), now = time / 1000;
    this.clock = time;
    glow.value = 0.26;
    this.ball.plain(lerp(2, this.spot && this.spot.k == 'save' ? 1.8 : 1.3, this.near || 0));
    this.attach(target);
    this.build(match);
    const people = this.cast(match);
    this.place.near.visible = false;
    this.trophy.visible = false;
    this.place.crowds.forEach((crowd) => { crowd.uniforms.clear.value = 0; });
    const back = Math.max(0, this.view.dist - 60) * (1 - this.near);
    this.scene.fog.near = 46 + back;
    this.scene.fog.far = 460 + back;
    this.aimCamera(match, plan, dt);
    this.place.near.visible = this.near > 0.9 && this.camera.position.z < 60;
    this.lights.halo.position.copy(this.lights.halo.behind);
    this.lights.halo.intensity = lerp(1.3, 2.6, Math.max(this.near, match.cele > 0 ? 0.8 : 0));
    const paused = match.paused ? 0 : dt;
    this.act(match, people, paused, now);
    this.hits(match, paused);
    this.drama(match, paused, now);
    this.choices(match, now);
    this.light();
    this.shade();
    this.soil.update(paused);
    this.special(match, paused);
    this.draw(match);
    this.pace(time);
    return this.lensOf();
  }

  world(target, scene) {
    if (this.lost) return false;
    const time = performance.now(), dt = clamp((time - this.clock) / 1000, 0, 0.05), now = time / 1000;
    this.clock = time;
    this.attach(target);
    const set = setOf(scene.kind), before = this.world3, moved = !before || before.key !== scene.key, travelled = !before || before.kind !== scene.kind;
    const fake = { st: scene.st, grass: scene.grass, crowd: scene.crowd, T: scene.teams, ball: {}, deciding: false };
    if (!before) { this.clear(); this.match = null; this.travel = null; this.confetti.uniforms.age.value = 99; }
    const placed = this.placeKey;
    this.build(fake);
    if (moved) {
      const wanted = new Map(scene.cast.map((person, i) => [person.key, { person, spot: set.spots[i] }]));
      this.actors.forEach((actor, key) => { if (!wanted.has(key)) { actor.remove(); this.actors.delete(key); } });
      wanted.forEach(({ person, spot }, key) => {
        if (this.actors.has(key) || !spot) return;
        const { look, kit, number } = this.describe(person, scene.teams[person.t] || scene.teams[0]), actor = new Player(look, kit, number, !!person.gk, true);
        actor.group.scale.setScalar(1.2);
        actor.weather(this.place.place.dirt, 0.3 * (1 - scene.grass), 0.1);
        this.scene.add(actor.group);
        this.actors.set(key, actor);
      });
      if (travelled && before && placed === this.placeKey && !calm) this.travel = { from: { ...this.view }, at: time }; else if (placed !== this.placeKey) this.travel = null;
      this.world3 = { key: scene.key, kind: scene.kind, since: time };
      if (set.burst && travelled && !calm) this.confetti.burst(set.wide[0][0], set.wide[0][1] - 3, scene.teams[0].c1, scene.teams[0].c2);
    }
    this.marks.begin(false);
    this.marks.end();
    this.place.near.visible = false;
    glow.value = 0.3;
    this.ball.plain(false);
    this.lights.halo.position.copy(this.lights.halo.ahead);
    this.lights.halo.intensity = 2.4;
    const play = juggle(calm ? 0.33 : now);
    this.ball.visible = false;
    this.ball.wear(scene.ball || this.place.place.ball, 0);
    this.ball.squash.quaternion.identity();
    this.ball.steady.quaternion.identity();
    this.ball.squash.scale.setScalar(1);
    scene.cast.forEach((person, i) => {
      const actor = this.actors.get(person.key), spot = set.spots[i];
      if (!actor || !spot) return;
      const [x, z, face, pose] = spot, sad = pose == 'sad', stance = sad ? null : calm && pose == 'juggle' ? 'boot' : pose;
      actor.group.position.set(window.innerHeight > window.innerWidth ? spot[4] ?? x : x, 0, z);
      actor.face = face;
      actor.group.rotation.y = face;
      actor.pose({ speed: 0, mood: sad ? 'sad' : null, stance: pose == 'party' ? null : stance, cheer: pose == 'party' ? 1 : 0, lead: 0, play, top: 0.7, gaze: 0, watch: stance == 'juggle' ? clamp((play.at[1] - 1.9) * 0.16, -0.3, 0.12) : null }, dt, now);
      if (stance == 'boot' && !this.ball.visible) { this.ball.visible = true; this.ball.position.set(x + Math.sin(face) * 1.0 - Math.cos(face) * 0.36, ROUND, z + Math.cos(face) * 1.0 + Math.sin(face) * 0.36); }
      if (stance == 'juggle') {
        const [px, py, pz] = play.at, c = Math.cos(face), n = Math.sin(face);
        this.ball.visible = true;
        this.ball.position.set(x + (px * c + pz * n) * 1.2, py * 1.2, z + (pz * c - px * n) * 1.2);
        this.ball.skin.rotateOnWorldAxis(new T.Vector3(c, 0, -n), -dt * play.turn);
      }
    });
    this.trophy.visible = !!set.prop;
    if (set.prop) { this.trophy.position.set(set.prop[0], 0, set.prop[1]); this.trophy.rotation.y = calm ? 0.4 : Math.sin(now * 0.3) * 0.3; }
    this.bursts.group.visible = false;
    this.trail.mesh.visible = false;
    this.puffs.update(dt);
    this.confetti.update(dt);
    this.smoke.update(dt, this.place.night ? 0.5 : 0, scene.teams[0].c1);
    this.place.crowds.forEach((crowd) => { crowd.uniforms.time.value = calm ? 0 : now; crowd.uniforms.hype.value = 0.3; });
    this.place.flags.forEach((cloth) => { cloth.uniforms.time.value = calm ? 0 : now; });
    const shot = shotOf(scene.kind, this.width, this.height, now, scene.room), { travel } = this;
    if (travel) {
      const t = (time - travel.at) / 620;
      ['x', 'z', 'y', 'dist', 'tilt', 'yaw', 'sx', 'sy'].forEach((key) => { this.view[key] = ease(travel.from[key] || 0, shot[key], t); });
      if (t >= 1) this.travel = null;
    } else Object.assign(this.view, shot);
    this.fresh = true;
    const haze = scene.kind == 'ground' ? this.view.dist : 0;
    this.place.crowds.forEach((crowd) => { crowd.uniforms.clear.value = this.view.dist; });
    this.scene.fog.near = 120 + haze;
    this.scene.fog.far = 460 + haze * 2.4;
    this.place3(this.view, 0);
    this.camera.setViewOffset(this.width, this.height, -this.view.sx * this.width, this.view.sy * this.height, this.width, this.height);
    this.camera.updateMatrixWorld();
    this.alive(dt, now);
    this.light();
    this.shade();
    this.soil.update(dt);
    const { renderer, camera, cinema } = this;
    renderer.info.reset();
    cinema.begin();
    camera.layers.set(0);
    renderer.render(this.scene, camera);
    const wide = scene.kind == 'ground';
    cinema.end(camera, { wet: damp.value > 0.5, nooks: 1, bloom: 0.32, blur: wide ? 0.35 : 1, focus: this.view.dist, span: wide ? 60 : 5.5, edge: this.place.place.edge });
    this.camera.clearViewOffset();
    this.pace(time);
    return true;
  }

  draw(match) {
    const { renderer, camera, scene, cinema } = this;
    renderer.info.reset();
    cinema.begin();
    camera.layers.set(0);
    renderer.render(scene, camera);
    if (match.dim > 0.02 && !match.demo) {
      const at = this.project(match.ctrl ? match.ctrl.x : 50, match.ctrl ? match.ctrl.y : 32, 1.5);
      this.veil.uniforms.power.value = match.dim * 0.55;
      this.veil.uniforms.ratio.value = this.width / this.height;
      this.veil.uniforms.at.value.set(at[0] / this.width, 1 - at[1] / this.height);
      renderer.render(this.veil, camera);
      renderer.render(this.marks.scene, camera);
      const { fog, background } = scene;
      scene.background = null;
      camera.layers.set(1);
      renderer.render(scene, camera);
      camera.layers.set(0);
      Object.assign(scene, { fog, background });
      if (match.guard || match.deciding) { camera.layers.set(2); renderer.render(this.marks.scene, camera); camera.layers.set(0); }
    } else renderer.render(this.marks.scene, camera);
    const party = match.cele > 0, close = this.near > 0.5 ? this.depth() : null;
    cinema.end(camera, { wet: damp.value > 0.5, nooks: touch ? 0 : 0.85, bloom: 0.45, blur: close ? (this.spot && this.spot.k == 'save' ? 0 : smooth(0.5, 1, this.near)) : match.still ? 0 : (party ? 1 : 0.42) * (1 - smooth(0, 0.5, this.near)), focus: this.view.dist, span: this.view.dist * (party ? 0.26 : 1.1), ...close, edge: this.place.place.edge * 0.6, lift: 1.36, vivid: 1, flash: this.flash });
  }

  depth() {
    const { spot, camera } = this, { elements } = camera.matrixWorld, tall = Math.tan((camera.fov * Math.PI) / 360);
    if (!spot || spot.k != 'aim') { const reach = 22; return { focus: reach / 2, span: reach / 2, fall: 34 }; }
    return { wall: new T.Vector4(W + 4.2 - camera.position.x, -elements[8], elements[0] * tall * camera.aspect, elements[4] * tall), fall: 9 };
  }

  project(x, y, height = 0) {
    const point = new T.Vector3(x, height, y).project(this.camera);
    return [((point.x + 1) / 2) * this.width, ((1 - point.y) / 2) * this.height];
  }

  ground(px, py) {
    const from = this.camera.position, ray = new T.Vector3((px / this.width) * 2 - 1, 1 - (py / this.height) * 2, 0.5).unproject(this.camera).sub(from).normalize();
    const far = ray.y < -0.01 ? -from.y / ray.y : 400;
    return { x: from.x + ray.x * far, y: from.z + ray.z * far };
  }

  mouth(px, py, plane = W) {
    const from = this.camera.position, ray = new T.Vector3((px / this.width) * 2 - 1, 1 - (py / this.height) * 2, 0.5).unproject(this.camera).sub(from);
    if (ray.x < 1e-6) return null;
    const far = (plane - from.x) / ray.x;
    return { y: from.z + ray.z * far, h: from.y + ray.y * far };
  }

  lensOf() {
    return {
      P: (x, y, height) => this.project(x, y, height),
      scale: (x, y) => { const a = this.project(x, y), b = this.project(x + 1, y); return Math.hypot(b[0] - a[0], b[1] - a[1]); },
      ground: (px, py) => this.ground(px, py),
      mouth: (px, py, plane) => this.mouth(px, py, plane),
    };
  }

  pace(time) {
    const spent = time - (this.before || time);
    this.before = time;
    if (spent > 200 || document.hidden) return;
    this.slow = lerp(this.slow, spent, 0.04);
    this.watched = (this.watched || 0) + 1;
    if (this.watched < 80 || this.slow < 25) return;
    this.watched = 0;
    this.slow = 16;
    if (this.ratio > 1.4) this.ratio = Math.max(1.4, this.ratio - 0.35);
    else if (this.cinema.rich) this.cinema.rich = false;
    else if (this.blades.visible) this.blades.visible = false;
    else if (this.ratio > 1) this.ratio = Math.max(1, this.ratio - 0.35);
  }

  shoot(scene, camera, width, height, canvas, look = {}) {
    if (!this.photo) { this.photo = new Cinema(this.renderer); this.paper = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }); }
    const { photo, paper } = this, pixels = new Uint8Array(width * height * 4), extra = this.renderer.shadowMap;
    photo.resize(width, height);
    paper.setSize(width, height);
    this.renderer.setClearColor('#000000', 0);
    photo.begin();
    extra.needsUpdate = true;
    this.renderer.render(scene, camera);
    photo.end(camera, { bloom: 0, edge: 0, cut: true, ...look }, paper);
    this.renderer.readRenderTargetPixels(paper, 0, 0, width, height, pixels);
    this.renderer.setClearColor('#0b0a16', 1);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d'), image = ctx.createImageData(width, height), line = width * 4;
    for (let y = 0; y < height; y++) image.data.set(pixels.subarray((height - 1 - y) * line, (height - y) * line), y * line);
    ctx.putImageData(image, 0, 0);
  }

  portrait(person, team, canvas, wide = 96, tall = 104, options = {}) {
    if (this.lost) return;
    const ratio = Math.min(devicePixelRatio || 1, 2), width = Math.round(wide * ratio), height = Math.round(tall * ratio);
    const { look, kit, number } = this.describe(person, team), actor = new Player(look, kit, number, !!person.gk, true);
    const scene = new T.Scene(), sun = new T.DirectionalLight('#ffe9c8', 3), fill = new T.DirectionalLight('#a9c8ff', 2.4);
    scene.environment = this.air('studio');
    scene.environmentIntensity = 0.8;
    sun.position.set(-3, 5, 6);
    fill.position.set(4, 4, -5);
    actor.face = options.face ?? 0.32;
    actor.seed = look.seed % 97;
    actor.group.rotation.y = actor.face;
    actor.pose({ speed: 0, phase: 0, stance: 'arms', top: 1, look: 0, gaze: 0 }, 0, look.seed % 7);
    if (options.full) actor.pose({ speed: 0, phase: 0, cheer: options.cheer }, 0, 0.26);
    if (options.joy) actor.delight();
    if (options.glare) actor.glare();
    if (options.act) options.act(actor);
    scene.add(sun, fill, actor.group);
    const camera = new T.PerspectiveCamera(22, width / height, 0.1, 50), head = actor.crown(), [eye, far] = options.full ? [2.45, 14] : [head.y + 0.45, (options.near || 3.1) * 2.55], middle = options.full ? 0 : head.x;
    camera.position.set(middle, eye + 0.4, far);
    camera.lookAt(middle, eye, 0);
    const warm = rim.value.getHexString(), dim = glow.value;
    glow.value = 0.2;
    rim.value.set('#fff0d0');
    this.shoot(scene, camera, width, height, canvas, { nooks: 1 });
    rim.value.set(`#${warm}`);
    glow.value = dim;
    actor.remove();
  }

  turf(st, grass, canvas) {
    if (this.lost) return;
    const scene = new T.Scene(), ground = pitch(st.id, grass, 10), camera = new T.OrthographicCamera(-32, 32, 30.5, -30.5, 1, 90);
    camera.up.set(1, 0, 0);
    camera.position.set(23.8, 60, 32);
    camera.lookAt(23.8, 0, 32);
    scene.add(ground, new T.HemisphereLight('#ffffff', '#ffffff', 3));
    this.shoot(scene, camera, 768, 732, canvas);
    dispose(ground);
  }

  postcard(st, grass, fans, kit, canvas) {
    if (this.lost) return;
    photograph(this.renderer, this.describe, kit, this.air('studio'));
    const scene = new T.Scene(), place = PLACES[st.id], built = stadium(st, grass, fans, kit, false), lights = lamps(place);
    built.near.visible = false;
    scene.environment = this.air(st.id);
    scene.environmentIntensity = place.air;
    built.crowds.forEach((crowd) => { crowd.uniforms.hype.value = 0.5; crowd.uniforms.time.value = 3; });
    lights.sun.target.position.set(50, 0, 32);
    lights.sun.position.set(50, 0, 32).addScaledVector(lights.sun.aim, 120);
    Object.assign(lights.sun.shadow.camera, { left: -74, right: 74, top: 60, bottom: -60 });
    lights.sun.shadow.camera.updateProjectionMatrix();
    scene.fog = new T.Fog(place.fog, 140, 520);
    scene.add(built.root, lights);
    const width = 640, height = 360, camera = new T.PerspectiveCamera(30, width / height, 1, 900);
    camera.position.set(6, 50, 132);
    camera.lookAt(50, 6, 24);
    this.shoot(scene, camera, width, height, canvas, { bloom: 0.5, edge: 0.25 });
    dispose(built.root);
    lights.sun.shadow.map?.dispose();
  }
}

export { HAIRS, SKINS, maneOf } from './players.js';
export { skin } from './figure.js';
export { BALLS } from './ball.js';

export function start(describe) {
  try {
    return new Engine(describe);
  } catch (error) {
    return null;
  }
}
