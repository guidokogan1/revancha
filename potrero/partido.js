export const PITCH = { half: 30, long: 104, goal: 8.6 };
const { half: X, long: L, goal: G } = PITCH, FAR = 1e9;
const hold = (v, a, b) => Math.min(b, Math.max(a, v)), blend = (a, b, t) => a + (b - a) * t, gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ROLE = { fondo: { x: 0, deep: 24, width: 0 }, izq: { x: -19, deep: 4, width: 1 }, der: { x: 19, deep: 4, width: 1 }, punta: { x: 0, deep: -17, width: 0.4 } };
const PACE = { jog: 9.5, run: 16.5, sprint: 20.5, push: 46, turn: 62 };
export const SPOTS = { fondo: [0, 30], izq: [-17, 12], der: [17, 12], punta: [0, 3.2] };

const DRIVE = { turn: 1.3, quick: 2, hug: 0.8, tight: 2.3, stun: 1, wait: 0.2, reach: 6.5, side: 1.6 };

export class Partido {
  constructor(sides, { random = Math.random, on = () => {} } = {}) {
    this.random = random; this.on = on; this.want = null; this.auto = false; this.time = 0; this.pause = 0; this.score = [0, 0];
    this.men = sides.flatMap((list, t) => list.map(([id, role]) => ({ id, t, role, gk: role == 'arco', x: 0, z: 0, vx: 0, vz: 0, face: t ? 0 : Math.PI, held: 0, think: 0, cool: 0, stun: 0, phase: random() * 6, act: null })));
    this.ball = { x: 0, y: 0.52, z: L / 2, vx: 0, vy: 0, vz: 0, owner: null, to: null, last: 0, shot: null }; this.kickoff(0);
  }
  man(id) { return this.men.find((one) => one.id == id); }
  side(t) { return this.men.filter((one) => one.t == t); }
  ahead(t, z) { return t ? z : L - z; }
  put(one, x, z, face = one.t ? 0 : Math.PI) { Object.assign(one, { x, z, vx: 0, vz: 0, face, held: 0, think: 0.3, cool: 0, stun: 0, act: null, wind: null }); }
  form(t, line = 0.5) { this.side(t).forEach((one) => { if (one.gk) return this.put(one, 0, t ? 1.4 : L - 1.4); const [x, back] = SPOTS[one.role], own = L * line - back * (line / 0.5); this.put(one, x, t ? own : L - own); }); }
  give(one) { const { ball } = this; Object.assign(ball, { owner: one, to: null, shot: null, last: one.t, x: one.x, z: one.z, y: 0.52, vx: 0, vy: 0, vz: 0, sure: null }); one.held = 0; one.think = 0.25 + this.random() * 0.2; }
  kickoff(t) { this.form(0); this.form(1); const first = this.side(t).find((one) => one.role == 'punta'), mate = this.side(t).find((one) => one.role == 'izq'); this.put(first, 0.6, L / 2 + (t ? -1.4 : 1.4)); this.put(mate, -9, L / 2 + (t ? -5 : 5)); this.give(first); this.pause = 0.45; this.fresh = 0; }
  restart(kind, id) {
    const { ball } = this; ball.shot = ball.to = null;
    if (kind == 'saque') { const one = this.man(id), t = one.t; this.form(t, 0.42); this.form(1 - t, 0.52); this.put(one, 0, t ? 4 : L - 4); this.give(one); one.think = 0.35; this.pause = 0.2; }
    if (kind == 'robo') { const one = this.man(id), t = one.t; this.form(t, 0.5); this.form(1 - t, 0.44); this.side(t).forEach((mate) => { if (!mate.gk) mate.vz = t ? 9 : -9; }); this.put(one, 2, t ? 40 : L - 40); this.give(one); one.vz = t ? 12 : -12; this.pause = 0; }
    this.fresh = 0;
  }
  rate(one) { return (this.brio || 1) * (one.gk ? 0.85 : 1) * (one.t ? this.fast || 1 : 1) * (this.want && this.want != 'def' && one.t == 0 ? 1.04 : 1) * (this.want == 'def' && one.t == 1 ? 1.05 : 1); }
  near(list, at) { let best = null, far = FAR; list.forEach((one) => { const d = gap(one, at); if (d < far) { far = d; best = one; } }); return [best, far]; }
  lane(from, to, foes) { const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 1; let room = 9; foes.forEach((foe) => { const k = hold(((foe.x - from.x) * dx + (foe.z - from.z) * dz) / (d * d), 0, 1), off = Math.hypot(from.x + dx * k - foe.x, from.z + dz * k - foe.z); room = Math.min(room, off / (0.35 + k * 0.65)); }); return room; }
  lead(from, mate) { const d = gap(from, mate), t = hold(d / 34, 0.25, 0.95); return { x: hold(mate.x + mate.vx * t, -X + 2, X - 2), z: hold(mate.z + mate.vz * t, 6, L - 6) }; }
  passes(one) {
    const foes = this.side(1 - one.t).filter((foe) => !foe.gk), way = one.t ? 1 : -1;
    return this.side(one.t).filter((mate) => mate != one && !mate.gk).map((mate) => {
      const to = this.lead(one, mate), d = gap(one, to), room = this.lane(one, to, foes), [, free] = this.near(foes, to), gain = (to.z - one.z) * way;
      return { mate, to, d, room, free, gain, worth: Math.min(room, 6) * 1.5 + Math.min(free, 9) * 0.9 + gain * (gain > 0 ? 0.24 : 0.34) - Math.abs(d - 19) * 0.12 - (d < 8 ? 6 : 0) - (room < 2 ? 9 : 0) };
    }).sort((a, b) => b.worth - a.worth);
  }
  loses(t) { return (this.want == 'def' && t == 0) || (this.want && this.want != 'def' && t == 1); }
  pass(one, { mate, to, d, room }, how) { if (one.wind) return; const high = how == 'alto' || (d > 27 && room < 4.5); one.wind = { t: 0.15, to, mate, high, d }; one.act = { k: 'kick', w: 0.15, how: 'pass', power: hold(d / 40, 0.3, 0.9), left: 0.55 }; }
  release(one) {
    const { wind } = one, { ball } = this, { mate, high } = wind; one.wind = null; if (ball.owner != one) return;
    if (wind.shot) { this.fly(one, wind.shot); return; }
    const lost = this.loses(one.t) && this.fresh > 0.9 && this.near(this.side(1 - one.t).filter((foe) => !foe.gk && gap(foe, one) > 6), this.lead(one, mate))[0], to = lost ? this.lead(one, lost) : this.lead(one, mate), dx = to.x - ball.x, dz = to.z - ball.z, d = Math.hypot(dx, dz) || 1, speed = high ? hold(d * 1.05, 22, 36) : hold(d * 0.95 + 14, 24, 40);
    Object.assign(ball, { owner: null, to: mate, spot: to, last: one.t, from: one, free: 0.18, vx: (dx / d) * speed, vz: (dz / d) * speed, vy: high ? (38 * d) / speed / 2 : 1.5 }); mate.meet = to; if (this.pilot && one.t == 0) one.pared = 1.5; this.on('pase', { one, mate, high });
  }
  shoot(one, corner = false) { const far = this.ahead(1 - one.t, one.z), gz = one.t ? L : 0, side = corner || this.random() < 0.5 ? -1 : 1, x = side * (corner ? 6 : 3.4 + this.random() * 5.6), y = 0.8 + this.random() * 5.2; one.wind = { t: 0.2, shot: { x, y, z: gz, far, corner } }; one.act = { k: 'kick', w: 0.2, how: 'shot', power: 1, left: 0.7 }; one.face = Math.atan2(x - one.x, gz - one.z); }
  fly(one, { x, y, z, corner }) {
    const { ball } = this, from = { x: ball.x, z: ball.z }, d = Math.hypot(x - from.x, z - from.z), time = hold(d / 46, 0.4, 0.85), keeper = this.side(1 - one.t).find((man) => man.gk), reach = Math.abs(x - keeper.x) + Math.max(0, y - 4.6) * 0.6, wide = Math.abs(x) > G - 0.4, saved = corner || !wide && this.random() < hold(1.08 - reach * 0.085 + (d - 24) * 0.012, 0.12, 0.92);
    Object.assign(ball, { owner: null, to: null, last: one.t, from: one, shot: { from: [from.x, 0.52, from.z], to: [x, y, z], time, t: 0, saved, corner, wide, keeper, side: Math.sign(x - keeper.x) || 1, k: keeper.x } }); this.on('tiro', { one });
  }
  step(dt) {
    this.time += dt; this.fresh += dt; if (this.pause > 0) { this.pause -= dt; this.men.forEach((one) => { one.vx *= 0.8; one.vz *= 0.8; }); this.seat(dt); return; }
    const { ball, men } = this, { owner } = ball, loose = !owner && !ball.shot && !ball.dead && !ball.corner && !ball.goal, slow = Math.hypot(ball.vx, ball.vz) < 8;
    if (loose && ball.to && !ball.sure && slow && ball.y < 1.6) ball.to = ball.spot = null; const has = owner ? owner.t : ball.to ? ball.to.t : loose && slow ? -1 : ball.last;
    men.forEach((one) => { one.cool -= dt; one.stun -= dt; if (one.pared > 0) one.pared -= dt; if (one.wind) { one.wind.t -= dt; if (one.wind.t <= 0) this.release(one); } if (one.act && one.act.left != null) { one.act.left -= dt; if (one.act.left <= 0) one.act = null; } });
    this.plan(has); if (this.guion) this.guion(this, dt); men.forEach((one) => this.steer(one, dt)); this.apart(dt); this.flight(dt); this.seat(dt); if (ball.owner) this.decide(ball.owner, dt); this.duel(dt);
  }
  plan(has) {
    const { ball, men } = this, { owner } = ball, at = owner || (ball.to && ball.spot) || ball;
    [0, 1].forEach((t) => {
      const mine = this.side(t).filter((one) => !one.gk), way = t ? 1 : -1, foes = this.side(1 - t).filter((one) => !one.gk), own = t ? 0 : L;
      const keeper = this.side(t).find((one) => one.gk); this.guard(keeper, own);
      if (has == t) {
        mine.forEach((one) => {
          if (one == owner) return; if (one == ball.to) { const go = ball.spot, late = ball.y < 1.6 && (gap(one, ball) < 9 || Math.hypot(ball.vx, ball.vz) < 14); one.goal = late ? { x: ball.x + ball.vx * 0.12, z: ball.z + ball.vz * 0.12 } : go; one.fast = PACE.sprint; return; }
          if (one.pared > 0 && this.pilot && t == 0) { one.goal = { x: hold(one.x * 0.9, -X + 3, X - 3), z: Math.max(14, one.z - 14) }; one.fast = PACE.sprint; return; }
          const { x, deep, width } = ROLE[one.role], wave = Math.sin(this.time * 0.9 + one.phase), run = Math.sin(this.time * 0.55 + one.phase * 1.7) > 0.35 ? 9 : 0; let gx = x * (0.82 + 0.18 * wave) + (width == 1 ? 0 : -at.x * 0.45 + wave * 6), gz = at.z - way * deep + way * (one.role == 'fondo' ? 0 : run);
          if (width == 1 && Math.sign(x) == Math.sign(at.x) && Math.abs(at.x) > 12 && owner) { gx *= 0.45; gz += way * 9; }
          gz = t ? hold(gz, 18, L - 11) : hold(gz, 11, L - 18); const [foe, d] = this.near(foes, { x: gx, z: gz }); if (d < 5) { gx += Math.sign(gx - foe.x || 1) * (5 - d); gz += way * 2; }
          one.goal = { x: hold(gx, -X + 3, X - 3), z: gz }; one.fast = run ? PACE.sprint : PACE.run;
        });
      } else {
        const last = this.pilot && t == 1 && owner && mine.find((one) => one.role == 'fondo' && !one.dive && !(one.stun > 0)); if (last) { last.goal = { x: at.x * 0.55, z: Math.max(8, at.z * 0.56) }; last.fast = last.z > at.z - 5 ? PACE.sprint * 1.12 : PACE.sprint; last.hunts = false; }
        const free = mine.filter((one) => one != last).sort((a, b) => gap(a, at) + (a.stun > 0 ? 20 : 0) + ((a.z - at.z) * way > 2 ? 9 : 0) - gap(b, at) - (b.stun > 0 ? 20 : 0) - ((b.z - at.z) * way > 2 ? 9 : 0)), first = free.shift(); if (!first) return;
        const lead = owner ? 0.22 : 0.1; first.goal = { x: at.x + (at.vx || 0) * lead + (0 - at.x) * 0.04, z: at.z + (at.vz || 0) * lead + (owner ? Math.sign(own - at.z) * (gap(first, at) > 6 ? 3.2 : 1.3) : 0) }; first.fast = gap(first, at) > 7 ? PACE.sprint : PACE.run; first.hunts = true;
        const danger = foes.filter((foe) => foe != owner).sort((a, b) => Math.abs(a.z - own) - Math.abs(b.z - own));
        danger.forEach((foe) => { const [one] = this.near(free, foe); if (!one) return; free.splice(free.indexOf(one), 1); const k = 0.2, z = blend(foe.z, own, k), x = blend(foe.x, at.x * 0.35, 0.22); one.goal = { x, z: blend(z, at.z + (own - at.z) * 0.32, 0.18) }; one.fast = Math.abs(one.z - own) > Math.abs(foe.z - own) ? PACE.sprint : PACE.run; one.hunts = false; });
        free.forEach((one) => { one.goal = { x: at.x * 0.4, z: blend(at.z, own, 0.4) }; one.fast = PACE.run; });
      }
    });
  }
  guard(one, own) {
    const { ball } = this, out = own ? -1 : 1, { shot } = ball; if (shot && shot.keeper == one) return; if (ball.owner == one) { one.goal = { x: one.x * 0.9, z: own + out * 5 }; one.fast = 5; return; }
    const near = Math.abs(ball.z - own), step = hold((near - 6) / 30, 0, 1); one.goal = { x: hold(ball.x * 0.22, -4.5, 4.5), z: own + out * (1.4 + step * 3.4) }; one.fast = 9;
  }
  steer(one, dt) {
    const { ball } = this, { owner } = ball; let wx, wz;
    if (one.stun > 0 || (one.act && one.act.k == 'dive')) { const k = Math.exp(-dt * 5); one.vx *= k; one.vz *= k; } else if (one.dive) { one.vx = one.dive.x * 24; one.vz = one.dive.z * 24; } else {
      if (one == owner && !one.gk) [wx, wz] = this.carry(one);
      else { const dx = one.goal.x - one.x, dz = one.goal.z - one.z, d = Math.hypot(dx, dz), v = Math.min(one.fast * this.rate(one), d * 2.6); wx = d > 0.4 ? (dx / d) * v : 0; wz = d > 0.4 ? (dz / d) * v : 0; }
      if (one.wind || one.tell != null) { wx *= 0.55; wz *= 0.55; }
      const ax = wx - one.vx, az = wz - one.vz, a = Math.hypot(ax, az), most = (Math.hypot(wx, wz) < Math.hypot(one.vx, one.vz) ? PACE.turn : PACE.push) * (this.pilot && one == owner && one.t == 0 ? (this.pilot.quick ? DRIVE.quick : DRIVE.turn) : 1) * dt, k = a > most ? most / a : 1; one.vx += ax * k; one.vz += az * k;
    }
    one.x = hold(one.x + one.vx * dt, -X - 1, X + 1); one.z = hold(one.z + one.vz * dt, -0.6, L + 0.6);
    const speed = Math.hypot(one.vx, one.vz); if (one.wind) { const to = one.wind.shot || one.wind.to; one.face = Math.atan2(to.x - one.x, to.z - one.z); } else if (speed > 3.2) one.face = Math.atan2(one.vx, one.vz); else one.face = Math.atan2(ball.x - one.x, ball.z - one.z);
  }
  carry(one) {
    if (this.pilot && one.t == 0 && this.pilot.dir) { const [dx, dz] = this.pilot.dir, v = (this.pilot.quick ? 17.2 : 16.4) * (this.burst > 0 ? 1.28 : 1); return [dx * v, dz * v]; }
    const foes = this.side(1 - one.t).filter((foe) => !foe.gk), way = one.t ? 1 : -1, goal = { x: one.x * (this.ahead(1 - one.t, one.z) < 40 ? 0.35 : 0.8), z: one.t ? L : 0 }, base = Math.atan2(goal.x - one.x, goal.z - one.z); let best = base, top = -FAR;
    for (let i = -4; i <= 4; i++) { const a = base + i * 0.3, dx = Math.sin(a), dz = Math.cos(a); let worth = Math.cos(i * 0.3) * 5 + Math.cos(a - one.face) * 1.3; foes.forEach((foe) => { for (const far of [3.5, 7]) { const d = Math.hypot(one.x + dx * far + one.vx * 0.08 - foe.x - foe.vx * 0.2, one.z + dz * far - foe.z - foe.vz * 0.2); if (d < 5.5) worth -= (5.5 - d) * (far < 5 ? 1.5 : 0.8); } }); if (Math.abs(one.x + dx * 5) > X - 2) worth -= 6; if (way * dz < -0.2) worth -= 3; if (worth > top) { top = worth; best = a; } }
    const v = 14.2 * this.rate(one) * (one.held < 0.25 ? 0.75 : 1); return [Math.sin(best) * v, Math.cos(best) * v];
  }
  decide(one, dt) {
    one.held += dt; if (this.pilot && one.t == 0) return; one.think -= dt; if (one.wind || one.think > 0) return; one.think = 0.12;
    const list = this.passes(one), [best] = list, foes = this.side(1 - one.t).filter((foe) => !foe.gk); if (one.gk) { if (one.held > 0.5) this.pass(one, best); return; }
    const goal = { x: 0, z: one.t ? L : 0 }, far = gap(one, goal), [, press] = this.near(foes.filter((foe) => (foe.z - one.z) * (one.t ? 1 : -1) > -2), one);
    if (this.auto && far < 44 && (far < 26 || this.lane(one, goal, foes) > 1.5) && this.random() < (far < 32 ? 0.7 : 0.22)) { this.shoot(one); return; }
    if (this.want == 'corner' && one.t == 0 && this.fresh > 2 && one.z < 58) { this.shoot(one, true); return; }
    const tight = press < 5.5, patience = this.want == 'atk' && one.t == 0 && one.z < 66 ? 2.2 : 1.5, back = best && best.gain < -3 && !tight;
    if (best && !back && best.worth > (tight ? 9 : one.held > patience ? 11 : 17.5) && (one.held > 0.45 || press < 3.5)) this.pass(one, best); else if (tight && one.held > 1.6 && best) this.pass(one, best, 'alto');
  }
  duel(dt) {
    const { ball } = this, { owner } = ball; if (this.pilot) { this.tackle(dt); return; } if (!owner || owner.gk) return; const helped = (this.want == 'def' && owner.t == 1) || ((this.want == 'atk' || this.want == 'corner') && owner.t == 0), lose = this.loses(owner.t) && this.fresh > 0.9;
    for (const foe of this.men) {
      if (foe.t == owner.t || foe.gk || foe.cool > 0 || foe.stun > 0 || owner.wind) continue; const d = gap(foe, { x: owner.x + Math.sin(owner.face) * 1.6, z: owner.z + Math.cos(owner.face) * 1.6 }); if (d > 2.6) continue; foe.cool = 0.75; const chance = helped ? 0.05 : lose ? 0.9 : 0.34;
      if (this.random() < chance) { const slide = this.random() < 0.4; if (slide) foe.act = { k: 'slide', left: 0.8 }; owner.stun = 0.55; this.give(foe); foe.held = 0; foe.think = 0.3; this.on('robo', { one: foe, from: owner, slide }); } else { foe.stun = 0.4; if (this.random() < 0.45) { foe.act = { k: 'slide', left: 0.8 }; foe.stun = 0.85; } this.on('gambeta', { one: owner, foe }); } return;
    }
  }
  suelta() { this.pilot = null; this.men.forEach((one) => { one.tell = null; one.dive = null; }); }
  spotAhead(one, lead) { return [one.x + one.vx * lead + Math.sin(one.face) * 0.8, one.z + one.vz * lead + Math.cos(one.face) * 0.8]; }
  reread(foe, owner) { const [x, z, a, b] = foe.line, to = this.spotAhead(owner, 0.14), off = Math.abs((to[0] - x) * b - (to[1] - z) * a); if (off < DRIVE.side) foe.mark = to; const miss = this.pilot.miss || 0, turn = this.random() * 6.283, far = miss * Math.sqrt(this.random()); foe.mark = [foe.mark[0] + Math.cos(turn) * far, foe.mark[1] + Math.sin(turn) * far]; }
  tackle(dt) {
    const { ball, pilot } = this; this.wait = (this.wait || 0) - dt; this.burst = (this.burst || 0) - dt;
    const man = ball.owner; if (man && man.t == 0 && !man.gk) { const [thief, room] = this.near(this.side(1).filter((one) => !one.gk && !one.dive && !(one.stun > 0)), man); this.squeeze = Math.max(0, (this.squeeze || 0) + (thief && room < DRIVE.tight ? dt : -dt * 1.5)); if (this.squeeze > DRIVE.hug * (pilot.quick ? 1.25 : 1)) { this.squeeze = 0; man.wind = null; man.stun = 0.7; this.give(thief); thief.think = 0.7; this.on('robo', { one: thief, from: man }); return; } }
    for (const foe of this.side(1)) {
      const { owner } = ball, mine = owner && owner.t == 0 && !owner.gk; if (foe.gk) continue;
      if (foe.dive) { foe.dive.left -= dt; if (mine && !this.seguro && Math.min(gap(foe, ball), gap(foe, owner)) < 1.5) { foe.dive = null; owner.wind = null; owner.stun = 0.9; this.give(foe); foe.think = 0.7; this.on('robo', { one: foe, from: owner, slide: true }); return; } if (foe.dive.left <= 0) { foe.dive = null; foe.stun = DRIVE.stun; foe.cool = 1.6; if (mine) { this.burst = 0.9; this.squeeze = 0; this.on('gambeta', { one: owner, foe }); } } continue; }
      if (foe.tell != null) { foe.tell -= dt; if (!mine) foe.tell = null; else if (foe.tell <= 0) { foe.tell = null; this.reread(foe, owner); const dx = foe.mark[0] - foe.x, dz = foe.mark[1] - foe.z, d = Math.hypot(dx, dz) || 1; foe.dive = { x: dx / d, z: dz / d, left: hold(d / 24 + 0.1, 0.18, 0.36) }; foe.act = { k: 'slide', left: 1 }; this.on('barrida', { one: foe }); } continue; }
      if (!mine || foe.cool > 0 || foe.stun > 0 || this.wait > 0 || gap(foe, owner) > DRIVE.reach) continue; const lead = pilot.tell + 0.16; foe.tell = pilot.tell; foe.mark = this.spotAhead(owner, lead); foe.line = [owner.x, owner.z, Math.sin(owner.face), Math.cos(owner.face)]; this.wait = DRIVE.wait + pilot.tell;
    }
  }
  apart(dt) { const { men } = this; for (let i = 0; i < men.length; i++) for (let j = i + 1; j < men.length; j++) { const a = men[i], b = men[j]; if (a.dive || b.dive) continue; const d = gap(a, b), room = a.t == b.t ? 4 : 2.3; if (d < room && d > 0.01) { const k = ((room - d) * Math.min(1, dt * (d < 2 ? 14 : 5))) / 2 / d, x = (b.x - a.x) * k, z = (b.z - a.z) * k; a.x -= x; a.z -= z; b.x += x; b.z += z; } } }
  flight(dt) {
    const { ball } = this, { shot } = ball; if (ball.owner) return;
    if (shot) { this.strike(shot, dt); return; }
    ball.free -= dt; ball.vy -= 38 * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.z += ball.vz * dt; if (ball.y < 0.52) { ball.y = 0.52; ball.vy = ball.vy < -3 ? -ball.vy * 0.45 : 0; } const drag = Math.exp(-dt * (ball.y < 0.6 ? 0.75 : 0.1)); ball.vx *= drag; ball.vz *= drag;
    if (ball.corner) { if (ball.z < -5) { ball.corner = false; this.on('corner', {}); } return; }
    if (ball.dead) { ball.dead -= dt; if (ball.dead <= 0) { ball.dead = 0; const { keeper } = ball; this.restart('saque', keeper.id); } return; }
    const out = Math.abs(ball.x) > X + 1.5 || ball.z < -1 || ball.z > L + 1; if (out) { const [one] = this.near(this.side(1 - ball.last).filter((man) => !man.gk), ball); this.put(one, hold(ball.x, -X + 0.5, X - 0.5), hold(ball.z, 4, L - 4)); this.give(one); one.think = 0.4; this.pause = 0.25; this.on('lateral', { one }); return; }
    if (ball.sure ? ball.y > 3.6 : ball.free > 0 || ball.y > 3.2) return; let pick = null, close = FAR; this.men.forEach((one) => { if (ball.sure && one != ball.sure) return; if (one.stun > 0 || one == ball.from && ball.free > -0.4) return; const helped = ball.to && ((this.want && this.want != 'def' && ball.to.t == 0) || (this.want == 'def' && ball.to.t == 1)), d = gap(one, ball), reach = one == ball.to ? 2.5 : one.t == ball.last ? 1.9 : helped ? 0.5 : ball.to ? 1.35 : 2.1; if (d < reach && d < close) { close = d; pick = one; } });
    if (pick) { const cut = ball.to && pick.t != ball.last; this.give(pick); if (cut) this.cut = true; this.on(cut ? 'corte' : 'control', { one: pick }); }
  }
  strike(shot, dt) {
    const { ball } = this, { keeper, from, to, time, side, k } = shot, out = to[2] ? -1 : 1; shot.t += dt; const s = Math.min(1, shot.t / time); ball.x = blend(from[0], to[0], s); ball.y = blend(from[1], to[1], s) + 1.3 * 4 * s * (1 - s); ball.z = blend(from[2], to[2], s); keeper.vx = keeper.vz = 0;
    if (!shot.dived && s > 0.25) { shot.dived = true; const far = Math.abs(to[0] - k), hit = shot.saved ? [to[0], to[1], to[2] + out * 0.75] : [k + side * hold(far - 1.9, 1.4, 6.5), hold(to[1] - 0.5, 0.8, 6), to[2] + out * 0.75]; keeper.act = { k: 'dive', dx: side, dy: 0, at: time * (1 - s), ok: shot.saved, hit, past: shot.saved ? null : [to[0], to[1], to[2] + out * 0.6], face: to[2] ? Math.PI : 0, left: 1.9 }; keeper.face = to[2] ? Math.PI : 0; }
    if (s < 1) return; ball.shot = null; ball.keeper = keeper; ball.free = 9; const v = (to[2] - from[2]) / time;
    if (shot.saved) { Object.assign(ball, { vx: side * 11, vy: 8, vz: out * 13, dead: 1.15 }); if (shot.corner) Object.assign(ball, { vx: -17, vy: 9, vz: -11, dead: 0, corner: true }); this.on('ataja', { one: keeper, at: to }); } else if (shot.wide) { Object.assign(ball, { vx: ball.x * 0.5, vy: 2, vz: v * 0.6, dead: 0.9 }); this.on('afuera', { one: ball.from }); } else { Object.assign(ball, { vx: 0, vy: 0, vz: -out * 4, dead: 0, goal: true }); this.score[ball.from.t]++; this.on('gol', { one: ball.from, at: to }); this.party = { t: ball.from.t, left: 1.7, hero: ball.from }; }
  }
  cheer(dt) {
    const { party, ball } = this, { hero, t } = party, own = t ? L : 0, out = own ? -1 : 1; party.left -= dt; ball.vy -= 38 * dt; ball.y = Math.max(0.52, ball.y + ball.vy * dt); ball.z = own ? Math.min(own + 3.4, ball.z + 5 * dt) : Math.max(own - 3.4, ball.z - 5 * dt);
    this.men.forEach((one, i) => { one.wind = null; const joins = one.t == t && !one.gk, to = one == hero ? { x: Math.sign(hero.x || 1) * 17, z: own + out * 14 } : { x: hero.x + Math.cos(i * 2) * 3.4, z: hero.z + Math.sin(i * 2) * 3.4 }, d = gap(one, to), v = joins ? Math.min(14, d * 3) : 0; one.vx = blend(one.vx, d > 0.3 ? ((to.x - one.x) / d) * v : 0, Math.min(1, dt * 5)); one.vz = blend(one.vz, d > 0.3 ? ((to.z - one.z) / d) * v : 0, Math.min(1, dt * 5)); one.x += one.vx * dt; one.z += one.vz * dt; if (Math.hypot(one.vx, one.vz) > 2) one.face = Math.atan2(one.vx, one.vz); if (one.act && one.act.left != null && (one.act.left -= dt) <= 0) one.act = null; });
    if (party.left <= 0) { this.party = null; ball.goal = false; this.kickoff(1 - t); this.on('saca', { t: 1 - t }); }
  }
  tick(dt) { let left = dt; while (left > 0) { const h = Math.min(1 / 60, left); left -= h; if (this.party) this.cheer(h); else this.step(h); } }
  seat(dt) { const { ball } = this, { owner } = ball; if (!owner) return; const k = Math.min(1, dt * 16); ball.x = blend(ball.x, owner.x + Math.sin(owner.face) * 1.7, k); ball.z = blend(ball.z, owner.z + Math.cos(owner.face) * 1.7, k); ball.y = blend(ball.y, 0.52, k); }
}
