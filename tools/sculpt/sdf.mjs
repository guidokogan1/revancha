export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const seeded = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

export const join = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const carve = (a, b, k) => -join(-a, b, k);
export const meet = (a, b, k) => -join(-a, -b, k);

export const ball = (x, y, z, cx, cy, cz, r) => Math.hypot(x - cx, y - cy, z - cz) - r;
export const egg = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const px = (x - cx), py = (y - cy), pz = (z - cz);
  const k0 = Math.hypot(px / rx, py / ry, pz / rz), k1 = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
  return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
export const rod = (x, y, z, a, b, ra, rb = ra) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - lerp(ra, rb, t);
};
export const slab = (x, y, z, cx, cy, cz, hx, hy, hz, r) => {
  const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r, qz = Math.abs(z - cz) - hz + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
};
export const spin = (x, y, angle) => { const c = Math.cos(angle), s = Math.sin(angle); return [x * c + y * s, y * c - x * s]; };

const lattice = new Float32Array(4096);
{ const random = seeded(5); for (let i = 0; i < 4096; i++) lattice[i] = random() * 2 - 1; }
export const noise = (x, y, z) => {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy); fz *= fz * (3 - 2 * fz);
  const at = (i, j, k) => lattice[((ix + i) & 15) + (((iy + j) & 15) << 4) + (((iz + k) & 15) << 8)];
  const side = (k) => lerp(lerp(at(0, 0, k), at(1, 0, k), fx), lerp(at(0, 1, k), at(1, 1, k), fx), fy);
  return lerp(side(0), side(1), fz);
};

export function mesh(field, min, max, cell) {
  const dims = [0, 1, 2].map((k) => Math.ceil((max[k] - min[k]) / cell) + 1), [nx, ny, nz] = dims;
  const values = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => i + nx * (j + ny * k), block = 6, reach = block * cell * 0.95;
  for (let k = 0; k < nz; k += block) for (let j = 0; j < ny; j += block) for (let i = 0; i < nx; i += block) {
    const far = field(min[0] + (i + block / 2) * cell, min[1] + (j + block / 2) * cell, min[2] + (k + block / 2) * cell);
    const skip = Math.abs(far) > reach * 1.5;
    for (let c = k; c < Math.min(k + block, nz); c++) for (let b = j; b < Math.min(j + block, ny); b++) for (let a = i; a < Math.min(i + block, nx); a++) values[at(a, b, c)] = skip ? far : field(min[0] + a * cell, min[1] + b * cell, min[2] + c * cell);
  }
  const ids = new Int32Array(nx * ny * nz).fill(-1), points = [], index = [];
  const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = corners.map(([a, b, c]) => values[at(i + a, j + b, k + c)]);
    let sum = [0, 0, 0], count = 0;
    for (const [a, b] of edges) {
      if (v[a] < 0 === v[b] < 0) continue;
      const t = v[a] / (v[a] - v[b]);
      for (let q = 0; q < 3; q++) sum[q] += lerp(corners[a][q], corners[b][q], t);
      count++;
    }
    if (!count) continue;
    ids[at(i, j, k)] = points.length / 3;
    points.push(min[0] + (i + sum[0] / count) * cell, min[1] + (j + sum[1] / count) * cell, min[2] + (k + sum[2] / count) * cell);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) index.push(a, c, b, a, d, c); else index.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v = values[at(i, j, k)] < 0;
    if (v !== values[at(i + 1, j, k)] < 0) quad(ids[at(i, j - 1, k - 1)], ids[at(i, j, k - 1)], ids[at(i, j, k)], ids[at(i, j - 1, k)], !v);
    if (v !== values[at(i, j + 1, k)] < 0) quad(ids[at(i - 1, j, k - 1)], ids[at(i - 1, j, k)], ids[at(i, j, k)], ids[at(i, j, k - 1)], !v);
    if (v !== values[at(i, j, k + 1)] < 0) quad(ids[at(i - 1, j - 1, k)], ids[at(i, j - 1, k)], ids[at(i, j, k)], ids[at(i - 1, j, k)], !v);
  }
  const e = cell * 0.35, normals = new Float32Array(points.length);
  const slope = (x, y, z) => { const g = [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)], size = Math.hypot(...g) || 1; return [g.map((v) => v / size), size / (2 * e)]; };
  for (let i = 0; i < points.length; i += 3) {
    for (let pass = 0; pass < 2; pass++) {
      const [g, rate] = slope(points[i], points[i + 1], points[i + 2]), d = clamp(field(points[i], points[i + 1], points[i + 2]) / Math.max(rate, 0.4), -cell * 0.5, cell * 0.5);
      for (let q = 0; q < 3; q++) points[i + q] -= g[q] * d;
    }
    normals.set(slope(points[i], points[i + 1], points[i + 2])[0], i);
  }
  return { position: new Float32Array(points), normal: normals, index: new Uint32Array(index) };
}
