import * as T from 'three';
import { W, H, G0, G1, LIFT, BAR, clamp, lerp, calm, rim, dispose, toon } from './core.js';
import { Player, makeBall, ballHeight, outline } from './players.js';
import { stadium, pitch } from './stadium.js';
import { PLACES } from './places.js';
import { Marks } from './marks.js';
import { Confetti, Smoke, Dust, Trail, veil, lens } from './fx.js';

const FOV = 26, GOLD = '#ffd23f';
const touch = matchMedia('(pointer: coarse)').matches;

function lamps(place) {
  const group = new T.Group();
  const sun = new T.DirectionalLight(place.sun[0], place.sun[1]);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(touch ? 1536 : 2048);
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 44, bottom: -44, near: 10, far: 260 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.05;
  const fill = new T.HemisphereLight(place.fill[0], place.fill[1], place.fill[2]);
  [sun, fill].forEach((light) => light.layers.enable(1));
  sun.aim = new T.Vector3(...place.sun[2]).normalize();
  group.add(sun, sun.target, fill);
  group.sun = sun;
  return group;
}

class Engine {
  constructor(describe) {
    this.describe = describe;
    const canvas = document.createElement('canvas');
    canvas.className = 'gl';
    canvas.setAttribute('aria-hidden', 'true');
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.autoClear = false;
    this.renderer.info.autoReset = false;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.setClearColor('#0b0a16');
    this.canvas = canvas;
    this.ratio = Math.min(devicePixelRatio || 1, 2);
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(FOV, 1.6, 1, 900);
    this.actors = new Map();
    this.ball = makeBall();
    this.marks = new Marks();
    this.confetti = new Confetti(touch ? 700 : 1300);
    this.smoke = new Smoke();
    this.dust = new Dust();
    this.trail = new Trail();
    this.veil = veil();
    this.lens = lens();
    this.scene.add(this.ball, this.confetti.mesh, this.smoke.mesh, this.dust.mesh, this.trail.mesh);
    this.view = { x: 50, z: 32, dist: 90, tilt: 0.8, yaw: 0, y: 1 };
    this.clock = performance.now();
    this.slow = 0;
    this.ink = 0;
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
  }

  build(match) {
    const kit = match.T[0], key = [match.st.id, match.grass.toFixed(2), match.crowd.toFixed(1), kit.c1, kit.c2, kit.name].join();
    if (key === this.placeKey) return;
    if (this.place) { this.scene.remove(this.place.root, this.lights); dispose(this.place.root); this.lights.sun.shadow.map?.dispose(); }
    this.place = stadium(match.st, match.grass, match.crowd, kit, !touch);
    this.lights = lamps(this.place.place);
    this.scene.fog = new T.Fog(this.place.place.fog, 130, 330);
    rim.value.set(this.place.place.rim);
    this.scene.add(this.place.root, this.lights);
    this.placeKey = key;
    this.shadowAt = null;
  }

  cast(match) {
    if (this.match !== match) {
      this.actors.forEach((actor) => actor.remove());
      this.actors.clear();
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
    const { sun } = this.lights, wide = Math.max(this.view.dist * 0.62, 24);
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
    const speed = Math.hypot(ball.vx, ball.vy), keeper = ball.owner && ball.owner.gk;
    const height = keeper ? 2.5 : ballHeight(ball.z);
    this.ball.position.set(ball.x, height, ball.y);
    if (keeper) { const { face } = this.actors.get(ball.owner); this.ball.position.x = ball.owner.x + Math.sin(face) * 0.85; this.ball.position.z = ball.owner.y + Math.cos(face) * 0.85; }
    if (!match.deciding && speed > 0.4 && !keeper) {
      this.ball.skin.rotateOnWorldAxis(new T.Vector3(ball.vy / speed, 0, -ball.vx / speed).normalize(), Math.min(speed * dt * 1.5, 1));
    }
    this.trail.update(ball, height, match.deciding ? 0 : Math.hypot(speed, ball.vz || 0), this.camera, match.T[ball.last || 0].c1, dt);
  }

  drama(match, dt, now) {
    const { place, night } = this.place, { ball, cele } = match;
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
    }
    this.scored = cele > 0;
    this.place.goals.forEach(({ wave }) => { wave.power.value *= Math.exp(-dt * 2.2); });
    if (ball.shot && !this.shooting && !match.demo && match.mode != 'fast') { this.ink = calm ? 0 : 1; this.flash = calm ? 0 : 0.35; }
    this.shooting = !!ball.shot;
    this.ink = Math.max(0, this.ink - dt * 2.8);
    this.flash = Math.max(0, this.flash - dt * 4.5);
    this.confetti.update(dt);
    this.smoke.update(dt, night ? (cele > 0 ? 1 : 0.32) : cele > 0 ? 0.6 : 0, match.T[cele > 0 ? match.celeTeam : 0].c1);
    this.dust.update(match.parts, match.grass > 0.7 ? place.grass[0] : place.dust);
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
    this.attach(target);
    this.build(match);
    const people = this.cast(match);
    this.place.near.visible = false;
    this.aimCamera(match, plan, dt);
    const paused = match.paused ? 0 : dt;
    this.act(match, people, paused, now);
    this.drama(match, paused, now);
    this.choices(match, now);
    this.light();
    outline.value = clamp(this.view.dist / 1300, 0.045, 0.085);
    this.draw(match, now);
    this.pace(time);
    return this.lensOf();
  }

  poster(target, scene) {
    if (this.lost) return false;
    const time = performance.now(), dt = clamp((time - this.clock) / 1000, 0, 0.05), now = time / 1000, duel = scene.kind == 'duel';
    this.clock = time;
    this.attach(target);
    const fake = this.fake && this.fake.of === scene ? this.fake : (this.fake = { of: scene, st: scene.st, grass: scene.grass, crowd: scene.crowd, T: scene.teams, ps: scene.cast, parts: [], ball: {} });
    this.build(fake);
    this.cast(fake);
    this.marks.begin(false);
    this.marks.end();
    this.place.near.visible = false;
    const portrait = this.height > this.width, period = 0.92, turn = calm ? 0 : now / period, beat = turn % 1, side = Math.floor(turn) % 2 ? 1 : -1;
    const spots = duel ? [[48.6, 30, 0.95], [55.4, 30, -0.95]] : [[52, 30, -0.12], [46.6, 26.4, 0.3], [57.6, 26, -0.42]];
    const height = calm ? 0.5 : 1.28 + 4 * 1.9 * beat * (1 - beat);
    scene.cast.forEach((person, i) => {
      const actor = this.actors.get(person), [x, z, face] = spots[i];
      actor.group.position.set(x, 0, z);
      actor.face = face;
      actor.group.rotation.y = face;
      const stance = duel ? (i ? 'arms' : 'boot') : i ? 'arms' : calm ? 'boot' : 'juggle';
      actor.pose({ speed: 0, stance, beat, side, top: 1 / 1.2, look: clamp(0.35 - height * 0.12, -0.3, 0.25) }, dt, now);
    });
    const [hx, hz, hf] = spots[0];
    if (duel || calm) this.ball.position.set(hx + Math.sin(hf) * 1.35 - Math.cos(hf) * 0.35, 0.62, hz + Math.cos(hf) * 1.35 + Math.sin(hf) * 0.35);
    else { this.ball.position.set(hx - side * 0.3 * (1 - beat) + side * 0.3 * beat, height, hz + 1.5); this.ball.skin.rotation.x += dt * 7; }
    this.trail.mesh.visible = false;
    this.dust.mesh.count = 0;
    this.confetti.update(dt);
    this.smoke.update(dt, this.place.night ? 0.5 : 0, scene.teams[0].c1);
    this.place.crowds.forEach((crowd) => { crowd.uniforms.time.value = calm ? 0 : now; crowd.uniforms.hype.value = 0.3; });
    this.place.flags.forEach((cloth) => { cloth.uniforms.time.value = calm ? 0 : now; });
    const sway = calm ? 0 : Math.sin(now * 0.22) * 0.09, pose = duel
      ? { x: 52, y: portrait ? 3 : 2.9, z: 30, dist: Math.max(17, 23 / Math.max(this.width / this.height, 0.6)), tilt: 0.07, yaw: sway }
      : { x: portrait ? 52 : 52 - 0.17 * 26 * (this.width / this.height) * 0.462, y: portrait ? 0.4 : 3.1, z: 29, dist: portrait ? 31 : 26, tilt: 0.05, yaw: 0.06 + sway };
    Object.assign(this.view, pose);
    this.fresh = true;
    this.place3(this.view, 0);
    this.light();
    outline.value = 0.045;
    this.ink = this.flash = 0;
    const { renderer, camera } = this;
    renderer.info.reset();
    renderer.clear();
    camera.layers.set(0);
    renderer.render(this.scene, camera);
    this.pace(time);
    return true;
  }

  draw(match, now) {
    const { renderer, camera, scene } = this, ratio = this.width / this.height;
    renderer.info.reset();
    renderer.clear();
    camera.layers.set(0);
    renderer.render(scene, camera);
    if (match.dim > 0.02 && !match.demo) {
      const at = this.project(match.ctrl ? match.ctrl.x : 50, match.ctrl ? match.ctrl.y : 32, 1.5);
      this.veil.uniforms.power.value = match.dim;
      this.veil.uniforms.ratio.value = ratio;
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
    const at = this.project(match.ball.x, match.ball.y, match.ball.z);
    const { uniforms } = this.lens;
    uniforms.ink.value = this.ink;
    uniforms.flash.value = this.flash * 0.6;
    uniforms.time.value = now;
    uniforms.ratio.value = ratio;
    uniforms.at.value.set(at[0] / this.width, 1 - at[1] / this.height);
    renderer.render(this.lens, camera);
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
    if (this.watched > 90 && this.slow > 26 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.35); this.watched = 0; this.slow = 16; }
  }

  shoot(scene, camera, width, height, canvas) {
    const target = new T.WebGLRenderTarget(width, height, { samples: 4 }), before = this.renderer.getRenderTarget();
    const pixels = new Uint8Array(width * height * 4);
    this.renderer.setRenderTarget(target);
    this.renderer.setClearColor('#000000', 0);
    this.renderer.clear();
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(scene, camera);
    this.renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    this.renderer.setRenderTarget(before);
    this.renderer.setClearColor('#0b0a16', 1);
    target.dispose();
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d'), image = ctx.createImageData(width, height);
    if (!this.curve) this.curve = Uint8ClampedArray.from({ length: 256 }, (_, i) => { const c = i / 255; return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055); });
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const from = ((height - 1 - y) * width + x) * 4, to = (y * width + x) * 4;
      for (let k = 0; k < 3; k++) image.data[to + k] = this.curve[pixels[from + k]];
      image.data[to + 3] = pixels[from + 3];
    }
    ctx.putImageData(image, 0, 0);
  }

  portrait(person, team, canvas, wide = 96, tall = 104, options = {}) {
    if (this.lost) return;
    const ratio = Math.min(devicePixelRatio || 1, 2), width = Math.round(wide * ratio), height = Math.round(tall * ratio);
    const { look, kit, number } = this.describe(person, team), actor = new Player(look, kit, number, !!person.gk);
    const scene = new T.Scene(), sun = new T.DirectionalLight('#fff1dc', 3), fill = new T.HemisphereLight('#c9d4ff', '#c98a5a', 1.7);
    sun.position.set(-3, 5, 6);
    actor.face = options.face ?? 0.32;
    actor.seed = look.seed % 97;
    actor.group.rotation.y = actor.face;
    actor.pose({ speed: 0, phase: 0 }, 0, look.seed % 7);
    if (options.full) actor.pose({ speed: 0, phase: 0, cheer: options.cheer }, 0, 0.26);
    scene.add(sun, fill, actor.group);
    const camera = new T.PerspectiveCamera(22, width / height, 0.1, 50), [eye, far] = options.full ? [2.3, 14.5] : [3.62, 5.3];
    camera.position.set(0, eye + 0.25, far);
    camera.lookAt(0, eye, 0);
    const held = outline.value, warm = rim.value.getHexString();
    outline.value = 0.04;
    rim.value.set('#fff0d0');
    this.shoot(scene, camera, width, height, canvas);
    outline.value = held;
    rim.value.set(`#${warm}`);
    actor.remove();
  }

  turf(st, grass, canvas) {
    if (this.lost) return;
    const scene = new T.Scene(), ground = pitch(st.id, grass, 10), camera = new T.OrthographicCamera(-32, 32, 30.5, -30.5, 1, 90);
    camera.up.set(1, 0, 0);
    camera.position.set(23.8, 60, 32);
    camera.lookAt(23.8, 0, 32);
    scene.add(ground, new T.HemisphereLight('#ffffff', '#ffffff', 2.6));
    this.shoot(scene, camera, 768, 732, canvas);
    dispose(ground);
  }

  postcard(st, grass, fans, kit, canvas) {
    if (this.lost) return;
    const scene = new T.Scene(), place = PLACES[st.id], built = stadium(st, grass, fans, kit, false), lights = lamps(place);
    built.near.visible = false;
    built.crowds.forEach((crowd) => { crowd.uniforms.hype.value = 0.5; crowd.uniforms.time.value = 3; });
    lights.sun.target.position.set(50, 0, 32);
    lights.sun.position.set(50, 0, 32).addScaledVector(lights.sun.aim, 120);
    Object.assign(lights.sun.shadow.camera, { left: -74, right: 74, top: 60, bottom: -60 });
    lights.sun.shadow.camera.updateProjectionMatrix();
    scene.fog = new T.Fog(place.fog, 150, 360);
    scene.add(built.root, lights);
    const width = 480, height = 270, camera = new T.PerspectiveCamera(30, width / height, 1, 900);
    camera.position.set(6, 50, 132);
    camera.lookAt(50, 6, 24);
    this.shoot(scene, camera, width, height, canvas);
    dispose(built.root);
    lights.sun.shadow.map?.dispose();
  }
}

export { HAIRS, SKINS, MANES } from './players.js';

export function start(describe) {
  try {
    return new Engine(describe);
  } catch (error) {
    return null;
  }
}
