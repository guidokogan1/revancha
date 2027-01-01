import * as T from 'three';
import { clamp, lerp } from '../src/gfx/core.js';

const SLIDE = 0.24, LANE = 0.46, FLY = 0.64, BACK = 42;
const WHY = { lado: 'Era para el otro lado', tarde: 'Llegaste tarde', temprano: 'Te vio venir' };

export const corte = (K) => ({
  reel: true, turned: -1,
  enter() {
    const { game } = K, side = Math.random() < 0.5 ? -1 : 1, h = K.hard('quita');
    Object.assign(this, { lead: game.foe, side, h, calls: 0.95 + Math.random() * 0.7, tell: 0.46 - h * 0.19, fake: h > 0.25 && Math.random() < h * 0.6 ? 0.3 : 0, help: K.ayuda('cortes'), want: null, t: 0 }); this.mates = K.others(1, [game.foe]);
    K.show(K.score() + K.say(`Con ${K.CAST[game.back].name}: cortá el pase`)); if (K.pixel) K.name(game.back);
  },
  ancho() { return K.pixel ? 14 : K.wide ? 11 : 8.6; }, foe() { return K.team[K.game.foe]; }, mine() { return K.team[K.game.back]; },
  spot(side = this.side) { const { x, z } = this.from || this.foe(); return [lerp(x, side * this.ancho(), LANE), lerp(z - 1.7, BACK, LANE)]; },
  early() { return this.asked ? this.calls + this.fake + this.tell + FLY * LANE - SLIDE - K.clock : 9; },
  view() {
    if (K.pixel) return K.over(0, 52, K.wide ? 66 : 38);
    const { wide } = K; return wide ? { at: new T.Vector3(0, 18, 26), look: new T.Vector3(0, 0, 52), fov: 46 } : { at: new T.Vector3(0, 27, 15), look: new T.Vector3(0, 0, 50), fov: 62 };
  },
  step(dt) {
    const foe = this.foe(), mine = this.mine(), { ball, team } = K, { vega } = team; vega.vx = Math.sin(K.now) * 0.8; vega.vz = 0; vega.face = 0; vega.state = { brace: 0.5, alert: 1 };
    this.mates.forEach((id, i) => { const one = team[id], s = i ? 1 : -1; if (this.caught == one) { one.vx = one.vz = 0; one.state = { face: 'joy' }; return; } K.go(one, s * this.ancho() + Math.sin(K.now * 1.7 + i * 2) * 0.7, BACK, 5); one.face = Math.atan2(foe.x - one.x, foe.z - one.z); one.state = { alert: 1 }; });
    if (!this.sent) {
      const { clock } = K, looks = this.asked && clock < this.calls + this.fake ? -this.side : this.side; if (clock >= this.calls && !this.asked) { this.asked = true; K.easeTempo(0.5 + this.h * 0.16); K.sound.pop(); }
      if (!this.asked) { foe.vz = -4.5; foe.vx = Math.sin(clock * 4) * 2; foe.face = Math.PI + Math.sin(clock * 4) * 0.2; foe.state = { face: 'grit' }; K.dribble(foe, 1.6); }
      else { foe.vx *= 0.8; foe.vz *= 0.8; const way = Math.atan2(looks * this.ancho() - foe.x, BACK - foe.z); foe.face = way; foe.state = { face: 'grit', open: looks, lean: looks }; Object.assign(ball, { free: false, x: lerp(ball.x, foe.x + Math.sin(way) * 1.7, 0.3), z: lerp(ball.z, foe.z + Math.cos(way) * 1.7, 0.3), y: K.R }); if (!foe.act && clock > this.calls + this.fake + this.tell - 0.2) foe.act = { k: 'kick', w: 0.2, how: 'pass', power: 0.7, left: false, tee: { x: ball.x, y: ball.z } }; }
      if (this.asked && clock >= this.calls + this.fake + this.tell) { this.sent = 0.0001; this.from = { x: foe.x, z: foe.z }; this.start = [ball.x, ball.z]; K.sound.hit(); K.buzz(12); if (K.pixel) K.world.ring(ball.x, ball.z, 1); }
    } else if (!this.hit) {
      this.sent += dt; const k = Math.min(1, this.sent / FLY), to = this.mates[this.side > 0 ? 1 : 0]; Object.assign(ball, { free: false, x: lerp(this.start[0], this.side * this.ancho(), k), z: lerp(this.start[1], BACK + 1.2, k), y: K.R + Math.sin(k * Math.PI) * 0.5 }); foe.vx *= 0.9; foe.vz *= 0.9;
      if (this.won && k >= LANE) this.steal(foe, mine); else if (k >= 1 && !this.caught) { this.caught = team[to]; this.caught.body.receive(); this.paso(); }
    }
    if (this.want == null) { mine.vx = Math.sin(K.now * 3) * 0.9; mine.vz = 0; mine.face = 0; mine.state = { brace: 0.6, alert: 1, face: 'grit' }; }
    else { this.t += dt; const met = this.t > SLIDE, k = met ? Math.exp(-(this.t - SLIDE) * 9) * 0.5 : 1; mine.vx = this.rush[0] * k; mine.vz = this.rush[1] * k; if (this.hit && this.t > SLIDE + 0.3) mine.state = this.t > SLIDE + 0.55 ? { cheer: 1, lead: 1, face: 'joy' } : { face: 'joy' }; else mine.state = { face: 'grit' }; if (Math.random() < 0.6 && k > 0.2) K.world.dust(mine.x, mine.z + 1, 1, 0.6); }
    if (this.out) { this.out += dt; if (this.out > (this.hit ? 1.25 : 0.95) && !this.gone) this.leave(); }
    K.see(this.view(), 5);
  },
  late() { const { target } = K.world, on = this.help && this.asked && this.want == null && !this.out && K.clock > this.calls + this.fake; target.visible = !!on; if (!on) return; const [x, z] = this.spot(); target.position.set(x, 0.3, z); target.quaternion.copy(K.world.camera.quaternion); target.children[1].material.color.set('#ffcf1f'); target.scale.setScalar(K.pixel ? 1.5 : 1.1); },
  steal(foe, mine) { const { ball, world } = K; this.hit = true; this.out = 0.001; K.easeTempo(1); K.tempo(0.3); K.easeTempo(1); Object.assign(ball, { free: true, vx: this.side * 3, vy: 7, vz: 12 }); K.sound.hit(); K.sound.crowd(0.25, 2); K.buzz(50); K.shake(0.3); world.dust(ball.x, ball.z, K.pixel ? 6 : 14, 1); if (K.pixel) world.burst(ball.x, 0.9, ball.z, 0.7); foe.state = { mood: 'sad' }; mine.settled = false; world.happy = true; K.shout('¡La cortaste!'); K.show(K.score()); },
  paso() { this.lost = true; this.out = 0.001; this.why ||= 'tarde'; K.easeTempo(1); K.shout('¡Pasó!', 'rojo'); K.show(K.score() + K.say(WHY[this.why])); K.sound.crowd(0.1, 1); },
  leave() { this.gone = true; const { won, why, game = K.game } = this, next = this.caught && this.caught.name, tail = { kind: won ? 'quite' : 'pasa', mine: won, note: WHY[why] || '', why }; if (!won) game.facts.pasa++; K.wipe(() => (won || game.solo ? K.advance(tail) : K.open('remate', { second: true, foe: next, back: K.others(0, [game.back])[0] }))); },
  go(side) {
    if (this.want != null || this.out || !side) return; const mine = this.mine(), late = this.early(); if (!this.asked) { this.side = -side; this.why = 'temprano'; } else if (side != this.side) this.why = 'lado'; else if (late < -0.03) this.why = 'tarde'; this.won = !this.why; this.want = side; this.t = 0; K.world.target.visible = false; K.buzz(10); K.sound.cut(); K.show(K.score()); if (!K.game.drill) { K.libro.seen.cortes = (K.libro.seen.cortes || 0) + 1; K.guardar(); }
    const [x, z] = this.spot(side); mine.act = { k: 'slide' }; this.rush = [(x - side * 1.3 - mine.x) / SLIDE, (z - mine.z) / SLIDE]; mine.face = Math.atan2(...this.rush); if (!this.asked) { this.calls = K.clock; this.fake = 0; }
  },
  down(x, y) { this.path = [x, y]; }, move(x) { if (this.path && Math.abs(x - this.path[0]) > 26) { this.go(-Math.sign(x - this.path[0])); this.path = null; } },
  up() { if (this.path) this.go(this.path[0] > K.W / 2 ? -1 : 1); this.path = null; }, cancel() { this.path = null; },
  key(code) { if (code == 'ArrowLeft') this.go(1); if (code == 'ArrowRight') this.go(-1); },
});
