import * as T from 'three';
import { W, H, G0, G1, LIFT, BAR, clamp, lerp, calm, rim, glow, dispose, clay } from './core.js';
import { Player } from './players.js';
import { makeBall, ballHeight, BALLS } from './ball.js';
import { stadium, sky } from './stadium.js';
import { pitch, Ground, turfBlades } from './pitch.js';
import { dropFacades } from './town.js';
import { PLACES } from './places.js';
import { Marks } from './marks.js';
import { Cinema } from './cinema.js';
import { shotOf, setOf, trophy, ease } from './scenes.js';
import { Confetti, Smoke, Puffs, Shades, Trail, veil } from './fx.js';

const FOV = 26, GOLD = '#ffd23f';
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
  halo.position.set(-Math.sign(sun.aim.x) * 0.75, 0.62, -1);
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
    this.ratio = Math.min(devicePixelRatio || 1, 2);
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(FOV, 1.6, 1, 900);
    this.actors = new Map();
    this.ball = makeBall();
    this.marks = new Marks();
    this.confetti = new Confetti(touch ? 700 : 1300);
    this.smoke = new Smoke();
    this.puffs = new Puffs();
    this.shades = new Shades();
    this.soil = new Ground(this.renderer, !touch);
    this.trophy = trophy();
    this.trophy.visible = false;
    this.bounce = { squash: 0, speed: 0, z: 0, vz: 0 };
    this.hear = () => {};
    this.trail = new Trail();
    this.veil = veil();
    this.scene.add(this.ball, this.confetti.mesh, this.smoke.mesh, this.puffs.mesh, this.shades.mesh, this.trail.mesh, this.trophy);
    this.view = { x: 50, z: 32, dist: 90, tilt: 0.8, yaw: 0, y: 1 };
    this.clock = performance.now();
    this.slow = 0;
    this.flash = 0;
    this.hype = 0;
    this.still = null;
    canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; });
  }

  attach(target) {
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
      const dome = sky(studio ? { sky: ['#8fb4e8', '#ffe2bd', '#fff4dc'], land: '#8a6a50', stars: 0.3 } : place);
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
    this.place = stadium(match.st, match.grass, match.crowd, kit, !touch, this.soil.stamp);
    this.soil.wipe();
    this.puffs.list = [];
    this.blades = turfBlades(this.place.field.material.map, this.soil.stamp, touch ? 24000 : 60000, 0.17 + match.grass * 0.06, touch ? 4 : 7);
    this.scene.add(this.blades);
    this.scene.environment = this.air(match.st.id);
    this.scene.environmentIntensity = this.place.place.air;
    this.lights = lamps(this.place.place);
    this.scene.fog = new T.Fog(this.place.place.fog, 120, 460);
    rim.value.set(this.place.place.rim);
    this.scene.add(this.place.root, this.lights);
    this.placeKey = key;
    this.shadowAt = null;
  }

  clear() {
    this.actors.forEach((actor) => actor.remove());
    this.actors.clear();
  }

  cast(match) {
    if (this.match !== match) {
      this.clear();
      this.world3 = null;
      this.match = match;
      this.trail.points = [];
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
    } else if (match.cele > 0) {
      const side = match.ball.x > 50 ? 1 : -1, turn = calm ? 0.35 : 0.2 + (2.4 - match.cele) * 0.16;
      const hero = match.ps.find((p) => p === match.ball.lock) || match.ps.find((p) => p.t === match.celeTeam && !p.gk);
      goal = { x: lerp(hero ? hero.x : match.ball.x, side > 0 ? 96 : 4, 0.35), z: lerp(hero ? hero.y : 32, 32, 0.3), y: 3.4, dist: 54, tilt: 0.24, yaw: -side * turn };
    } else {
      const dist = this.height / (2 * Math.tan((FOV * Math.PI) / 360) * plan.s);
      const tilt = match.deciding ? 0.7 : near ? 0.5 : 0.62;
      goal = { x: plan.x, z: plan.y - 3, y: 1, dist, tilt, yaw: near && match.mode == 'atk' ? -0.13 : near ? 0.1 : 0 };
    }
    if (match.deciding && !match.demo && match.ctrl) goal = this.frameChoice(match, goal);
    const ease = this.fresh || calm && match.cele <= 0 ? 1 : 1 - Math.exp(-dt * (match.cele > 0 ? 2.6 : 6));
    ['x', 'z', 'y', 'dist', 'tilt', 'yaw'].forEach((key) => { view[key] = lerp(view[key], goal[key], ease); });
    this.fresh = false;
    this.place3(view, match.shake > 0 ? match.shake : 0);
  }

  frameChoice(match, goal) {
    if (this.choice && this.choice.of === match.fit && this.choice.size === this.size) return this.choice.goal;
    const { ctrl } = match, points = [[ctrl.x, ctrl.y, 6], [ctrl.x, ctrl.y, 0]];
    if (match.canAim(ctrl)) points.push([W + 1, G0, BAR + 1], [W + 1, G1, 0], [W + 1, G1, BAR]);
    match.team(0).forEach((mate) => { if (!mate.gk && Math.hypot(mate.x - ctrl.x, mate.y - ctrl.y) < 35) points.push([mate.x, mate.y, 5.4], [mate.x, mate.y, 0]); });
    const kept = { ...this.view }, span = this.height / (2 * Math.tan((FOV * Math.PI) / 360));
    const near = span / 15, far = span / 8.6, pad = { left: 46, right: 46, top: 66, bottom: 74 };
    const next = { ...goal, dist: (near + far) / 2 };
    for (let pass = 0; pass < 9; pass++) {
      this.place3(next, 0);
      const seen = points.map(([x, y, height]) => this.project(x, y, height));
      const xs = seen.map(([x]) => x), ys = seen.map(([, y]) => y);
      const box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const grow = Math.max((box[1] - box[0]) / (this.width - pad.left - pad.right), (box[3] - box[2]) / (this.height - pad.top - pad.bottom));
      const unit = span / next.dist;
      next.x += ((box[0] + box[1]) / 2 - (this.width + pad.left - pad.right) / 2) / unit;
      next.z += ((box[2] + box[3]) / 2 - (this.height + pad.top - pad.bottom) / 2) / (unit * Math.sin(next.tilt));
      next.dist = clamp(next.dist * grow, near, far);
    }
    this.place3(kept, 0);
    this.choice = { of: match.fit, size: this.size, goal: next };
    return next;
  }

  place3(view, shake) {
    const jolt = () => (Math.random() - 0.5) * shake * 1.4, flat = Math.cos(view.tilt) * view.dist;
    this.camera.position.set(view.x + Math.sin(view.yaw) * flat + jolt(), view.y + Math.sin(view.tilt) * view.dist + jolt(), view.z + Math.cos(view.yaw) * flat);
    this.camera.lookAt(view.x, view.y, view.z);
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
    const { ball } = match, frozen = match.deciding && !match.demo, dt = frozen ? 0 : clock;
    people.forEach((person) => {
      const actor = this.actors.get(person);
      actor.group.visible = !person.out;
      if (person.out) return;
      actor.group.position.set(person.x, 0, person.y);
      const { act } = person, aiming = frozen && person === match.ctrl && match.aim && match.aim.on;
      if (frozen && !aiming && !this.fresh && actor.posed) { actor.posed = true; return; }
      if (aiming) actor.turn(W - person.x, match.aim.y - person.y, clock);
      else if (act && act.k == 'slide') actor.turn(act.dx, act.dy, dt * 3);
      else if (act && act.k == 'dive') actor.turn(person.t ? -1 : 1, 0, dt * 2);
      else actor.turn(person.fx, person.fy, dt);
      const vx = person.vx || 0, vy = person.vy || 0, dx = ball.x - person.x, dy = ball.y - person.y, near = Math.hypot(dx, dy);
      const wanted = Math.atan2(dx, dy) - actor.face, gaze = near < 1.6 ? 0 : clamp(Math.atan2(Math.sin(wanted), Math.cos(wanted)), -1.25, 1.25);
      const party = match.cele > 0 && !person.ref;
      actor.pose({
        speed: Math.hypot(vx, vy), velocity: { x: vx, y: vy }, act: person.act, stun: person.stun, ballZ: ball.z,
        gaze: Math.abs(wanted) > 9 ? 0 : gaze, nod: near < 1.6 && ball.owner === person ? 0.28 : 0, alert: person.ref ? 0.1 : clamp(1.25 - near / 34, 0.15, 1),
        cheer: party && person.t === match.celeTeam && !(match.cele > 2.05 && person === ball.lock), lead: person === ball.lock, mood: party && person.t !== match.celeTeam ? 'sad' : '',
        hold: person.set == 'throw', carry: person.gk && ball.owner === person, cock: aiming ? match.aimPower() : null,
      }, aiming ? clock : dt, now);
      actor.posed = true;
    });
    this.roll(match, dt);
  }

  tone(x, z) {
    const { soil } = this.place.field, i = (clamp(Math.round(z + 9), 0, 81) * 118 + clamp(Math.round(x + 9), 0, 117)) * 4, [r, g, b] = [soil[i], soil[i + 1], soil[i + 2]], bare = g <= r + 6;
    return { bare, chip: `rgb(${r},${g},${b})`, dust: bare ? this.place.place.dust : `rgb(${(r + 150) >> 1},${(g + 150) >> 1},${(b + 100) >> 1})` };
  }

  step(actor, side, power) {
    actor.group.updateMatrixWorld(true);
    const foot = actor.bones[side > 0 ? 'footL' : 'footR'].getWorldPosition(new T.Vector3()), { face } = actor;
    this.soil.print(foot.x + Math.sin(face) * 0.12, foot.z + Math.cos(face) * 0.12, 0.34, 0.74, face);
    const { bare, chip, dust } = this.tone(foot.x, foot.z);
    if (power > (bare ? 0.25 : 0.55)) this.puffs.kick(foot.x, foot.z, Math.sin(face), Math.cos(face), power * (bare ? 0.55 : 0.3), dust, chip);
    this.hear('step', power);
  }

  roll(match, dt) {
    const { ball } = match, speed = Math.hypot(ball.vx, ball.vy), keeper = ball.owner && ball.owner.gk, hop = this.bounce, height = keeper ? 2.5 : ballHeight(ball.z);
    this.ball.wear(match.ballKind || this.place.place.ball, match.st.id == 'potrero' ? 0.35 : 0);
    this.ball.visible = true;
    this.ball.position.set(ball.x, height, ball.y);
    if (keeper) { const { face } = this.actors.get(ball.owner); this.ball.position.x = ball.owner.x + Math.sin(face) * 0.85; this.ball.position.z = ball.owner.y + Math.cos(face) * 0.85; }
    if (!match.deciding && speed > 0.4 && !keeper) this.ball.skin.rotateOnWorldAxis(new T.Vector3(ball.vy / speed, 0, -ball.vx / speed).normalize(), Math.min(speed * dt * 1.5, 1));
    const fell = hop.vz < -2 && ball.z < 0.25 && (ball.vz || 0) >= 0 && !keeper, power = clamp(-hop.vz / 13, 0, 1);
    if (fell && dt > 0) {
      const { chip, dust } = this.tone(ball.x, ball.y);
      hop.squash = 0.18 + power * 0.42;
      hop.speed = 0;
      this.soil.print(ball.x, ball.y, 0.7 + power * 0.5, 0.7 + power * 0.5, 0);
      this.puffs.kick(ball.x, ball.y, ball.vx * 0.04, ball.vy * 0.04, 0.3 + power * 0.9, dust, chip);
      this.hear('bounce', power);
    }
    if (dt > 0) { hop.vz = ball.vz || 0; hop.z = ball.z; }
    if (ball.owner !== this.held) { this.held = ball.owner; if (ball.owner && !match.deciding) this.actors.get(ball.owner).receive(); }
    const runner = ball.owner && !keeper && !ball.owner.wind && !ball.owner.set && this.actors.get(ball.owner), wanted = runner && !runner.move ? clamp((runner.speed - 2) / 10, 0, 1) : 0;
    this.nudge = lerp(this.nudge || 0, wanted, 1 - Math.exp(-dt * 9));
    if (runner && this.nudge > 0.01) { const beat = (runner.cycle + 0.58) % 1, out = Math.sin(Math.PI * beat ** 0.62) * 0.95 * this.nudge; this.ball.position.x += Math.sin(runner.face) * out; this.ball.position.z += Math.cos(runner.face) * out; }
    hop.speed += (-hop.squash * 900 - hop.speed * 22) * dt;
    hop.squash = clamp(hop.squash + hop.speed * dt, -0.3, 0.6);
    const flight = Math.hypot(speed, ball.vz || 0), stretch = keeper ? 0 : clamp((flight - 16) / 90, 0, 0.26) * (1 - clamp(Math.abs(hop.squash) * 3, 0, 1)), { squash } = this.ball;
    if (stretch > 0.01) { const way = new T.Vector3(ball.vx, (ball.vz || 0) * LIFT, ball.vy).normalize(); squash.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), way); squash.scale.set(1 - stretch * 0.45, 1 - stretch * 0.45, 1 + stretch); }
    else { squash.quaternion.identity(); squash.scale.set(1 + hop.squash * 0.42, 1 - hop.squash, 1 + hop.squash * 0.42); }
    this.ball.steady.quaternion.copy(squash.quaternion).invert();
    if (squash.scale.y < 1 && !keeper) this.ball.position.y -= hop.squash > 0 ? hop.squash * 0.5 : 0;
    this.trail.update(ball, height, match.deciding ? 0 : flight, this.camera, match.T[ball.last || 0].c1, dt);
  }

  shade() {
    const { shades } = this, at = new T.Vector3();
    shades.begin();
    this.actors.forEach((actor) => {
      if (!actor.group.visible) return;
      ['footL', 'footR'].forEach((name) => { at.setFromMatrixPosition(actor.bones[name].matrixWorld); shades.add(at.x, at.y - 0.2, at.z, 0.62, 0.62); });
      at.setFromMatrixPosition(actor.bones.hips.matrixWorld);
      shades.add(at.x, Math.max(0, at.y - 2.1), at.z, 1.25, 0.36);
    });
    if (this.ball.visible) shades.add(this.ball.position.x, this.ball.position.y - 0.5, this.ball.position.z, 0.66, 0.72);
    shades.end();
  }

  drama(match, dt, now) {
    const { night } = this.place, { ball, cele } = match;
    const threat = !match.demo && ball.x > 72 ? 0.35 : 0;
    this.hype = lerp(this.hype, cele > 0 ? 1 : match.deciding ? 0.12 : 0.15 + threat, Math.min(1, dt * 3));
    this.place.crowds.forEach((crowd) => { crowd.uniforms.time.value = calm ? 0 : now; crowd.uniforms.hype.value = this.hype; });
    this.place.flags.forEach((cloth) => { cloth.uniforms.time.value = calm ? 0 : now; });
    if (cele > 0 && !this.scored) {
      const side = ball.x > 50 ? 1 : 0, kit = match.T[match.celeTeam];
      this.confetti.burst(side ? 78 : 22, 30, kit.c1, kit.c2);
      this.flash = calm ? 0 : 0.8;
      const { wave } = this.place.goals[side];
      wave.hit.value.set(side ? W : 0, clamp(ball.z * LIFT, 0.8, BAR), ball.y);
      wave.power.value = 2.4;
      wave.beat.value = 0;
    }
    this.scored = cele > 0;
    this.place.goals.forEach(({ wave }) => { wave.power.value *= Math.exp(-dt * 2.2); wave.beat.value += dt; });
    this.alive(dt, now);
    if (ball.shot && !this.shooting && !match.demo && match.mode != 'fast') this.flash = calm ? 0 : 0.12;
    this.shooting = !!ball.shot;
    this.flash = Math.max(0, this.flash - dt * 4.5);
    this.confetti.update(dt);
    this.smoke.update(dt, night ? (cele > 0 ? 1 : 0.32) : cele > 0 ? 0.6 : 0, match.T[cele > 0 ? match.celeTeam : 0].c1);
    this.puffs.update(dt);
  }

  alive(dt, now) {
    this.place.movers.forEach((lane) => lane.drive && lane.drive(dt));
    if (this.place.flock) this.place.flock.uniforms.time.value = calm ? 0 : now;
    this.blades.move(this.view.x, this.view.z + 4, now);
  }

  choices(match, now) {
    const { marks } = this, player = match.ctrl;
    marks.begin(match.dim > 0.2);
    const mate = match.team ? match.team(0) : [];
    if (match.deciding && player) {
      marks.ring(player.x, player.y, 1.7, GOLD, 0.24);
      mate.forEach((other) => {
        if (other.gk || other === player || match.aim) return;
        const picked = other === match.sel, pulse = calm ? 0 : Math.sin(now * 5) * 0.12;
        marks.ring(other.x, other.y, picked ? 2.1 + pulse : 1.8, picked ? GOLD : '#ffffff', picked ? 0.34 : 0.2, picked ? 1 : 0.85);
      });
      if (match.sel) {
        const risk = match.laneRisk(player, match.sel);
        marks.arrow(player.x, player.y, match.sel.x, match.sel.y, risk > 0.6 ? '#ff6b5e' : GOLD, { thick: 0.26, dash: risk > 0.6 ? 1.6 : 0 });
      }
      if (match.press && match.press.moved && !player.set && !match.aim) {
        const to = match.runEnd(match.press.x, match.press.y);
        marks.arrow(player.x, player.y, to.x, to.y, GOLD, { thick: 0.28, dash: 1.8, shift: calm ? 0 : now * 5 });
        marks.ring(to.x, to.y, 1.8, GOLD, 0.26);
      }
      if (match.canAim(player)) marks.goal(match.aim ? 0.3 : calm ? 0.45 : 0.36 + Math.sin(now * 5) * 0.2);
      if (match.aim && match.aim.on) {
        const spread = match.aimError(player, match.aimPower()), far = W - player.x;
        marks.cone(player.x, player.y, W, match.aim.y - far * spread, W, match.aim.y + far * spread, GOLD);
      }
    } else if (!match.demo) {
      const { trail, ball } = match;
      if (trail) {
        const alpha = clamp(trail.t / 0.6, 0, 1) * 0.85;
        if (trail.k != 'shot') marks.arrow(trail.x0, trail.y0, trail.x, trail.y, GOLD, { thick: 0.2, dash: trail.k == 'run' ? 1.6 : 0, alpha });
        if (trail.k == 'run') marks.ring(trail.x, trail.y, 1.7, GOLD, 0.22, alpha);
      }
      if (player && !(match.key && match.mode == 'fast')) marks.ring(player.x, player.y, 1.55, GOLD, 0.2);
      if (match.key && match.mode == 'def' && ball.owner && ball.owner.t === 1 && !ball.owner.gk) {
        const { win } = match;
        marks.ring(ball.owner.x, ball.owner.y, win ? 2.2 + (calm ? 0 : Math.sin(now * 14) * 0.2) : 2.9, win ? GOLD : '#ffffff', win ? 0.45 : 0.18, win ? 1 : 0.7);
        if (win) marks.arrow(win.k.x, win.k.y, ball.owner.x, ball.owner.y, GOLD, { thick: 0.24 });
      }
    }
    marks.end();
  }

  frame(match, target, plan) {
    if (this.lost) return null;
    const time = performance.now(), dt = clamp((time - this.clock) / 1000, 0, 0.05), now = time / 1000;
    this.clock = time;
    glow.value = 0.26;
    this.ball.plain(true);
    this.lights.halo.intensity = 0.9;
    this.attach(target);
    this.build(match);
    const people = this.cast(match);
    this.place.near.visible = false;
    this.trophy.visible = false;
    this.scene.fog.near = 120;
    this.scene.fog.far = 460;
    this.aimCamera(match, plan, dt);
    const paused = match.paused ? 0 : dt;
    this.act(match, people, paused, now);
    this.drama(match, paused, now);
    this.choices(match, now);
    this.light();
    this.shade();
    this.soil.update(paused);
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
    }
    this.marks.begin(false);
    this.marks.end();
    this.place.near.visible = false;
    glow.value = 0.3;
    this.ball.plain(false);
    this.lights.halo.intensity = 3.2;
    const period = 0.92, turn = calm ? 0 : now / period, beat = turn % 1, side = Math.floor(turn) % 2 ? 1 : -1, height = calm ? 0.5 : 1.28 + 4 * 1.9 * beat * (1 - beat);
    this.ball.visible = false;
    this.ball.wear(scene.ball || this.place.place.ball, 0);
    this.ball.squash.quaternion.identity();
    this.ball.steady.quaternion.identity();
    this.ball.squash.scale.setScalar(1);
    scene.cast.forEach((person, i) => {
      const actor = this.actors.get(person.key), spot = set.spots[i];
      if (!actor || !spot) return;
      const [x, z, face, pose] = spot, stance = calm && pose == 'juggle' ? 'boot' : pose;
      actor.group.position.set(x, 0, z);
      actor.face = face;
      actor.group.rotation.y = face;
      actor.pose({ speed: 0, stance: pose == 'party' ? null : stance, cheer: pose == 'party' ? 1 : 0, lead: 0, beat, side, top: 1 / 1.2, look: clamp(0.35 - height * 0.12, -0.3, 0.25), gaze: 0 }, dt, now);
      if (stance == 'boot' && !this.ball.visible) { this.ball.visible = true; this.ball.position.set(x + Math.sin(face) * 1.0 - Math.cos(face) * 0.36, 0.5, z + Math.cos(face) * 1.0 + Math.sin(face) * 0.36); }
      if (stance == 'juggle') { this.ball.visible = true; this.ball.position.set(x - side * 0.3 * (1 - beat) + side * 0.3 * beat, height, z + 1.5); this.ball.skin.rotation.x += dt * 7; }
    });
    this.trophy.visible = !!set.prop;
    if (set.prop) { this.trophy.position.set(set.prop[0], 0, set.prop[1]); this.trophy.rotation.y = calm ? 0.4 : Math.sin(now * 0.3) * 0.3; }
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
    cinema.end(camera, { nooks: 1, bloom: 0.32, blur: wide ? 0.35 : 1, focus: this.view.dist, span: wide ? 60 : 5.5, edge: this.place.place.edge });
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
      this.veil.uniforms.power.value = match.dim;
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
    } else renderer.render(this.marks.scene, camera);
    const party = match.cele > 0;
    cinema.end(camera, { nooks: touch ? 0 : 0.85, bloom: 0.45, blur: match.deciding ? 0 : party ? 0.9 : 0.75, focus: this.view.dist, span: this.view.dist * (party ? 0.3 : 0.52), edge: this.place.place.edge * 0.6, lift: 1.2, vivid: 1.16, flash: this.flash });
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

  lensOf() {
    return {
      P: (x, y, height) => this.project(x, y, height),
      scale: (x, y) => { const a = this.project(x, y), b = this.project(x + 1, y); return Math.hypot(b[0] - a[0], b[1] - a[1]); },
      ground: (px, py) => this.ground(px, py),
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
    scene.add(sun, fill, actor.group);
    const camera = new T.PerspectiveCamera(22, width / height, 0.1, 50), head = actor.crown(), [eye, far] = options.full ? [2.75, 16.5] : [head.y + 0.56, 6.9], middle = options.full ? 0 : head.x;
    camera.position.set(middle, eye + 0.25, far);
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
export { BALLS } from './ball.js';

export function start(describe) {
  try {
    return new Engine(describe);
  } catch (error) {
    return null;
  }
}
