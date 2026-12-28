import * as T from 'three';
import { clamp, calm, clay } from './core.js';

const VIEW = 2 * Math.tan((26 * Math.PI) / 360);

const SETS = {
  title: {
    spots: [[52, 30, -0.12, 'boot'], [48, 26.2, 0.3, 'arms', 45.6], [57.6, 26.8, -0.46, 'arms']],
    wide: [[52.2, 30.2, 13.8, 6.6], [52, 30.4, 5.6, 6.4]], area: [[0.43, 0.05, 1, 0.99], [0, 0.17, 1, 0.68]], yaw: 0.1, tilt: 0.05,
  },
  duel: {
    spots: [[48.9, 32, 0.8, 'boot'], [53.1, 32, -0.8, 'arms']],
    wide: [[51, 32, 8, 6.2], [51, 32, 6.9, 5, 3.7]], area: [[0.22, 0.17, 0.78, 0.7], [0, 0.23, 1, 0.68]], yaw: 0, tilt: 0.06,
  },
  team: {
    spots: [[72, 24, 0, 'arms'], [66.4, 24.6, 0.12, 'boot'], [69.2, 23.4, 0.06, 'arms'], [74.8, 23.4, -0.06, 'arms'], [77.6, 24.6, -0.12, 'arms']],
    wide: [[72, 24, 16, 6.4], [72, 24, 15, 6.4]], area: [[0.1, 0.02, 0.9, 0.62], [0, 0.03, 1, 0.3]], yaw: -0.22, tilt: 0.09,
  },
  star: {
    spots: [[30, 28, 0.22, 'boot']],
    wide: [[30, 28, 4.6, 6.4], [30, 28, 3.6, 4.1, 4.1]], area: [[0.01, 0.1, 0.33, 0.88], [0, 0.075, 0.5, 0.36]], yaw: 0.3, tilt: 0.04,
  },
  cup: {
    spots: [[20.4, 33.4, 0.3, 'arms']], prop: [17.4, 34],
    wide: [[18.6, 34, 7, 7], [18.6, 34, 6.6, 4.4, 4]], area: [[0.41, 0.12, 0.69, 0.86], [0.1, 0.04, 0.9, 0.28]], yaw: -0.3, tilt: 0.05,
  },
  podium: {
    spots: [[46.9, 31.2, 0.3, 'party'], [53.3, 31.2, -0.3, 'party'], [44.6, 28.6, 0.4, 'party'], [55.6, 28.6, -0.4, 'party']], prop: [50.1, 32],
    wide: [[50.1, 32, 15, 8.2], [50.1, 32, 9, 8.2]], area: [[0.05, 0.05, 0.95, 0.6], [0, 0.08, 1, 0.55]], yaw: 0, tilt: 0.03,
  },
  win: {
    spots: [[50, 31.4, 0, 'party'], [46.8, 29.9, 0.28, 'party'], [53.2, 29.9, -0.28, 'party'], [56.2, 28.2, -0.36, 'party', 60]], burst: true,
    wide: [[50.6, 30.6, 11, 7], [50, 31, 6.2, 4.3, 3.9]], area: [[0.03, 0.2, 0.6, 0.97], [0, 0.24, 1, 0.56]], yaw: 0, tilt: 0.03,
  },
  lose: {
    spots: [[50, 31.4, 0.2, 'sad'], [53.6, 29.9, -0.3, 'sad'], [46.4, 29.6, 0.5, 'sad', 42]],
    wide: [[50, 30.6, 10, 7], [51.6, 31, 6, 4.2, 3.6]], area: [[0.03, 0.2, 0.6, 0.97], [0, 0.24, 1, 0.56]], yaw: 0, tilt: 0.03,
  },
  mail: {
    spots: [[62, 24, -0.34, 'arms']],
    wide: [[62, 24, 4, 6.6], [62, 24, 4, 5, 3.6]], area: [[0.75, 0.1, 0.99, 0.9], [0.1, 0.04, 0.9, 0.3]], yaw: 0.36, tilt: 0.05,
  },
  kit: {
    spots: [[50, 34, 0.1, 'juggle']],
    wide: [[50, 34, 4.4, 6.6], [50, 34, 4.4, 6.4]], area: [[0.04, 0.05, 0.5, 0.97], [0, 0.02, 1, 0.36]], yaw: 0, tilt: 0.05,
  },
  ground: { spots: [], wide: [[50, 30, 118, 52], [50, 32, 76, 34]], area: [[0, 0.1, 0.62, 0.92], [0, 0.07, 1, 0.42]], yaw: 0.3, tilt: 0.42 },
};

export const setOf = (kind) => SETS[kind];

export function shotOf(kind, width, height, now, room) {
  const set = SETS[kind], tall = height > width ? 1 : 0, [x, z, wide, high, middle] = set.wide[tall], [left, top, right, bottom] = room && room[2] - room[0] > 0.15 && room[3] - room[1] > 0.1 ? room : set.area[tall];
  const dist = Math.max(high / ((bottom - top) * VIEW), wide / ((right - left) * VIEW * (width / height)));
  const slow = kind == 'ground' ? now * 0.05 : Math.sin(now * 0.24) * 0.07;
  return {
    x, z, y: middle ?? (kind == 'ground' ? 4 : high / 2 - 0.35), dist, tilt: set.tilt,
    yaw: set.yaw + (calm ? 0 : kind == 'ground' ? Math.sin(slow) * 0.6 : slow),
    sx: (left + right) / 2 - 0.5, sy: 0.5 - (top + bottom) / 2,
  };
}

export function trophy() {
  const group = new T.Group();
  const gold = clay({ color: '#ffbe2e', rough: 0.22, metalness: 0.9, side: T.DoubleSide }), wood = clay({ color: '#5a3320', rough: 0.5 }), crate = clay({ color: '#c98d4e' }), slat = clay({ color: '#8d5b2c' });
  const add = (geometry, material, x, y, z) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const line = [[0, 0], [0.62, 0], [0.62, 0.16], [0.3, 0.34], [0.17, 0.62], [0.17, 0.86], [0.4, 1.06], [0.74, 1.5], [0.92, 2.1], [0.98, 2.62], [1.04, 2.7], [0.9, 2.72], [0.84, 2.6], [0.72, 2.0], [0, 1.4]];
  add(new T.LatheGeometry(line.map(([a, b]) => new T.Vector2(a, b)), 48), gold, 0, 2.62, 0);
  [-1, 1].forEach((side) => {
    const curve = new T.CatmullRomCurve3([[0.86, 4.98], [1.5, 5.06], [1.62, 4.5], [1.18, 3.98], [0.6, 3.9]].map(([a, b]) => new T.Vector3(a * side, b, 0)));
    add(new T.TubeGeometry(curve, 20, 0.12, 12), gold, 0, 0, 0);
  });
  add(new T.CylinderGeometry(0.78, 0.86, 0.42, 20), wood, 0, 2.42, 0);
  add(new T.BoxGeometry(2.7, 2.2, 2.1), crate, 0, 1.1, 0);
  [0.42, 1.12, 1.82].forEach((y) => { add(new T.BoxGeometry(2.84, 0.1, 2.24), slat, 0, y, 0); });
  return group;
}

export const ease = (from, to, t) => { const k = clamp(t, 0, 1), s = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; return from + (to - from) * s; };
