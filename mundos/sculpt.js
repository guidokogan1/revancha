import * as T from 'three';

export const mix = (a, b, t) => a + (b - a) * t, hold = (v, a, b) => Math.min(b, Math.max(a, v));
export const cone = (a, b, r1, r2 = r1) => {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = dx * dx + dy * dy + dz * dz || 1e-9;
  const one = (x, y, z) => { const px = x - a.x, py = y - a.y, pz = z - a.z, t = hold((px * dx + py * dy + pz * dz) / l, 0, 1); return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - mix(r1, r2, t); };
  const r = Math.max(r1, r2); one.box = [Math.min(a.x, b.x) - r, Math.min(a.y, b.y) - r, Math.min(a.z, b.z) - r, Math.max(a.x, b.x) + r, Math.max(a.y, b.y) + r, Math.max(a.z, b.z) + r];
  return one;
};
export const blob = (c, r, turn) => {
  const m = turn ? new T.Matrix3().setFromMatrix4(turn).transpose().elements : null;
  const one = (x, y, z) => { let px = x - c.x, py = y - c.y, pz = z - c.z; if (m) [px, py, pz] = [m[0] * px + m[3] * py + m[6] * pz, m[1] * px + m[4] * py + m[7] * pz, m[2] * px + m[5] * py + m[8] * pz]; const k0 = Math.hypot(px / r.x, py / r.y, pz / r.z), k1 = Math.hypot(px / (r.x * r.x), py / (r.y * r.y), pz / (r.z * r.z)); return k1 < 1e-6 ? -Math.min(r.x, r.y, r.z) : (k0 * (k0 - 1)) / k1; };
  const q = Math.max(r.x, r.y, r.z); one.box = [c.x - q, c.y - q, c.z - q, c.x + q, c.y + q, c.z + q];
  return one;
};
const spread = (list) => list.reduce((o, { box }) => o.map((v, i) => (i < 3 ? Math.min(v, box[i]) : Math.max(v, box[i]))), [9, 9, 9, -9, -9, -9]);
export const off = (b, x, y, z) => { const dx = Math.max(b[0] - x, 0, x - b[3]), dy = Math.max(b[1] - y, 0, y - b[4]), dz = Math.max(b[2] - z, 0, z - b[5]); return dx * dx + dy * dy + dz * dz; };
export const melt = (k, ...list) => {
  const one = (x, y, z) => { let d = list[0](x, y, z); for (let i = 1; i < list.length; i++) { const f = list[i], far = d + k; if (far <= 0 || off(f.box, x, y, z) > far * far) continue; const e = f(x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } return d; };
  one.box = spread(list);
  return one;
};
export const slice = (f, at, normal, k = 0.015) => { const one = (x, y, z) => { const d = f(x, y, z), e = (x - at.x) * normal.x + (y - at.y) * normal.y + (z - at.z) * normal.z, h = Math.max(k - Math.abs(d - e), 0) / k; return Math.max(d, e) + h * h * k * 0.25; }; one.box = f.box; return one; };
export function carve(f, step = 0.02, rough = false) {
  const [x0, y0, z0, x1, y1, z1] = f.box.map((v, i) => (i < 3 ? v - step * 2 : v + step * 2)), nx = Math.ceil((x1 - x0) / step) + 1, ny = Math.ceil((y1 - y0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1, grid = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  const B = 4, reach = step * B * 0.866 * 1.7;
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) {
    const mid = f(x0 + (I + 1.5) * step, y0 + (J + 1.5) * step, z0 + (K + 1.5) * step), far = Math.abs(mid) > reach;
    for (let k = K; k < Math.min(K + B, nz); k++) for (let j = J; j < Math.min(J + B, ny); j++) for (let i = I; i < Math.min(I + B, nx); i++) grid[at(i, j, k)] = far ? mid : f(x0 + i * step, y0 + j * step, z0 + k * step);
  }
  const cell = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], index = [], e = step * 0.4;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = at(i, j, k), under = grid[o] < 0, up = o + nx, back = o + nx * ny; if (grid[o + 1] < 0 == under && grid[up] < 0 == under && grid[up + 1] < 0 == under && grid[back] < 0 == under && grid[back + 1] < 0 == under && grid[back + nx] < 0 == under && grid[back + nx + 1] < 0 == under) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    const edge = (a, b, c, d, g, h) => { const u = grid[at(i + a, j + b, k + c)], v = grid[at(i + d, j + g, k + h)]; if (u < 0 != v < 0) { const t = u / (u - v); sx += a + (d - a) * t; sy += b + (g - b) * t; sz += c + (h - c) * t; n++; } };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { edge(0, a, b, 1, a, b); edge(a, 0, b, a, 1, b); edge(a, b, 0, a, b, 1); }
    if (!n) continue;
    const x = x0 + (i + sx / n) * step, y = y0 + (j + sy / n) * step, z = z0 + (k + sz / n) * step; let gx = 0, gy = 0, gz = 0;
    if (rough) for (let c = 0; c < 8; c++) { const a = c & 1, b = (c >> 1) & 1, g = c >> 2, v = grid[at(i + a, j + b, k + g)]; gx += a ? v : -v; gy += b ? v : -v; gz += g ? v : -v; }
    else { gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); }
    const l = Math.hypot(gx, gy, gz) || 1;
    cell[at(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(gx / l, gy / l, gz / l);
  }
  const quad = (a, b, c, d, flip) => flip ? index.push(a, c, b, a, d, c) : index.push(a, b, c, a, c, d);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const u = grid[at(i, j, k)] < 0;
    if (u != grid[at(i + 1, j, k)] < 0) quad(cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i, j - 1, k)], !u);
    if (u != grid[at(i, j + 1, k)] < 0) quad(cell[at(i - 1, j, k - 1)], cell[at(i - 1, j, k)], cell[at(i, j, k)], cell[at(i, j, k - 1)], !u);
    if (u != grid[at(i, j, k + 1)] < 0) quad(cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], cell[at(i, j, k)], cell[at(i - 1, j, k)], !u);
  }
  const shape = new T.BufferGeometry();
  shape.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  shape.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  shape.setIndex(index);
  return shape;
}
