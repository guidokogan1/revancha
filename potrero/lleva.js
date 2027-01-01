import * as T from 'three';
import { clamp } from '../src/gfx/core.js';

const NEAR = 38, FACE = 15, SLOW = 0.06, WAIT = 0.3, TALL = 5, TOUCH = 50;

export const lleva = (K) => ({
  enter() {
    const { sim, game } = K, { owner } = sim.ball; K.easeTempo(SLOW); K.sound.pop(); K.buzz(8);
    Object.assign(this, { mates: sim.side(0).filter((one) => !one.gk), man: null, dir: null, goal: null, path: null, keys: new Set(), run: 0, still: 1, lessons: K.game.drill ? 9 : K.libro.seen.correr || 0 });
    sim.want = 'yo'; const level = K.hard('atk', owner.id); sim.pilot = { dir: null, tell: clamp(0.52 - level * 0.06, 0.44, 0.52), miss: clamp(3.4 - level * 0.7, 2.4, 3.4) }; sim.wait = WAIT; this.take(owner); game.alone = true; game.giver = K.others(0, [owner.id])[0];
    this.text = K.game.drill || this.lessons < 2 ? 'Tocá el pasto para correr' : ''; this.draw();
  },
  draw() {
    K.show(K.score() + (this.text ? K.say(this.text) : '') + this.mates.map((one, i) => `<button class="spot" data-do="pase${i}" aria-label="Pasarle a ${K.CAST[one.id].name}"><i></i></button>`).join('') + `<button class="patea anda" data-do="corre" aria-label="Correr para adelante">${K.sign('correr')}</button><i class="destino"></i><button class="patea" data-do="patea" aria-label="Patear">${K.sign('atacar')}</button><div class="ojo">!</div>`);
    this.spots = [...K.ui.querySelectorAll('.spot')]; this.boot = K.ui.querySelector('.patea:not(.anda)'); this.eye = K.ui.querySelector('.ojo'); this.legs = K.ui.querySelector('.anda'); this.flag = K.ui.querySelector('.destino'); this.late();
  },
  teach(text) { if (this.lessons > 1 || this.text == text || this.over) return; this.text = text; this.draw(); },
  take(one) { this.man = one; this.goal = null; this.lead = one.id; K.sim.pilot.quick = K.habil(one.id); this.tags = null; },
  step(dt, real) {
    const { sim, game } = K, { ball, pilot } = sim; if (this.ya) { pilot.dir = null; K.easeTempo(0.9); sim.tick(dt); K.live(); this.ya.left -= real; if (this.ya.left < 0 && !this.gone) { this.gone = true; sim.suelta(); K.advance(this.ya.tail); } return; }
    const { owner } = ball, dir = this.keys.size ? this.arrows() : this.dir || this.course(); pilot.dir = dir;
    const moving = !!dir || !owner || !!owner.wind || this.over; if (dir) this.run += real; this.still = moving ? 0 : this.still + real;
    K.easeTempo(this.over ? 1 : moving ? (sim.men.some((one) => one.tell != null) ? 0.9 : 1.08) : Math.max(0.7 - this.still * 1.7, clamp((this.still - 2.5) * 0.08, SLOW, 0.4))); if (!game.solo) game.time = Math.min(K.LAST, game.time + dt * 0.5);
    sim.tick(dt); K.live(); if (game.drill && !this.over) { game.drill.mira(this); if (this.ya) return; } if (this.over) { this.over += dt; if (this.over > 0.85 && !this.gone) { this.gone = true; sim.suelta(); K.advance({ kind: 'robada', mine: true, why: this.why, foe: this.foe, suelto: true }); } return; }
    const now = ball.owner; if (now && now.t == 1) { this.lost(now); return; }
    if (now && now.t == 0 && !now.gk && now != this.man) { game.giver = this.man.id; game.alone = false; this.take(now); K.sound.step(); K.buzz(8); }
    if (now == this.man && now.z < FACE && this.near() && !now.wind) { this.shoot(); return; }
    if (this.lessons < 2) { if (this.near()) this.teach('Pateá cuando quieras'); else if (this.run > 1.1) this.teach('Tocá a uno para pasarla'); }
  },
  lost(foe) { this.over = 0.001; this.foe = foe.id; this.why = K.sim.cut ? 'pase' : 'quite'; K.sim.cut = false; K.shout(this.why == 'pase' ? '¡La cortaron!' : '¡Te la sacó!', 'rojo'); K.sound.crowd(0.1, 1.2); K.buzz(40); this.text = ''; K.name(); K.show(K.score() + (K.game.drill ? K.say(K.game.drill.nota({ kind: 'robada' })) : '')); this.spots = []; this.boot = null; this.goal = null; this.learn(); },
  cierra(tail, ok) { this.ya = { tail, left: 0.9 }; this.dir = this.goal = null; this.keys.clear(); K.name(); K.shout(ok ? '¡Bien!' : 'Casi', ok ? 'oro' : 'rojo'); if (ok) K.sound.crowd(0.15, 1.2); K.show(K.score() + K.say(K.game.drill.nota(tail))); this.spots = []; this.boot = null; },
  learn() { if (K.game.drill) return; if (this.run > 0.6 || !K.game.alone) { K.libro.seen.correr = this.lessons + 1; K.guardar(); } },
  near() { const { man } = this; if (K.game.drill && K.game.drill.one.id != 'encarar') return false; return K.sim.ball.owner == man && man.z < NEAR && !man.wind; },
  shoot() { if (this.over || this.gone || !this.near()) return; this.gone = true; const { man } = this; K.sim.suelta(); this.learn(); K.sound.pop(); K.buzz(12); K.tempo(1); K.teeUp(man); },
  pass(i) {
    const { sim } = K, mate = this.mates[i], { man } = this; if (this.over || !mate || mate == man || sim.ball.owner != man || man.wind) return;
    const one = sim.passes(man).find((other) => other.mate == mate); K.sound.pop(); K.buzz(10); sim.pass(man, one, one.room < 2.6 ? 'alto' : ''); K.tempo(1);
  },
  late() {
    if (!this.spots || !this.spots.length) return; const { sim, W, H } = K, { man } = this, paused = !this.dir && !this.goal && !this.keys.size && sim.ball.owner == man && !man.wind, list = sim.passes(man); document.body.classList.toggle('corriendo', !paused);
    if (this.tags != man.id) { this.tags = man.id; K.name(man.id); }
    this.spots.forEach((node, i) => { const one = this.mates[i], [x, y] = K.project(one.x, 3, one.z), low = K.project(one.x, 0.1, one.z)[1], seen = one != man && x > 12 && x < W - 12 && y > 60 && y < H - 40; node.style.visibility = seen ? '' : 'hidden'; if (!seen) return; const { room } = list.find((other) => other.mate == one); node.classList.toggle('tapado', room < 2.2); const top = clamp(y, 96, H - 90); node.style.transform = `translate(${clamp(x, 34, W - 34)}px,${top}px)`; node.style.setProperty('--foot', `${Math.min(low, H - 18) - top}px`); });
    const foe = sim.side(1).find((one) => one.tell != null); this.eye.style.visibility = foe ? '' : 'hidden'; if (foe) { const [a, b] = K.project(foe.x, K.pixel ? 7.6 : 7.4, foe.z); this.eye.style.transform = `translate(${a}px,${b}px) translate(-50%,-50%)`; }
    this.boot.style.visibility = this.near() ? '' : 'hidden';
this.legs.classList.toggle('va', !!(this.goal && this.goal.arco));
    const { goal } = this; this.flag.style.visibility = goal && !goal.arco ? '' : 'hidden'; if (goal && !goal.arco) { const [gx, gy] = K.project(goal.x, 0.1, goal.z); this.flag.style.transform = `translate(${gx}px,${gy}px) translate(-50%,-50%)`; }
  },
  toward(x, y) {
    const { camera } = K.world, look = camera.getWorldDirection(new T.Vector3()), flat = Math.hypot(look.x, look.z) || 1, fx = look.x / flat, fz = look.z / flat, up = -y / Math.max(0.45, -look.y), dx = -fz * x + fx * up, dz = fx * x + fz * up, d = Math.hypot(dx, dz) || 1; return [dx / d, dz / d];
  },
  course() { const { goal, man } = this; if (!goal || K.sim.ball.owner != man) return null; const dx = (goal.arco ? man.x * 0.35 : goal.x) - man.x, dz = goal.z - man.z, d = Math.hypot(dx, dz); if (d < 1.2) { this.goal = null; return null; } return [dx / d, dz / d]; },
  ground(x, y) { const { camera } = K.world, ray = new T.Vector3((x / K.W) * 2 - 1, 1 - (y / K.H) * 2, 0.5).unproject(camera).sub(camera.position), k = -camera.position.y / ray.y; return k > 0 ? { x: clamp(camera.position.x + ray.x * k, -28, 28), z: clamp(camera.position.z + ray.z * k, 0, 100) } : { arco: true, z: 0 }; },
  arrows() { const { keys } = this, x = (keys.has('ArrowRight') || keys.has('KeyD')) - (keys.has('ArrowLeft') || keys.has('KeyA')), y = (keys.has('ArrowDown') || keys.has('KeyS')) - (keys.has('ArrowUp') || keys.has('KeyW')); return x || y ? this.toward(x, y) : null; },
  grab(x, y) {
    const { man } = this; return this.mates.map((one, i) => { if (one == man) return [1e9, i]; const [a, b] = K.project(one.x, TALL, one.z), [c, d] = K.project(one.x, 0, one.z), k = clamp(((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1), 0, 1); return [Math.hypot(a + (c - a) * k - x, b + (d - b) * k - y), i]; }).sort((p, q) => p[0] - q[0])[0];
  },
  tap(x, y, first) {
    const { man } = this, now = this.grab(x, y), held = first && first[0] < now[0] ? first : now, best = this.mates.map((one, i) => { const [a, b] = K.project(one.x, 2.4, one.z); return [one == man ? 1e9 : Math.hypot(a - x, b - y), i]; }).sort((a, b) => a[0] - b[0])[0], [left, top] = K.project(-10, 8, 0), [right, low] = K.project(10, 0, 0);
    if (this.near() && x > Math.min(left, right) && x < Math.max(left, right) && y > top - 10 && y < low + 12 && best[0] > 34) { this.shoot(); return; } if (held[0] < TOUCH) { this.pass(held[1]); return; } this.goal = this.ground(x, y); K.sound.pop();
  },
  press(what) { if (what == 'patea') this.shoot(); else if (what == 'corre') { this.goal = { arco: true, z: 0 }; K.sound.pop(); K.buzz(8); } else this.pass(+what.slice(4)); },
  touch(x, y, what) { if (what) this.press(what); else this.tap(x, y); },
  down(x, y) { this.path = [x, y]; this.born = K.now; this.first = this.grab(x, y); },
  move(x, y) {
    if (!this.path) return; const dx = x - this.path[0], dy = y - this.path[1], d = Math.hypot(dx, dy); if (d < (this.dir ? 7 : this.first[0] < TOUCH ? 30 : 13)) return;
    this.goal = null; this.dir = this.toward(dx, dy); if (d > 54) this.path = [x - (dx / d) * 54, y - (dy / d) * 54];
  },
  up() { const { path, dir } = this; this.path = this.dir = null; if (path && !dir) this.tap(...path, this.first); },
  cancel() { this.path = this.dir = this.goal = null; this.keys.clear(); },
  key(code) {
    if (/^Arrow|^Key[WASD]$/.test(code)) { this.goal = null; this.keys.add(code); return; } if (code == 'Space') this.shoot();
    if (code == 'Enter') { const [best] = K.sim.passes(this.man); if (best) this.pass(this.mates.indexOf(best.mate)); } if (/^Digit[123]$/.test(code)) this.pass(+code[5] - 1);
  },
  keyUp(code) { this.keys.delete(code); },
});
