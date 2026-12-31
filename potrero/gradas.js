import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seeded } from '../src/gfx/core.js';

const WARM = [-0.78, 0.38, -0.46];
export const CLIMA = [
  { way: WARM, sun: '#ffcb90', force: 7.2, sky: '#adc6ee', ground: '#6f6f42', fill: 1.5, bounce: 0.95, env: 0.62, open: 0, lush: 0, dark: 0, cool: [0.27, 0.32, 0.38], warm: [0.94, 0.66, 0.42], shafts: 0.3 },
  { way: [-0.7, 0.55, 0.3], sun: '#ffe2b4', force: 6.4, sky: '#bcd6f6', ground: '#6f7a42', fill: 1.8, bounce: 0.9, env: 0.7, open: 0.55, lush: 0.45, dark: 0, cool: [0.42, 0.54, 0.66], warm: [0.9, 0.78, 0.6], shafts: 0.1 },
  { way: [-0.5, 0.8, 0.34], sun: '#fff1d6', force: 5.6, sky: '#c4defc', ground: '#74884c', fill: 2, bounce: 0.8, env: 0.75, open: 1, lush: 0.85, dark: 0, cool: [0.46, 0.6, 0.76], warm: [0.8, 0.8, 0.76], shafts: 0 },
  { way: [-0.45, 0.82, 0.36], sun: '#eef4ff', force: 5.2, sky: '#8ea8e6', ground: '#3f5a3c', fill: 1.5, bounce: 0.8, env: 0.34, open: 1, lush: 1, dark: 1, cool: [0.02, 0.03, 0.075], warm: [0.05, 0.06, 0.13], shafts: 0 },
  { way: [-0.6, 0.62, -0.5], sun: '#ffdcae', force: 6, sky: '#a99bea', ground: '#5a5a3c', fill: 1.6, bounce: 0.9, env: 0.45, open: 1, lush: 1, dark: 0.62, cool: [0.16, 0.12, 0.27], warm: [0.62, 0.3, 0.26], shafts: 0 },
];
const NORTH = (long, rows) => [0, -14.5, 0, long, rows], FLANK = (at, long, rows) => [[-at, 50, 1, long, rows], [at, 50, -1, long, rows]], SOUTH = (long, rows) => [0, 119, 2, long, rows];
const WOOD = { rows: 4, rise: 1.15, deep: 0.8, base: 1.2, sides: [[-20, -6.4, 0, 19], [20, -6.4, 0, 19], [-35, 18, 1, 30, 5]], stone: '#b07a45', front: '#c08a52', fans: 0.72 };
const CLUB = { rows: 5, rise: 1.5, deep: 1.4, base: 2.2, stone: '#a9764a', front: '#efe2c6', high: 21 };
const TOWN = { rows: 11, rise: 1.2, deep: 1.5, base: 3.6, stone: '#c9c0ae', front: '#d9d2c2', high: 38 };
const CAJA = { rows: 15, rise: 1.55, deep: 1.35, base: 3.6, sides: [NORTH(92), ...FLANK(42, 122), SOUTH(92)], stone: '#5f6f8f', front: '#d9d2c2', high: 42 };
const HUGE = { rows: 13, rise: 1.25, deep: 1.45, base: 3.6, sides: [NORTH(92), ...FLANK(42, 122), SOUTH(92)], stone: '#d8a07c', front: '#d9d2c2', roof: 34 };
const PLAN = [
  null, WOOD, WOOD,
  { ...CLUB, sides: [[16, -14.5, 0, 30]], fans: 0.6 }, { ...CLUB, sides: [[16, -14.5, 0, 30], [-16, -14.5, 0, 30], ...FLANK(41, 84)], fans: 0.6 }, { ...CLUB, sides: [[16, -14.5, 0, 30], [-16, -14.5, 0, 30], ...FLANK(41, 84)], fans: 0.66, towers: 2 },
  { ...TOWN, sides: [NORTH(84, 4), ...FLANK(42, 118)], fans: 0.45 }, { ...TOWN, sides: [NORTH(84), ...FLANK(42, 118), SOUTH(84)], fans: 0.6 }, { ...TOWN, sides: [NORTH(84), ...FLANK(42, 118), SOUTH(84)], fans: 0.78, towers: 4, flags: true },
  { ...CAJA, fans: 0.62, towers: 4 }, { ...CAJA, fans: 0.74, roof: 32 }, { ...CAJA, fans: 0.82, roof: 34, boxes: true },
  { ...HUGE, fans: 0.68 }, { ...HUGE, fans: 0.8, upper: true, roof: 47 }, { ...HUGE, fans: 0.86, upper: true, roof: 47, screens: true, flags: true },
];
const TONES = ['#d63a2c', '#d63a2c', '#d63a2c', '#f3e6cc', '#f3e6cc', '#2f49b0', '#efa63a', '#2a8a76', '#7c4a8e'], SKINS = ['#f0bd94', '#d99a6c', '#b87648', '#8a5230', '#6a3d24'], HAIRS = ['#2a1a14', '#2a1a14', '#5a3420', '#b5672e', '#d9c2a0'];

export function gradas(works, lit, shared) {
  const kind = Math.min(4, Math.floor(works / 3)), plan = PLAN[works], root = new T.Group(); if (!plan) return root;
  const random = seeded(kind * 31 + 7), { rows, rise, deep, base } = plan;
  const stone = lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  const paint = (shape, tone) => { const hue = new T.Color(tone); shape.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: shape.attributes.position.count }, () => hue.toArray()).flat(), 3)); return shape; };
  const lively = (material) => lit(material, (shader) => { shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uNow, uJoy;').replace('#include <begin_vertex>', 'vec3 transformed = position; { float beat = instanceMatrix[3].x * 1.7 + instanceMatrix[3].y * 2.3 + instanceMatrix[3].z; transformed.y += abs(sin(uNow * (2.2 + uJoy * 6.0) + beat)) * (0.07 + uJoy * 0.75); }'); });
  const trunk = new T.CylinderGeometry(0.3, 0.52, 1.05, 6, 1, true).translate(0, 0.5, 0), arms = [-1, 1].map((s) => new T.CylinderGeometry(0.13, 0.15, 0.85, 4, 1, true).rotateZ(s * 0.35).translate(s * 0.52, 0.55, 0.1)), skull = new T.SphereGeometry(0.42, 7, 5).translate(0, 1.42, 0), mop = new T.SphereGeometry(0.46, 7, 3, 0, 6.3, 0, 1.5).rotateX(-0.35).translate(0, 1.47, -0.03);
  const wear = lively(new T.MeshLambertMaterial()), body = mergeGeometries([trunk, ...arms]);
  const crowd = (group, seats) => {
    const m = new T.Matrix4(), hue = new T.Color(), quarter = new T.Quaternion();
    [[body, TONES], [skull, SKINS], [mop, HAIRS]].forEach(([shape, tones]) => { const mesh = new T.InstancedMesh(shape, wear, seats.length); seats.forEach(([x, y, z, size, luck], i) => { mesh.setMatrixAt(i, m.compose(new T.Vector3(x, y, z), quarter, new T.Vector3(size, size, size))); mesh.setColorAt(i, hue.set(tones[Math.floor(luck * 997) % tones.length])); }); mesh.computeBoundingSphere(); mesh.boundingSphere.radius += 2; group.add(mesh); });
  };
  plan.sides.forEach(([x, z, turn, long, tall = rows]) => {
    const group = new T.Group(), parts = [], seats = [], bank = (y0, z0, count) => {
      for (let r = 0; r < count; r++) {
        const y = y0 + r * rise, back = z0 - r * deep; parts.push(paint(new T.BoxGeometry(long, rise + 0.6, deep + 0.05).translate(0, y - 0.3 - rise / 2 + 0.2, back), new T.Color(plan.stone).multiplyScalar(r % 2 ? 0.86 : 1)));
        for (let s = -long / 2 + 1; s < long / 2 - 0.8; s += 1.55) { const aisle = Math.abs(((s + 300) % 23) - 11.5) < 1.1; if (aisle || random() > plan.fans) continue; seats.push([s + (random() - 0.5) * 0.5, y + 0.15, back + 0.1, 0.92 + random() * 0.24, random()]); }
      }
      return [y0 + count * rise, z0 - count * deep];
    };
    group.position.set(x, 0, z); group.rotation.y = turn == 2 ? Math.PI : (turn * Math.PI) / 2;
    parts.push(paint(new T.BoxGeometry(long, base, 0.6).translate(0, base / 2, 1), plan.front));
    let [top, end] = bank(base, 0, tall); if (plan.upper) { parts.push(paint(new T.BoxGeometry(long, 2.4, 0.8).translate(0, top + 1.6, end + 5.4), '#f0dcc0')); [top, end] = bank(top + 3, end + 5, 9); }
    parts.push(paint(new T.BoxGeometry(long, top + 2, 0.8).translate(0, top / 2 + 1, end - 0.2), new T.Color(plan.stone).multiplyScalar(0.72)));
    const mass = new T.Mesh(mergeGeometries(parts.map((one) => one.toNonIndexed())), stone); mass.receiveShadow = true; group.add(mass); crowd(group, seats);
    if (plan.flags && tall > 5) { const cloth = []; for (let s = -long / 2 + 4; s < long / 2; s += 13) cloth.push(paint(new T.CylinderGeometry(0.12, 0.12, 7, 5).translate(s, top + 5, end), '#e6dcc8'), paint(new T.BoxGeometry(4.6, 2.8, 0.12).rotateY(0.25).rotateZ(-0.08).translate(s + 2.4, top + 7, end), ['#d63a2c', '#ffcf3a', '#f6efe0'][Math.abs(Math.round(s)) % 3])); group.add(new T.Mesh(mergeGeometries(cloth.map((one) => one.toNonIndexed())), stone)); }
    if (plan.boxes) { const glow = [], frame = [paint(new T.BoxGeometry(long, 0.7, 3).translate(0, top + 1.4, end + 1.6), '#e9dcc6')]; for (let s = -long / 2 + 3; s < long / 2 - 2; s += 5) glow.push(new T.BoxGeometry(4.2, 2.6, 0.3).translate(s, top + 3.1, end + 1.4)); group.add(new T.Mesh(mergeGeometries(frame.map((one) => one.toNonIndexed())), stone), new T.Mesh(mergeGeometries(glow), new T.MeshBasicMaterial({ color: new T.Color(1.9, 1.45, 0.8), fog: false }))); }
    if (plan.roof) {
      const lid = [paint(new T.BoxGeometry(long + 6, 0.9, Math.abs(end) + 4).rotateX(0.1).translate(0, plan.roof, end / 2 + 1), kind == 3 ? '#39456a' : '#e8d3bb')]; for (let s = -long / 2; s <= long / 2; s += long / 6) lid.push(paint(new T.CylinderGeometry(0.35, 0.45, plan.roof - top + 3, 7).translate(s, (plan.roof + top) / 2, end + 0.6), '#e9dcc6'));
      group.add(new T.Mesh(mergeGeometries(lid.map((one) => one.toNonIndexed())), stone)); const lamps = []; for (let s = -long / 2 + 5; s < long / 2 - 3; s += 6) lamps.push(new T.SphereGeometry(0.85, 8, 6).scale(1.5, 0.7, 0.7).translate(s, plan.roof - 1.3, 3)); group.add(new T.Mesh(mergeGeometries(lamps), new T.MeshBasicMaterial({ color: new T.Color(3.4, 3.5, 3.8), fog: false })));
    }
    root.add(group);
  });
  if (plan.towers) [kind == 1 ? [-15, -12] : [-37, -17], kind == 1 ? [15, -12] : [37, -17], [-46, 112], [46, 112]].slice(0, plan.towers).forEach(([x, z]) => {
    const { high } = plan, pole = new T.Mesh(paint(new T.CylinderGeometry(0.4, 0.75, high, 8).translate(0, high / 2, 0), '#e6dcc8'), stone), head = new T.Mesh(paint(new T.BoxGeometry(7, 4.4, 0.7), '#4a4a58'), stone), bulbs = new T.Mesh(mergeGeometries(Array.from({ length: 6 }, (_, i) => new T.SphereGeometry(0.72, 8, 6).translate(((i % 3) - 1) * 2.1, i < 3 ? 1 : -1, 0.45))), new T.MeshBasicMaterial({ color: '#fffbe8', fog: false }));
    pole.position.set(x, 0, z); head.position.set(x, high + 1.5, z); head.lookAt(0, 0, 52); bulbs.position.copy(head.position); bulbs.quaternion.copy(head.quaternion); root.add(pole, head, bulbs);
  });
  if (works > 1) {
    const sheet = document.createElement('canvas'); sheet.width = 2048; sheet.height = 64; const x = sheet.getContext('2d'), night = kind > 2; const draw = (words) => { x.fillStyle = night ? '#14205c' : '#f7e9cf'; x.fillRect(0, 0, 2048, 64); x.font = '700 50px Chapa'; x.textAlign = 'center'; words.forEach((word, i) => { x.fillStyle = (night ? ['#ffffff', '#ffcf3a'] : ['#1f3fae', '#e8472f'])[i % 2]; x.fillText(word, 170 + i * 341, 50, 310); }); };
    const map = new T.CanvasTexture(sheet); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; let brand; root.userData.rotula = (name) => { if (name === brand) return; brand = name; draw(name ? [name, 'BOLA FÚTBOL', name, 'HOY SE GANA', name, 'DALE QUE SALE'] : ['BOLA FÚTBOL', 'HOY SE GANA', 'DALE QUE SALE', 'BOLA FÚTBOL', 'HOY SE GANA', 'DALE QUE SALE']); map.needsUpdate = true; }; const skin = night ? new T.MeshBasicMaterial({ map, color: new T.Color(1.5, 1.5, 1.5) }) : lit(new T.MeshStandardMaterial({ map, roughness: 0.9 })); if (night) lit(skin);
    (kind ? [[0, -10.5, 0, 88], [-39, 50, 1, 118], [39, 50, -1, 118], [0, 115, 2, 88]] : [[0, -6, 0, 60], [-33.5, 50, 1, 96], [33.5, 50, -1, 96]]).forEach(([a, b, turn, long]) => { const mesh = new T.Mesh(new T.PlaneGeometry(long, long / 32), skin); mesh.position.set(a, long / 64, b); mesh.rotation.y = turn == 2 ? Math.PI : (turn * Math.PI) / 2; root.add(mesh); });
  }
  if (plan.screens) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 224; const x = c.getContext('2d'); x.fillStyle = '#d63a2c'; x.fillRect(0, 0, 512, 224); x.fillStyle = '#fff6e4'; x.font = '700 100px Chapa'; x.textAlign = 'center'; x.fillText('BOLA FÚTBOL', 256, 150, 470); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
    [[0, -22, 0], [0, 126, Math.PI]].forEach(([a, b, turn]) => { const frame = new T.Mesh(paint(new T.BoxGeometry(31, 14.6, 1), '#33283c'), stone), glass = new T.Mesh(new T.PlaneGeometry(29, 12.7), new T.MeshBasicMaterial({ map, fog: false, color: new T.Color(1.3, 1.3, 1.3) })); frame.position.set(a, 38, b); frame.rotation.y = turn; glass.position.z = 0.56; frame.add(glass); root.add(frame); });
  }
  root.userData.wear = wear; return root;
}
