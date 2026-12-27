import { T, V, POSES } from './kit.js';
import { cone, blob, melt, slice, carve, mix } from './sculpt.js';

Object.assign(POSES, {
  idle: { hip: V(0, 0.96, 0), neck: V(0.01, 1.46, 0.02), head: V(0.02, 1.72, 0.05), shL: V(-0.21, 1.42, 0), elL: V(-0.46, 1.2, -0.06), haL: V(-0.2, 1.02, 0.12), shR: V(0.21, 1.42, 0), elR: V(0.44, 1.22, 0.12), haR: V(0.5, 1.5, 0.32), hiL: V(-0.11, 0.92, 0), knL: V(-0.2, 0.5, 0.04), ftL: V(-0.24, 0.08, 0), hiR: V(0.11, 0.92, 0), knR: V(0.24, 0.62, 0.24), ftR: V(0.27, 0.34, 0.16) },
  strike: { hip: V(0, 1.0, 0), neck: V(-0.14, 1.48, -0.14), head: V(-0.12, 1.76, -0.06), shL: V(-0.34, 1.45, -0.04), elL: V(-0.62, 1.52, 0.06), haL: V(-0.86, 1.74, 0.16), shR: V(0.07, 1.42, -0.2), elR: V(0.34, 1.28, -0.38), haR: V(0.6, 1.14, -0.42), hiL: V(-0.1, 0.96, -0.03), knL: V(-0.16, 0.52, 0.1), ftL: V(-0.22, 0.08, -0.12), hiR: V(0.12, 0.97, 0.06), knR: V(0.32, 0.98, 0.42), ftR: V(0.36, 0.86, 0.84) },
  joy: { hip: V(0, 0.96, 0), neck: V(0, 1.46, -0.05), head: V(0, 1.73, -0.04), shL: V(-0.21, 1.43, -0.05), elL: V(-0.48, 1.6, 0), haL: V(-0.56, 1.9, 0.05), shR: V(0.21, 1.43, -0.05), elR: V(0.48, 1.6, 0), haR: V(0.56, 1.9, 0.05), hiL: V(-0.11, 0.92, 0), knL: V(-0.22, 0.5, 0.05), ftL: V(-0.3, 0.08, 0), hiR: V(0.11, 0.92, 0), knR: V(0.22, 0.5, 0.05), ftR: V(0.3, 0.08, 0) },
});
export const TOY = { torso: 0.34, neck: 0.03, R: 0.31, sh: 0.18, up: 0.19, low: 0.19, hip: 0.1, thigh: 0.19, shin: 0.2, chest: [0.19, 0.2, 0.16], belly: [0.18, 0.17, 0.165], arm: [0.066, 0.075, 0.08], hand: 0.095, leg: [0.1, 0.085], sleeve: [0.1, 0.115], pant: [0.12, 0.135], sock: 0.09, foot: [0.085, 0.09, 0.2], sole: 0.085 };
export const TALL = { torso: 0.46, neck: 0.1, R: 0.158, sh: 0.2, up: 0.28, low: 0.26, hip: 0.1, thigh: 0.45, shin: 0.45, chest: [0.205, 0.2, 0.125], belly: [0.155, 0.22, 0.11], arm: [0.052, 0.046, 0.036], hand: 0.056, leg: [0.088, 0.062], sleeve: [0.08, 0.095], pant: [0.125, 0.15], sock: 0.062, foot: [0.05, 0.046, 0.2], sole: 0.06 };
export const TINY = { ...TOY, R: 0.36, torso: 0.26, up: 0.12, low: 0.12, thigh: 0.09, shin: 0.1, chest: [0.19, 0.17, 0.17], belly: [0.2, 0.16, 0.18], hand: 0.08, foot: [0.085, 0.09, 0.15] };

const dir = (a, b) => b.clone().sub(a).normalize(), to = (a, d, l) => a.clone().addScaledVector(d, l), along = (a, b, t) => a.clone().lerp(b, t);
export function fit(pose, L, lift) {
  const p = POSES[pose], q = { hip: V(0, 0, 0) };
  q.neck = to(q.hip, dir(p.hip, p.neck), L.torso); q.head = to(q.neck, dir(p.neck, p.head), L.neck + L.R * 0.78);
  for (const s of ['L', 'R']) {
    q['sh' + s] = to(q.neck, dir(p.neck, p['sh' + s]), L.sh); q['el' + s] = to(q['sh' + s], dir(p['sh' + s], p['el' + s]), L.up); q['ha' + s] = to(q['el' + s], dir(p['el' + s], p['ha' + s]), L.low);
    q['hi' + s] = to(q.hip, V(p['hi' + s].x < p.hip.x ? -1 : 1, -0.25, 0).normalize(), L.hip); q['kn' + s] = to(q['hi' + s], dir(p['hi' + s], p['kn' + s]), L.thigh); q['ft' + s] = to(q['kn' + s], dir(p['kn' + s], p['ft' + s]), L.shin);
  }
  const low = lift ?? L.sole - Math.min(q.ftL.y, q.ftR.y);
  Object.values(q).forEach((v) => { v.y += low; });
  return q;
}
export const ink = (width, color = '#0c0a14') => new T.ShaderMaterial({ side: T.BackSide, uniforms: { c: { value: new T.Color(color) }, w: { value: width } }, vertexShader: 'uniform float w; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); p.xyz += n * w * (0.35 - p.z * 0.09); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0); #include <colorspace_fragment>\n }'.replace('; #include', ';\n#include') });
const sheet = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; return map; };

const lock = (a, b, c, r) => { const curve = new T.QuadraticBezierCurve3(V(...a), V(...b), V(...c)), parts = []; for (let i = 0; i < 6; i++) parts.push(cone(curve.getPoint(i / 6), curve.getPoint((i + 1) / 6), mix(r, 0.015, Math.pow(i / 6, 1.35)), mix(r, 0.015, Math.pow((i + 1) / 6, 1.35)))); return melt(0.03, ...parts); };
export const HAIR = {
  quiff: [[[-0.5, 0.75, 0.35], [0.1, 1.35, 0.85], 0.42, 0.2], [[0, 0.8, 0.5], [0.75, 1.25, 0.95], 0.45, 0.12], [[0.4, 0.7, 0.4], [0.98, 0.75, 0.65], 0.4, 0.12], [[-0.6, 0.6, 0.5], [-0.98, 0.35, 0.6], 0.35, 0.1], [[0, 0.8, -0.2], [0, 1.0, -0.9], 0.55, 0.3], [[0, 0.1, -0.6], [0, -0.45, -0.95], 0.6, 0.18]],
  spikes: [[[-0.3, 0.8, 0.2], [-0.7, 1.7, 0.35], 0.42, 0.03], [[0.15, 0.85, 0.2], [0.15, 1.95, 0.3], 0.44, 0.03], [[0.5, 0.75, 0.1], [1.05, 1.6, 0.2], 0.4, 0.03], [[-0.7, 0.45, 0], [-1.45, 1.1, 0], 0.38, 0.03], [[0.75, 0.4, 0], [1.5, 0.9, 0], 0.36, 0.03], [[0, 0.6, -0.5], [-0.3, 1.4, -1.1], 0.5, 0.03], [[0, 0.1, -0.7], [0.1, -0.5, -1.2], 0.5, 0.03], [[-0.25, 0.75, 0.6], [-0.5, 0.2, 1.02], 0.26, 0.03], [[0.2, 0.75, 0.6], [0.32, 0.22, 1.02], 0.26, 0.03]],
  curls: [[0, 1.0, 0], [0.55, 0.85, 0.25], [-0.55, 0.85, 0.25], [0.15, 0.95, 0.6], [-0.3, 0.9, 0.62], [0.5, 0.72, 0.66], [-0.62, 0.62, 0.6], [0.85, 0.5, 0.1], [-0.85, 0.5, 0.1], [0.4, 0.9, -0.5], [-0.4, 0.9, -0.5], [0.8, 0.3, -0.5], [-0.8, 0.3, -0.5], [0, 0.5, -0.95], [0.45, 0, -0.9], [-0.45, 0, -0.9]].map((c) => [c, c.map((v) => v * 1.05), 0.4, 0.4]),
  pony: [[[-0.3, 0.7, 0.55], [-0.9, 0.15, 0.7], 0.42, 0.12], [[0.2, 0.8, 0.55], [0.92, 0.2, 0.62], 0.42, 0.12], [[0, 0.7, -0.5], [0, 1.15, -1.0], 0.4, 0.22], [[0, 1.15, -1.1], [0.15, 0.9, -1.75], 0.24, 0.42], [[0.15, 0.9, -1.75], [0.2, -0.1, -2.0], 0.42, 0.06]],
  crop: [[[-0.4, 0.75, 0.4], [0.5, 0.85, 0.45], 0.4, 0.36], [[0, 0.6, -0.4], [0, 0, -0.8], 0.6, 0.4]],
  anime: [
    [[0.25, 0.85, 0.35], [-0.35, 0.75, 1.1], [-0.42, 0.0, 0.98], 0.3], [[0.3, 0.85, 0.4], [0.05, 0.7, 1.2], [0.06, 0.12, 1.05], 0.26], [[0.35, 0.85, 0.35], [0.65, 0.65, 1.05], [0.5, 0.02, 0.98], 0.28], [[0.1, 0.8, 0.3], [-0.85, 0.7, 0.85], [-0.84, -0.1, 0.72], 0.3], [[0.45, 0.75, 0.2], [1.05, 0.55, 0.65], [0.9, -0.2, 0.62], 0.28],
    [[-0.6, 0.35, 0.1], [-1.05, 0.0, 0.35], [-0.92, -0.75, 0.38], 0.26], [[0.62, 0.3, 0.1], [1.08, -0.05, 0.3], [0.94, -0.75, 0.32], 0.26],
    [[0.2, 0.85, 0.1], [0.0, 1.55, 0.15], [-0.75, 1.5, -0.1], 0.36], [[0.35, 0.85, 0], [0.45, 1.65, 0], [-0.1, 1.95, -0.35], 0.34], [[0.45, 0.75, -0.1], [1.0, 1.3, -0.1], [1.1, 1.62, -0.55], 0.36], [[-0.5, 0.65, -0.1], [-1.15, 1.1, -0.1], [-1.55, 0.85, -0.5], 0.36], [[0.65, 0.5, -0.2], [1.25, 0.75, -0.3], [1.6, 0.4, -0.75], 0.34], [[-0.65, 0.2, -0.3], [-1.2, 0.25, -0.5], [-1.45, -0.25, -0.8], 0.34], [[0.65, 0.1, -0.3], [1.15, 0.05, -0.5], [1.35, -0.5, -0.75], 0.34],
    [[0, 0.6, -0.5], [0.1, 1.0, -1.2], [-0.2, 0.7, -1.7], 0.5], [[0, 0, -0.6], [0, -0.2, -1.15], [-0.15, -0.8, -1.2], 0.48]].map(([a, b, c, r]) => lock(a, b, c, r)),
};
const FACE = {
  toy(c, { skin, brow = '#2a1712', mood = 'smile', iris = '#1a1120', shade = '#00000022' }) {
    const eye = (x, flip) => { c.save(); c.translate(x, 250); c.scale(flip, 1); c.fillStyle = '#fff'; c.strokeStyle = '#1a1120'; c.lineWidth = 9; c.beginPath(); c.ellipse(0, 0, 40, 50, 0, 0, 7); c.fill(); c.save(); c.clip(); c.fillStyle = '#c9d3ea'; c.fillRect(-60, -60, 120, 34); c.fillStyle = iris; c.beginPath(); c.ellipse(-9, 6, 21, 28, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-2, -6, 8, 0, 7); c.fill(); c.restore(); c.beginPath(); c.ellipse(0, 0, 40, 50, 0, Math.PI * 1.02, Math.PI * 1.98); c.lineWidth = 13; c.stroke(); c.fillStyle = brow; c.beginPath(); if (mood == 'grr') { c.moveTo(-48, -36); c.lineTo(40, -78); c.lineTo(52, -56); c.lineTo(-44, -10); } else { c.moveTo(-42, -70); c.quadraticCurveTo(4, -98, 50, -64); c.lineTo(46, -44); c.quadraticCurveTo(2, -72, -40, -48); } c.fill(); c.restore(); };
    eye(206, -1); eye(306, 1);
    c.fillStyle = '#ff6a5a33'; [150, 362].forEach((x) => { c.beginPath(); c.ellipse(x, 316, 34, 22, 0, 0, 7); c.fill(); });
    c.strokeStyle = '#4a1a1c'; c.lineWidth = 9; c.lineCap = 'round';
    if (mood == 'smile' || mood == 'grr') { c.beginPath(); c.moveTo(200, 346); c.quadraticCurveTo(258, mood == 'grr' ? 352 : 366, 316, 338); c.quadraticCurveTo(306, 402, 254, 402); c.quadraticCurveTo(210, 398, 200, 346); c.fillStyle = '#fff'; c.fill(); c.stroke(); c.lineWidth = 5; [230, 258, 288].forEach((x) => { c.beginPath(); c.moveTo(x, 352); c.lineTo(x, 398); c.stroke(); }); }
    else { c.beginPath(); c.moveTo(216, 366); c.quadraticCurveTo(262, 392, 306, 354); c.stroke(); }
  },
  tiny(c) { c.fillStyle = '#2a2438'; [196, 316].forEach((x) => { c.beginPath(); c.ellipse(x, 278, 17, 28, 0, 0, 7); c.fill(); }); c.fillStyle = '#fff'; [202, 322].forEach((x) => { c.beginPath(); c.arc(x, 268, 6, 0, 7); c.fill(); }); c.fillStyle = '#ff8a7a88'; [158, 354].forEach((x) => { c.beginPath(); c.ellipse(x, 322, 24, 14, 0, 0, 7); c.fill(); }); c.strokeStyle = '#2a2438'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.arc(256, 316, 18, 0.3, 2.84); c.stroke(); },
  anime(c, { iris = '#2aa7ff', shout, brow = '#141020' }) {
    const eye = (x, f) => { c.save(); c.translate(x, 268); c.scale(f, 1); c.beginPath(); c.moveTo(-42, 10); c.quadraticCurveTo(-24, -26, 48, -30); c.quadraticCurveTo(46, 12, 20, 24); c.quadraticCurveTo(-18, 30, -42, 10); c.fillStyle = '#fff'; c.fill(); c.save(); c.clip(); const g = c.createLinearGradient(0, -30, 0, 26); g.addColorStop(0, '#0a1430'); g.addColorStop(0.5, iris); g.addColorStop(1, '#c8f4ff'); c.fillStyle = g; c.beginPath(); c.ellipse(4, -3, 21, 27, 0, 0, 7); c.fill(); c.fillStyle = '#0a0a18'; c.beginPath(); c.ellipse(4, -5, 8, 12, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-4, -15, 7, 0, 7); c.arc(12, 9, 4, 0, 7); c.fill(); c.fillStyle = '#28305855'; c.fillRect(-50, -36, 110, 14); c.restore(); c.fillStyle = brow; c.beginPath(); c.moveTo(-50, 14); c.quadraticCurveTo(-28, -32, 58, -40); c.lineTo(66, -24); c.quadraticCurveTo(-8, -24, -50, 14); c.fill(); c.beginPath(); c.moveTo(20, 28); c.lineTo(44, 14); c.lineWidth = 4; c.strokeStyle = brow; c.stroke(); c.beginPath(); c.moveTo(-52, -26); c.lineTo(62, -76); c.lineTo(66, -62); c.lineTo(-44, -8); c.fill(); c.restore(); };
    eye(178, -1); eye(334, 1);
    c.fillStyle = '#b8603e'; c.beginPath(); c.moveTo(254, 300); c.lineTo(272, 336); c.lineTo(248, 338); c.fill();
    c.strokeStyle = '#3a1016'; c.lineWidth = 6; c.lineCap = c.lineJoin = 'round';
    if (shout) { c.beginPath(); c.moveTo(206, 360); c.quadraticCurveTo(258, 348, 312, 358); c.quadraticCurveTo(304, 424, 258, 428); c.quadraticCurveTo(214, 424, 206, 360); c.fillStyle = '#7a1422'; c.fill(); c.save(); c.clip(); c.fillStyle = '#fff'; c.fillRect(200, 346, 120, 24); c.fillStyle = '#e8606a'; c.beginPath(); c.ellipse(258, 426, 34, 20, 0, 0, 7); c.fill(); c.restore(); c.stroke(); } else { c.beginPath(); c.moveTo(226, 384); c.quadraticCurveTo(262, 392, 300, 374); c.stroke(); }
  },
};
export function person({ pose = 'idle', L = TOY, lift, skin = '#c98a5e', hair = 'quiff', dye = '#2b1a12', kit, keeper, number = '9', make, line, step = 0.018, face = 'toy', look = {}, turnHead = 0, tilt = 0, back, ball }) {
  const p = fit(pose, L, lift), g = new T.Group(), front = POSES[pose].head.z < POSES[pose].neck.z && pose == 'kick' ? -1 : 1;
  const add = (shape, material, into = g, w = line) => { const mesh = new T.Mesh(shape, material); mesh.castShadow = mesh.receiveShadow = true; into.add(mesh); if (w) { const edge = new T.Mesh(shape, w); into.add(edge); } return mesh; };
  const up = dir(p.hip, p.neck), right = dir(p.shL, p.shR), ahead = right.clone().cross(up).normalize(); right.copy(up).cross(ahead).normalize();
  const turn = new T.Matrix4().makeBasis(right, up, ahead), v = (list) => V(...list);
  const chest = to(p.neck, up, -L.chest[1] * 0.75), belly = to(p.hip, up, L.belly[1] * 0.55), tubes = ['L', 'R'].map((s) => { const a = p['sh' + s], b = p['el' + s], end = along(a, b, 0.82); return slice(cone(a, along(a, b, 1.05), ...L.sleeve), end, dir(a, b)); });
  const shirt = carve(slice(melt(0.07, blob(chest, v(L.chest), turn), blob(belly, v(L.belly), turn), ...tubes), to(p.hip, up, -L.belly[1] * 0.42), up.clone().negate()), step);
  const uv = [], at = shirt.attributes.position, wide = L.chest[0] * 1.02, foot = to(p.hip, up, -0.1), high = L.torso + 0.16;
  for (let i = 0; i < at.count; i++) { const d = V(at.getX(i), at.getY(i), at.getZ(i)).sub(foot); uv.push(0.5 + (d.dot(right) / wide / 2) * 0.94, d.dot(up) / high); }
  shirt.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  add(shirt, make({ map: sheet(512, 512, (c) => { c.fillStyle = kit.shirt; c.fillRect(0, 0, 512, 512); if (kit.bars) { c.fillStyle = kit.bars; for (let i = 0; i < 3; i++) c.fillRect(82 + i * 137, 0, 74, 512); } if (kit.sash) { c.fillStyle = kit.sash; c.beginPath(); c.moveTo(30, 0); c.lineTo(190, 0); c.lineTo(482, 512); c.lineTo(322, 512); c.fill(); } if (kit.hoop) { c.fillStyle = kit.hoop; c.fillRect(0, 190, 512, 120); } c.font = `${back ? 230 : 170}px ${kit.font || 'Titan'}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 26; c.lineJoin = 'round'; c.strokeStyle = kit.edge || '#fff'; c.fillStyle = kit.ink || '#1a1120'; c.strokeText(number, 256, 262); c.fillText(number, 256, 262); }) }));
  add(carve(melt(0.02, cone(to(p.neck, right, -L.chest[0] * 0.22), to(p.neck, right, L.chest[0] * 0.22), L.chest[2] * 0.42)), step), make({ color: kit.trim || '#ffffff' }));
  const legs = ['L', 'R'].map((s) => { const a = p['hi' + s], b = p['kn' + s]; return slice(cone(a, along(a, b, 1.1), ...L.pant), along(a, b, L.R > 0.3 ? 0.66 : 0.58), dir(a, b)); });
  add(carve(melt(0.05, blob(p.hip, V(L.belly[0] * 0.98, L.belly[1] * 0.62, L.belly[2] * 1.02), turn), ...legs), step), make({ color: kit.shorts }));
  const flesh = make({ color: skin }), glove = keeper ? make({ color: '#ffffff' }) : flesh;
  add(carve(cone(p.neck, p.head, L.R * 0.3 + 0.005), step), flesh);
  for (const s of ['L', 'R']) {
    const e = p['el' + s], h = p['ha' + s], d = dir(e, h), k = L.hand, grip = to(h, d, k * 0.5), across = ahead.clone().cross(d).normalize();
    add(carve(melt(0.03, cone(along(p['sh' + s], e, 0.4), e, L.arm[0], L.arm[1] * 0.95), cone(e, h, L.arm[1], L.arm[2])), step), flesh);
    const mitt = [blob(grip, V(k, k, k * 0.92)), cone(to(grip, across, k * 0.55), to(to(grip, across, k * 0.9), d, k * 0.75), k * 0.36, k * 0.3)];
    if (L.R < 0.3 || keeper || pose == 'joy') [-0.62, -0.2, 0.22, 0.62].forEach((o) => mitt.push(cone(to(grip, ahead, k * o), to(to(grip, ahead, k * o * 1.35), d, k * (1.65 - Math.abs(o) * 0.4)), k * 0.27, k * 0.22)));
    add(carve(melt(k * 0.3, ...mitt), step * 0.7), glove);
    const a = p['hi' + s], n = p['kn' + s], f = p['ft' + s], shin = dir(n, f), fwd = V(0, 0, front), toe = fwd.addScaledVector(shin, -fwd.dot(shin) * (pose == 'strike' && s == 'R' ? 0.3 : 0.85)).normalize();
    if (pose != 'kick' && pose != 'strike') toe.x += s == 'L' ? -0.32 : 0.32;
    add(carve(melt(0.04, cone(a, n, L.leg[0], L.leg[1]), cone(n, along(n, f, 0.4), L.leg[1], L.leg[1] * 0.95)), step), flesh);
    add(carve(melt(0.015, cone(along(n, f, 0.42), f, L.sock * 1.02, L.sock * 0.86), cone(along(n, f, 0.36), along(n, f, 0.46), L.sock * 1.2)), step), make({ color: kit.sock }));
    const F = L.foot; add(carve(melt(0.05, blob(f, V(F[0], F[0], F[0])), cone(to(f, toe, -F[2] * 0.15), to(to(f, toe, F[2] * 0.75), shin, F[1] * 0.12), F[1] * 0.95, F[1])), step), make({ color: kit.boot }));
  }
  const head = new T.Group(); head.position.copy(p.head); head.scale.setScalar(L.R); head.rotation.set(tilt, (front < 0 ? Math.PI : 0) + turnHead, 0, 'YXZ'); if (pose == 'dive') head.rotation.z = -0.5; g.add(head);
  const cartoon = face != 'anime', skull = cartoon ? melt(0.35, blob(V(0, 0.08, -0.02), V(0.98, 0.92, 0.94)), blob(V(0, -0.36, 0.1), V(0.8, 0.6, 0.76))) : melt(0.3, blob(V(0, 0.16, -0.08), V(0.86, 0.92, 0.92)), cone(V(0, -0.2, 0.2), V(0, -0.8, 0.4), 0.62, 0.17));
  const bits = [skull, ...[-1, 1].map((s) => blob(V(s * (cartoon ? 0.98 : 0.86), -0.08, -0.06), V(0.13, 0.24, 0.18)))]; if (face == 'toy') bits.push(blob(V(0, -0.2, 0.95), V(0.17, 0.14, 0.17)));
  const skullShape = carve(melt(0.08, ...bits), 0.045), sp = skullShape.attributes.position, su = []; for (let i = 0; i < sp.count; i++) { const z = sp.getZ(i); su.push(z > 0.05 ? 0.5 + sp.getX(i) / 2.4 : 0.02, z > 0.05 ? 0.5 + sp.getY(i) / 2.4 : 0.02); } skullShape.setAttribute('uv', new T.Float32BufferAttribute(su, 2));
  add(skullShape, make({ map: sheet(512, 512, (c) => { c.fillStyle = skin; c.fillRect(0, 0, 512, 512); FACE[face](c, { skin, ...look }); }) }), head);
  if (hair) { const cap = slice(blob(V(0, 0.2, -0.14), V(cartoon ? 1.09 : 0.98, cartoon ? 0.98 : 1.0, 1.02)), V(0, cartoon ? 0.42 : 0.48, 0.45), V(0, -0.62, 0.62).normalize(), 0.1); add(carve(melt(cartoon ? 0.14 : 0.05, slice(cap, V(0, -0.45, 0), V(0, -1, 0), 0.1), ...HAIR[hair].map((one) => typeof one == 'function' ? one : (([a, b, r1, r2]) => cone(V(...a), V(...b), r1, r2))(one))), cartoon ? 0.05 : 0.036), make({ color: dye, hair: true }), head); }
  if (look.band) { const ring = new T.Mesh(new T.TorusGeometry(1.0, 0.11, 12, 60), make({ color: look.band })); ring.scale.set(1, 0.97, 1.4); ring.position.set(0, 0.45, -0.05); ring.rotation.x = 1.45; head.add(ring); }
  g.joints = p;
  return g;
}
const panel = (light, dark) => sheet(1024, 512, (c, w, h) => {
  const five = [], base = new T.IcosahedronGeometry(1, 0).attributes.position, seen = {}, turn = new T.Euler(0.35, 0.5, 0.2), a = new T.Color(light), b = new T.Color(dark), out = c.createImageData(w, h);
  for (let i = 0; i < base.count; i++) { const q = V().fromBufferAttribute(base, i).normalize(), k = q.toArray().map((n) => n.toFixed(2)).join(); if (!seen[k]) { seen[k] = 1; five.push(q.applyEuler(turn)); } }
  const six = []; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (five[i].dot(five[j]) > 0.4 && five[j].dot(five[k]) > 0.4 && five[i].dot(five[k]) > 0.4) six.push(five[i].clone().add(five[j]).add(five[k]).normalize());
  const q = V(), pa = [a.r, a.g, a.b].map((n) => Math.pow(n, 1 / 2.2) * 255), pb = [b.r, b.g, b.b].map((n) => Math.pow(n, 1 / 2.2) * 255), step = (l, r, n) => { const t = Math.min(1, Math.max(0, (n - l) / (r - l))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = ((x + 0.5) / w) * 6.28318, t = ((y + 0.5) / h) * 3.14159; q.set(-Math.cos(u) * Math.sin(t), Math.cos(t), Math.sin(u) * Math.sin(t)); let p = -1, m = -1, n = -1; for (const f of five) p = Math.max(p, f.dot(q) - 0.0295); for (const f of six) { const d = f.dot(q); if (d > m) { n = m; m = d; } else if (d > n) n = d; } const ink = Math.max(step(-0.004, 0.004, p - m), 1 - step(0.008, 0.016, m - n)), o = (y * w + x) * 4; for (let k = 0; k < 3; k++) out.data[o + k] = pa[k] + (pb[k] - pa[k]) * ink; out.data[o + 3] = 255; }
  c.putImageData(out, 0, 0);
});
export const football = (r, make, line, tones = ['#ffffff', '#1a1626']) => { const g = new T.Group(), shape = new T.SphereGeometry(r, 56, 40), mesh = new T.Mesh(shape, make({ map: panel(...tones) })); mesh.castShadow = true; g.add(mesh); if (line) g.add(new T.Mesh(shape, line)); return g; };
