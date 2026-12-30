import { clamp, lerp } from '../src/gfx/core.js';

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
