import * as T from 'three';
import { clamp, lerp, calm } from '../src/gfx/core.js';

export const GOAL = { half: 8.6, high: 7.2, deep: 5 };
export const slope = (y) => GOAL.deep - clamp(y / GOAL.high, 0, 1) * 2.6;
const zero = new T.Matrix4().makeScale(0, 0, 0);

export class Escena {
  constructor(canvas, options) {
    this.renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance', ...options });
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(40, 1, 0.5, 420); this.lens = { focus: 30, reach: 0 };
  }
  twin(build) { const n = this.scene.children.length; build(); const far = new T.Group(); this.scene.children.slice(n).forEach((part) => far.add(part.clone())); far.rotation.y = Math.PI; far.position.z = 104; this.scene.add(far); }
  many(n, shape, material) { const mesh = new T.InstancedMesh(shape, material, n); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < n; i++) { mesh.setMatrixAt(i, zero); mesh.setColorAt(i, new T.Color('#fff')); } this.scene.add(mesh); return { mesh, list: Array(n).fill(null), at: 0 }; }
  effects({ puff, paper, dot, hues }) {
    this.puffs = this.many(70, puff[0], puff[1]); this.paper = this.many(180, paper[0], paper[1]); this.dots = this.many(30, dot[0], dot[1]); this.dots.mesh.renderOrder = 8; this.hues = hues;
    this.target = new T.Group(); this.target.visible = false; this.scene.add(this.target);
  }
  netting(gridX, gridY) {
    const { half, high, deep } = GOAL, top = slope(high), grid = (nx, ny, at) => { const shape = new T.BufferGeometry(), pos = [], uv = [], index = [], lines = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [x, y, z] = at(i / nx, j / ny); pos.push(x, y, z); uv.push(i, j); const k = j * (nx + 1) + i; if (i < nx) lines.push(k, k + 1); if (j < ny) lines.push(k, k + nx + 1); if (i < nx && j < ny) index.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); } shape.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); shape.setIndex(index); shape.userData.lines = lines; return shape; };
    const sag = (u) => Math.sin(u * Math.PI) * 0.35;
    this.webs = [grid(gridX, gridY, (u, v) => [lerp(-half, half, u), high * v - sag(u) * v * 0.6, -lerp(deep, top, v)]), ...[-1, 1].map((s) => grid(Math.round(gridX * 0.3), gridY, (u, v) => [s * half, high * v, -u * lerp(deep, top, v)])), grid(gridX, Math.round(gridY * 0.35), (u, v) => [lerp(-half, half, u), high - sag(u) * Math.sin(v * Math.PI) * 1.5 - sag(u) * v * 0.6, -top * v])];
    this.back = this.webs[0]; this.rest = this.back.attributes.position.array.slice(); return this.webs;
  }
  net(x, y, power) { this.hit = { x, y, t: 0, power }; }
  calmNet() { this.hit = null; const p = this.back.attributes.position; p.array.set(this.rest); p.needsUpdate = true; this.paper.list.forEach((one, i) => { if (one) { this.paper.list[i] = null; this.paper.mesh.setMatrixAt(i, zero); } }); this.paper.mesh.instanceMatrix.needsUpdate = true; }
  billow(dt) {
    if (!this.hit) return;
    const { x, y, power } = this.hit, p = this.back.attributes.position, t = (this.hit.t += dt), push = power * (Math.exp(-t * 2.4) * (0.55 + 0.45 * Math.cos(t * 13)) + 0.12);
    for (let i = 0; i < p.count; i++) { const a = this.rest[i * 3], b = this.rest[i * 3 + 1], hold = Math.min(1, (GOAL.half - Math.abs(a)) / 2) * Math.min(1, (GOAL.high - b) / 1.5) * Math.min(1, b / 0.8 + 0.2); p.setZ(i, this.rest[i * 3 + 2] - Math.exp(-((a - x) ** 2 + (b - y) ** 2) / 9) * push * hold); }
    p.needsUpdate = true;
  }
  shade(size) { const mesh = new T.Mesh(new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2), this.blot()); mesh.renderOrder = 1; this.scene.add(mesh); return mesh; }
  puff(x, y, z, size, { hex, vx = 0, vy = 1.4, vz = 0, life = 0.55 } = {}) { const { list, mesh } = this.puffs, i = this.puffs.at++ % list.length; list[i] = { x, y, z, vx, vy, vz, size, t: 0, life }; mesh.setColorAt(i, new T.Color(hex || this.hues.dust)); mesh.instanceColor.needsUpdate = true; }
  dust(x, z, n, size, back = [0, 0]) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, k = 1.5 + Math.random() * 3; this.puff(x, 0.3, z, size * (0.25 + Math.random() * 0.35), { vx: Math.cos(a) * k + back[0], vz: Math.sin(a) * k + back[1], vy: 1 + Math.random() * 1.6, life: 0.45 + Math.random() * 0.35 }); } }
  party(x, y, z, n) { const { list, mesh } = this.paper; for (let k = 0; k < n; k++) { const i = this.paper.at++ % list.length, a = Math.random() * 6.28, far = Math.random() * 13; list[i] = { x: x + (Math.random() - 0.5) * 18, y, z, vx: Math.cos(a) * far, vy: 13 + Math.random() * 15, vz: 5 + Math.sin(a) * far, t: 0, life: 5, spin: [Math.random() * 6, Math.random() * 6, 3 + Math.random() * 6] }; mesh.setColorAt(i, new T.Color(this.hues.paper[k % this.hues.paper.length])); } mesh.instanceColor.needsUpdate = true; }
  trace(points, sizes) { const m = new T.Matrix4(), { mesh } = this.dots; for (let i = 0; i < 30; i++) { const p = points && points[i], k = p ? sizes(i, points.length) : 0; mesh.setMatrixAt(i, p ? m.makeScale(k, k, k).setPosition(...p) : zero); } mesh.instanceMatrix.needsUpdate = true; }
  drift(dt) {
    const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), at = new T.Vector3(), k = new T.Vector3();
    [this.puffs, this.paper].forEach(({ mesh, list }, kind) => {
      list.forEach((one, i) => {
        if (!one) return;
        one.t += dt; const left = 1 - one.t / one.life;
        if (left <= 0) { list[i] = null; mesh.setMatrixAt(i, zero); return; }
        const drag = Math.exp(-dt * (kind ? 1.7 : 2.6)); one.vx *= drag; one.vz *= drag; one.vy = kind ? Math.max(one.vy - 24 * dt, -4.5) : one.vy * drag; one.x += one.vx * dt; one.y += one.vy * dt; one.z += one.vz * dt;
        if (kind) { if (one.y < 0.08) { one.y = 0.08; one.vx = one.vz = 0; q.setFromEuler(e.set(0, one.spin[1], 0)); } else q.setFromEuler(e.set(one.spin[0] + one.t * one.spin[2], one.spin[1] + one.t * 3, 0)); k.setScalar(Math.min(1, left * 5)); }
        else { q.copy(this.camera.quaternion); const grow = this.swellPuff(one, left); k.setScalar(grow); }
        mesh.setMatrixAt(i, m.compose(at.set(one.x, one.y, one.z), q, k));
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
  dispose() { this.renderer.dispose(); this.renderer.forceContextLoss(); }
}
export { clamp, lerp, calm };
