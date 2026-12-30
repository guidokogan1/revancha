import * as T from 'three';
import { clamp, lerp } from '../src/gfx/core.js';

export const huella = (from, side, long = 9) => Array.from({ length: 16 }, (_, i) => { const s = (i + 1) / 16; return [from.x + side * 4.6 * Math.sin(Math.min(1, s * 1.5) * Math.PI * 0.5), 0.12, from.z - long * s]; });

export function lugar(K, me, mates, men, way = 0) {
  const { W, H, project } = K, safe = mates.map((p) => [...project(p.x, 0, p.z), project(p.x, 5, p.z)[1] - 44]), bodies = men.map((one) => project(one.x, 1.5, one.z)), own = [1, 2.8, 4.4].map((y) => project(me.x, y, me.z)), best = { score: -1e9 };
  for (const far of [6, 8, 10, 12.5]) for (let i = -7; i <= 7; i++) {
    const turn = i * 0.27, x = me.x + Math.sin(turn) * far, z = me.z - Math.cos(turn) * far, [a, b] = project(x, 0.2, z), [p, q] = [clamp(a, 40, W - 40), clamp(b, 118, H - 120)]; if (way && Math.sign(i) != way) continue;
    const off = Math.hypot(p - a, q - b), name = Math.min(0, ...safe.map(([u, low, high]) => Math.max(Math.abs(u - p) - 82, high - 34 - q, q - low - 46))), man = Math.min(24, ...bodies.map(([u, v]) => Math.hypot(u - p, v - q) - 34)), score = name * 8 + man * 1.5 + Math.min(0, ...own.map(([u, v]) => Math.hypot(u - p, v - q) - (K.pixel ? 52 : 66))) * 5 - (K.wide && p < W * 0.36 && q < 165 ? 200 : 0) - off * 2 - far * 2.4;
    if (score > best.score) Object.assign(best, { score, x, z, name, at: [p, q] });
  }
  return best;
}
export const senda = (from, to) => Array.from({ length: 12 }, (_, i) => { const s = (i + 1) / 13; return [lerp(from.x, to.x, s), 0.12, lerp(from.z, to.z, s)]; });

export function quiebre(K, me, foe, side, won, t, dt) {
  const { ball } = K, soft = (one, vx, vz, k = 9) => { const u = 1 - Math.exp(-dt * k); one.vx = lerp(one.vx, vx, u); one.vz = lerp(one.vz, vz, u); };
  me.face = null;
  if (won) {
    const wide = clamp(1 - t / 0.42, 0, 1); soft(me, side * 13 * wide, -10 - 7.5 * (1 - wide), 14); me.state = { face: t > 0.4 ? 'joy' : 'grit', bank: side * wide }; K.dribble(me, 1.5);
    foe.face = Math.atan2(-side, 0.5); soft(foe, -side * 9 * Math.exp(-t * 4), 4 * Math.exp(-t * 4), 16); if (t > 0.9 && foe.act) { foe.act = null; foe.settled = false; } if (!foe.act) { foe.vx *= 0.8; foe.vz *= 0.8; foe.state = { stun: 0.6, face: 'awe' }; }
    return;
  }
  const hit = 0.2; if (t < hit) { const left = Math.max(0.03, hit - t); foe.face = Math.atan2(ball.x - foe.x, ball.z - foe.z); foe.vx = clamp((ball.x - foe.x) / left, -16, 16); foe.vz = clamp((ball.z - 0.6 - foe.z) / left, -4, 16); soft(me, side * 7, -8); K.dribble(me, 1.5); return; }
  if (!ball.free) { Object.assign(ball, { free: true, vx: side * 6, vy: 6, vz: 15 }); K.sound.hit(); K.shake(0.3); K.buzz(40); K.world.dust(ball.x, ball.z, K.pixel ? 6 : 14, 0.9); if (K.pixel) K.world.burst(ball.x, 0.9, ball.z, 0.6); }
  const slip = Math.exp(-(t - hit) * 3.2); soft(foe, -side * 9 * slip, 9 * slip, 14); soft(me, side * 7 * slip, -5 * slip, 14); me.state = { stun: Math.max(0.3, 1 - t), face: 'awe' }; if (t > 0.95 && foe.act) { foe.act = null; foe.settled = false; } if (!foe.act) foe.state = { face: 'joy' };
}

export const regate = (K) => ({
  enter() {
    const { team, game, who } = { ...K, who: this.who }, me = (this.me = team[who.id]), foe = (this.foe = team[this.rival.id]); this.lead = who.id; this.t = -1; this.h = K.hard('atk', who.id); this.good = K.habil(who.id);
    this.side = Math.random() < 0.5 ? -1 : 1; this.fake = !this.good && Math.random() < this.h * 0.45; this.left = this.long = Math.max(0.55, (this.good ? 1.25 : 0.85) - this.h * 0.2);
    Object.assign(game, { taker: who.id, giver: K.others(0, [who.id])[0], alone: true }); K.crew().forEach((man) => { man.live = false; man.act = null; man.post = null; }); K.name(who.id); K.show(K.score()); K.tempo(1); me.face = foe.face = null; K.sound.step();
    this.rest = K.crew().filter((one) => one != me && one != foe && !one.keeper).map((one) => { const flank = Math.sign(one.x - me.x) || 1, near = Math.abs(one.x - me.x) < 10 && one.z < me.z + 20; return { one, x: near ? me.x + flank * 12 : one.x, z: near ? Math.min(one.z, me.z - 4) - 6 : one.z - 8 }; });
    if (!K.pixel || Math.hypot(foe.x - me.x, foe.z - me.z) > 20 || foe.z > me.z) { this.rest.forEach(({ one, x, z }) => K.place(one, x, z + 4)); K.place(foe, me.x * 0.95, me.z - 10, 0); K.see(this.view()); K.cut(); }
  },
  view() { const { me } = this; if (K.pixel) return K.tele(me.x * 0.9, me.z - 4, 0.86); return { at: new T.Vector3(me.x, K.wide ? 11 : 15, me.z + (K.wide ? 13 : 15)), look: new T.Vector3(me.x, 0.5, me.z - (K.wide ? 5 : 4)), fov: K.wide ? 44 : 60 }; },
  step(dt, real) {
    const { me, foe } = this, u = 1 - Math.exp(-dt * 7), gap = me.z - foe.z; this.rest.forEach(({ one, x, z }) => { K.go(one, x, z, 12); one.face = null; one.state = { alert: 1 }; }); K.crew().forEach((one) => { if (one.keeper) { one.vx = one.vz = 0; one.face = 0; one.state = { alert: 1 }; } });
    if (this.t >= 0) { this.t += dt; quiebre(K, me, foe, this.want, this.won, this.t, dt); K.see(this.view(), 7); this.after(); return; }
    if (!this.asked) {
      me.vx = lerp(me.vx, clamp(-me.x * 0.15, -3, 3), u); me.vz = lerp(me.vz, -11.5, u); me.state = { face: 'grit' }; K.dribble(me, 1.5); const dx = me.x - foe.x, dz = me.z - 7 - foe.z, d = Math.hypot(dx, dz) || 1, v = Math.min(21, d * 7); foe.vx = lerp(foe.vx, (dx / d) * v, u); foe.vz = lerp(foe.vz, (dz / d) * v - 5, u); foe.face = d < 5 ? 0 : null; K.see(this.view(), 7);
      if ((d < 2.2 && K.clock > 0.35) || K.clock > 1.5) { this.asked = true; K.easeTempo(0.3); K.sound.pop(); K.name(); K.show(K.score() + K.say(K.game.dribbled ? 'Salí por el otro lado' : 'Se tira a un lado: deslizá al otro')); this.kept = this.view(); }
      return;
    }
    this.left -= real; const span = Math.max(0.05, this.left * 0.3); if (this.fake && this.left < this.long * 0.62) { this.fake = false; this.old = this.side; this.since = K.now; this.side = -this.side; K.sound.step(); }
    me.vx = lerp(me.vx, 0, u); me.vz = lerp(me.vz, -7, u); me.state = { face: 'grit' }; K.dribble(me, 1.4); foe.face = 0; foe.state = { brace: 0.9, alert: 1, face: 'grit' }; foe.vx = clamp((me.x + this.side * 2.5 - foe.x) * 7, -9, 9); foe.vz = clamp((me.z - 3.4 - foe.z) / span, -8, 14); K.see(this.kept, 3); if (gap < 2.4) foe.vz = me.vz;
    if (this.left <= 0) this.go(0);
  },
  late() { const on = this.asked && this.t < 0 && (this.good || !K.game.dribbled); K.world.trace(on ? huella(this.me, -this.side) : null, (i, n) => lerp(0.26, 0.14, i / n)); },
  go(dir) {
    if (!this.asked || this.t >= 0) return; const right = dir == -this.side || (this.old && K.now - this.since < 0.28 && dir == -this.old); this.won = !!dir && right; this.want = dir || this.side; this.t = 0; K.game.dribbled = true; K.world.trace(null); K.tempo(0.85); K.easeTempo(1); K.buzz(10); K.show(K.score()); this.foe.act = { k: 'slide' }; this.foe.settled = false; K.sound.cut(); this.why = dir ? 'lado' : 'tarde';
  },
  after() {
    const { me, won, t } = this; if (t > (won ? 0.3 : 0.26) && !this.said) { this.said = true; if (won) { K.shout(this.good ? '¡Qué gambeta!' : '¡Se lo sacó!'); K.sound.crowd(0.25, 2); K.world.happy = true; } else { K.shout('¡Te la sacó!', 'rojo'); K.show(K.score() + K.say(this.why == 'lado' ? 'Era para el otro lado' : 'Deslizá antes')); K.sound.crowd(0.1, 1.2); } }
    if (won && t > 0.85 && !this.gone) { this.gone = true; K.teeUp({ id: me.name, x: me.x, z: me.z }, true); } if (!won && t > 1.25 && !this.gone) { this.gone = true; K.wipe(() => K.advance({ kind: 'robada', mine: true, why: this.why, foe: this.foe.name })); }
  },
  down(x, y) { this.path = [x, y]; }, move(x) { if (this.path && Math.abs(x - this.path[0]) > 26) { const dir = Math.sign(x - this.path[0]); this.path = null; this.go(dir); } }, up() { this.path = null; }, cancel() { this.path = null; },
  key(code) { if (code == 'ArrowLeft') this.go(-1); if (code == 'ArrowRight') this.go(1); },
});
