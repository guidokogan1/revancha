import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { T, V, WIDE, TALL, seeded, POSES, CAST, BALL, GOAL, MARK, limb, box, place, arc, paint, net, frame, stage } from './kit.js';

const std = (color, more = {}) => new T.MeshStandardMaterial({ color, roughness: 0.7, ...more });
const LIMBS = [['shL', 'elL', 0.075, 0.06, 'arm'], ['elL', 'haL', 0.058, 0.04, 'hand'], ['shR', 'elR', 0.075, 0.06, 'arm'], ['elR', 'haR', 0.058, 0.04, 'hand'], ['hiL', 'knL', 0.115, 0.08, 'thigh'], ['knL', 'ftL', 0.08, 0.05, 'shin'], ['hiR', 'knR', 0.115, 0.08, 'thigh'], ['knR', 'ftR', 0.08, 0.05, 'shin']];
const toe = (p, foot) => { const knee = p[foot == 'ftL' ? 'knL' : 'knR'], shin = p[foot].clone().sub(knee).normalize(), ahead = V(0, 0, p.head.z < p.neck.z ? -1 : 1); return p[foot].clone().add(ahead.addScaledVector(shin, -ahead.dot(shin) * 0.8).normalize().multiplyScalar(0.2)); };
const dots = (scene, material, size, count = 15) => arc().getPoints(count).slice(1, -1).forEach((at, i) => { const one = new T.Mesh(new T.SphereGeometry(size * (1 - i / count * 0.35), 16, 12), material); one.position.copy(at); scene.add(one); });
const lines = (add) => { add(-7, GOAL.z, 7, GOAL.z); add(-4.4, GOAL.z, -4.4, -1.2); add(4.4, GOAL.z, 4.4, -1.2); add(-4.4, -1.2, 4.4, -1.2); };

function metegol() {
  const { scene, camera, renderer, draw } = stage({ sky: '#1b1310', sun: '#ffe2b8', power: 4.5, from: [-4, 9, 3], fill: 0.55, eye: [1.5, 4.7, 8.4], at: [0.1, 0.35, -1.6], fov: 36, soft: 4 });
  const random = seeded(4), wood = (a, b, repeat) => paint(1024, 256, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.strokeStyle = b; c.globalAlpha = 0.05 + random() * 0.14; c.lineWidth = 0.6 + random() * 2.4; const y = random() * h, k = random() * 9; c.beginPath(); for (let x = 0; x <= w; x += 32) c.lineTo(x, y + Math.sin(x * 0.006 + i) * k); c.stroke(); } }, repeat);
  const wall = std('#ffffff', { map: wood('#a4602c', '#3c1c0a', [1, 1]), roughness: 0.35 }), steel = std('#e6e9ee', { metalness: 1, roughness: 0.16 });
  const felt = paint(2048, 2048, (c, w) => {
    c.fillStyle = '#1f7a4c'; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 9000; i++) { c.fillStyle = random() < 0.5 ? '#ffffff' : '#000000'; c.globalAlpha = random() * 0.05; c.fillRect(random() * w, random() * w, 1 + random() * 26, 1); }
    c.globalAlpha = 0.95; c.strokeStyle = '#f3efe0'; c.lineWidth = 12;
    c.strokeRect(520, -20, 1008, 400); c.strokeRect(760, -20, 528, 190);
    c.beginPath(); c.arc(1024, 1240, 240, 0, 7); c.stroke(); c.beginPath(); c.moveTo(0, 1240); c.lineTo(w, 1240); c.stroke();
    c.beginPath(); c.arc(1024, 380, 160, 0, Math.PI); c.stroke();
  });
  const ground = box(9, 0.2, 14, std('#fff', { map: felt, roughness: 0.42 }), 0, -0.1, 0);
  scene.add(ground, box(0.5, 2, 14, wall, -4.75, 0.7, 0), box(0.5, 2, 14, wall, 4.75, 0.7, 0), box(3.1, 2, 0.5, wall, -3.2, 0.7, -5.6), box(3.1, 2, 0.5, wall, 3.2, 0.7, -5.6), box(3.4, 0.6, 0.5, wall, 0, 1.42, -5.6));
  scene.add(box(3.3, 1.4, 0.1, std('#120b08'), 0, 0.4, -6.4));
  const paintOf = (colors) => colors.map((one) => std(one, { roughness: 0.22, metalness: 0.1 }));
  const man = (x, z, lean, colors, back) => {
    const [shirt, trim, shorts, skin, hair] = paintOf(colors), g = new T.Group(), lathe = (points, m, sx = 1, sz = 0.66) => { const one = new T.Mesh(new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)).reverse(), 40), m); one.scale.set(sx, 1, sz); one.castShadow = one.receiveShadow = true; g.add(one); return one; };
    lathe([[0, 0.3], [0.17, 0.3], [0.2, 0.2], [0.24, 0], [0.225, -0.18], [0, -0.18]], shirt);
    const band = lathe([[0.224, 0.14], [0.242, 0.03], [0.244, -0.05]], trim, 1.012, 0.68); band.material.side = 2;
    lathe([[0, -0.18], [0.225, -0.18], [0.235, -0.36], [0, -0.36]], shorts);
    lathe([[0, -0.36], [0.17, -0.36], [0.125, -0.72], [0.1, -0.86], [0, -0.86]], skin, 1, 0.8);
    lathe([[0, 0.3], [0.075, 0.3], [0.07, 0.38], [0, 0.38]], skin, 1, 1);
    const head = new T.Mesh(new T.SphereGeometry(0.155, 32, 24), skin); head.position.y = 0.5; head.castShadow = true;
    const cap = new T.Mesh(new T.SphereGeometry(0.162, 32, 16, 0, 6.3, 0, 1.45), hair); cap.position.y = 0.51; cap.rotation.x = back ? 0.35 : -0.35;
    const boot = box(0.24, 0.17, 0.34, std('#16110f', { roughness: 0.25 }), 0, -0.9, back ? -0.06 : 0.06);
    g.add(head, cap, boot);
    g.position.set(x, 1.02, z); g.rotation.x = lean; scene.add(g);
  };
  const rods = [[3.0, [-2.4, -0.2, 2.0], 0.5, 0, 1], [0.2, [-3, -1.2, 0.9, 2.9], -0.08, 1, 0], [-2.2, [-1.7, 1.5], 0.06, 1, 0], [-4.55, [0.75], 0.05, 2, 0]];
  const kits = [['#d8262c', '#fff6ea', '#fff6ea', '#d99a6c', '#241510'], ['#2358c9', '#ffd23c', '#132f73', '#e4ad82', '#3a1f12'], ['#f2b61d', '#1a1a1a', '#1a1a1a', '#d99a6c', '#241510']];
  rods.forEach(([z, spots, lean, kit, back]) => { scene.add(limb(V(-7, 1.02, z), V(7, 1.02, z), 0.075, 0.075, steel, 24)); spots.forEach((x) => { man(x, z, lean, kits[kit], back); [-0.32, 0.32].forEach((d) => scene.add(limb(V(x + d - 0.05, 1.02, z), V(x + d + 0.05, 1.02, z), 0.13, 0.13, std('#151515', { roughness: 0.5 })))); }); });
  const ball = new T.Mesh(new T.SphereGeometry(0.19, 40, 30), std('#f6ead0', { roughness: 0.45 })); ball.position.set(-0.1, 0.19, 2.35); ball.castShadow = true; scene.add(ball);
  for (let i = 1; i < 11; i++) { const t = i / 11, one = new T.Mesh(new T.CircleGeometry(0.06, 24), new T.MeshBasicMaterial({ color: '#ffd23c' })); one.rotation.x = -1.5708; one.position.set(-0.1 - 1.25 * t + Math.sin(t * 3.14) * 0.7, 0.012, 2.35 - 7.6 * t); scene.add(one); }
  const fall = new T.PointLight('#ffb46a', 14, 14); fall.position.set(3.5, 3.5, 5); scene.add(fall);
  draw();
}

function chapitas() {
  const random = seeded(9), { scene, draw } = stage({ sky: '#8b8579', sun: '#ffedcf', power: 4.6, from: [-7, 7.5, -3], fill: 0.5, eye: [0.6, 5.6, 7.4], at: [0.05, 0, -0.9], fov: 35, soft: 3 });
  const noise = (c, w, n, big, alpha) => { for (let i = 0; i < n; i++) { c.fillStyle = random() < 0.5 ? '#fff' : '#000'; c.globalAlpha = random() * alpha; const r = random() * big; c.beginPath(); c.arc(random() * w, random() * w, r, 0, 7); c.fill(); } c.globalAlpha = 1; };
  const chalk = (c, draw) => { c.strokeStyle = '#f7f3e8'; for (let k = 0; k < 26; k++) { c.save(); c.translate((random() - 0.5) * 13, (random() - 0.5) * 13); c.globalAlpha = 0.26; c.setLineDash([2 + random() * 26, 2 + random() * 9]); c.lineWidth = 2.4; draw(); c.restore(); } };
  const patio = paint(4096, 4096, (c, w) => {
    c.fillStyle = '#a29a8c'; c.fillRect(0, 0, w, w); noise(c, w, 500, 260, 0.035); noise(c, w, 90000, 3, 0.22);
    c.strokeStyle = '#4d463c'; c.lineWidth = 16; c.globalAlpha = 0.75; [820, 3300].forEach((x) => { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, w); c.stroke(); }); c.beginPath(); c.moveTo(0, 3060); c.lineTo(w, 3060); c.stroke();
    c.lineWidth = 4; c.beginPath(); let x = 820, y = 1900; c.moveTo(x, y); for (let i = 0; i < 40; i++) { x -= 24; y += (random() - 0.45) * 50; c.lineTo(x, y); } c.stroke(); c.globalAlpha = 1;
    const path = (f) => chalk(c, () => { c.beginPath(); f(); c.stroke(); });
    path(() => c.rect(1080, 880, 1936, 2900)); path(() => c.rect(1500, 880, 1100, 560)); path(() => c.arc(2048, 2330, 300, 0, 6.3)); path(() => { c.moveTo(1080, 2330); c.lineTo(3016, 2330); });
  });
  const ground = new T.Mesh(new T.PlaneGeometry(16, 16), std('#fff', { map: patio, roughness: 0.95 })); ground.rotation.x = -1.5708; ground.receiveShadow = true; scene.add(ground);
  const ring = [[0, 0.17], [0.4, 0.17], [0.43, 0.155], [0.455, 0.1], [0.5, 0.02], [0.515, 0]], cap = (x, z, r, a, b, text, spin) => {
    const shape = new T.LatheGeometry(ring.map(([q, y]) => new T.Vector2(q, y)).reverse(), 168), p = shape.attributes.position;
    for (let i = 0; i < p.count; i++) { const q = Math.hypot(p.getX(i), p.getZ(i)); if (q > 0.42) { const k = 1 + Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 21) * 0.05 * ((q - 0.42) / 0.1); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }
    shape.computeVertexNormals();
    const g = new T.Group(), side = new T.Mesh(shape, std(a, { metalness: 0.75, roughness: 0.27 })), top = new T.Mesh(new T.CircleGeometry(0.4, 64), std('#fff', { metalness: 0.35, roughness: 0.3, map: paint(512, 512, (c) => {
      c.fillStyle = a; c.fillRect(0, 0, 512, 512); c.fillStyle = b; c.beginPath(); c.arc(256, 256, 214, 0, 7); c.fill(); c.fillStyle = a; for (let i = 0; i < 5; i += 2) c.fillRect(90 + i * 74, 70, 60, 372); c.strokeStyle = a; c.lineWidth = 26; c.beginPath(); c.arc(256, 256, 214, 0, 7); c.stroke();
      c.fillStyle = b; c.beginPath(); c.arc(256, 256, 112, 0, 7); c.fill(); c.fillStyle = a; c.font = '400 170px Alfa'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 256, 268);
      c.globalAlpha = 0.35; c.strokeStyle = '#fff'; c.lineWidth = 2; for (let i = 0; i < 16; i++) { c.beginPath(); const u = random() * 512, v = random() * 512; c.moveTo(u, v); c.lineTo(u + random() * 80 - 40, v + random() * 80 - 40); c.stroke(); }
    }) }));
    top.rotation.x = -1.5708; top.position.y = 0.1715; side.castShadow = side.receiveShadow = true; top.receiveShadow = true; g.add(side, top); g.position.set(x, 0.002, z); g.rotation.y = spin; g.scale.setScalar(r); scene.add(g); return g;
  };
  const red = ['#c4161c', '#fbf3e2'], blue = ['#1b48a8', '#f8cf3a'], green = ['#17693e', '#f2ead8'];
  cap(-0.9, 2.7, 1.12, ...red, '9', 0.2); cap(-2.9, 0.9, 1, ...red, '7', -0.4); cap(2.7, 1.9, 1, ...red, '10', 0.3); cap(0.9, 4.4, 1, ...red, '5', 0.1);
  cap(-1.2, -0.7, 1, ...blue, '2', 0.5); cap(1.5, 0.2, 1, ...blue, '6', -0.2); cap(2.9, -1.6, 1, ...blue, '4', 0.9); cap(0.25, -3.6, 1.08, ...green, '1', 0.05);
  const card = std('#b98a55', { roughness: 0.9 }), inside = std('#8c6236', { roughness: 0.95 });
  scene.add(box(0.07, 1.05, 1.2, card, -1.75, 0.525, -5.05), box(0.07, 1.05, 1.2, card, 1.75, 0.525, -5.05), box(3.5, 1.05, 0.07, inside, 0, 0.525, -5.62), box(3.57, 0.07, 1.2, card, 0, 1.05, -5.05));
  const flap = box(3.5, 0.05, 0.7, card, 0, 1.24, -4.22); flap.rotation.x = -0.6; scene.add(flap);
  const ball = new T.Mesh(new T.IcosahedronGeometry(0.2, 5), std('#dfe3e6', { metalness: 0.95, roughness: 0.32, flatShading: true })); { const p = ball.geometry.attributes.position, seen = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((q) => q.toFixed(3)).join(); seen[k] ??= 0.86 + random() * 0.2; p.setXYZ(i, p.getX(i) * seen[k], p.getY(i) * seen[k], p.getZ(i) * seen[k]); } ball.geometry.computeVertexNormals(); }
  ball.position.set(-0.35, 0.19, 1.75); ball.castShadow = true; scene.add(ball);
  for (let i = 1; i < 12; i++) { const t = i / 12, one = new T.Mesh(new T.PlaneGeometry(0.07, 0.24), new T.MeshBasicMaterial({ color: '#fffbe8' })); one.rotation.set(-1.5708, 0, 0.12 - t * 0.6); one.position.set(-0.35 + 1.5 * t - Math.sin(t * 3.14) * 0.55, 0.01, 1.75 - 6.6 * t); scene.add(one); }
  for (let i = 0; i < 46; i++) { const leaf = new T.Mesh(new T.CircleGeometry(0.3 + random() * 0.35, 9), std('#234')); leaf.position.set(-9 - random() * 5, 7 + random() * 3, -7 + random() * 7); leaf.rotation.set(random() * 3, random() * 3, 0); leaf.castShadow = true; scene.add(leaf); }
  draw();
}

function cubos() {
  const random = seeded(21), size = 0.085, { scene, draw } = stage({ sky: '#7fd4ff', fog: ['#a9e2ff', 16, 46], sun: '#fff2d6', power: 3.6, from: [-7, 11, 7], fill: 0.75, eye: [1.1, 2.5, 8.6], at: [0.1, 0.95, -2.2], soft: 3, tone: T.NeutralToneMapping, expose: 1.05 });
  const bits = new Map(), put = (x, y, z, s, color) => { const key = s; if (!bits.has(key)) bits.set(key, []); bits.get(key).push([x, y, z, color]); };
  const kits = [{ shirt: ['#e8323a', '#ffffff'], shorts: '#ffffff', sock: '#e8323a', boot: '#23233a' }, { shirt: ['#2a6bff', '#2a6bff'], shorts: '#173a99', sock: '#ffd23c', boot: '#f4f4f4' }, { shirt: ['#ffc42e', '#ffc42e'], shorts: '#26263a', sock: '#ffc42e', boot: '#26263a' }], skins = ['#c98a5e', '#8a5636', '#f0bd95', '#a86d45', '#e0a679'], hairs = ['#2b1a12', '#17110e', '#d8a13a', '#3c2114', '#17110e'];
  CAST.forEach((one, n) => {
    const p = POSES[one.pose], kit = kits[one.team], group = new T.Object3D(); place(group, one); group.updateMatrixWorld();
    const front = p.head.z < p.neck.z ? -1 : 1, parts = LIMBS.map(([a, b, r, , k]) => [p[a], p[b], r * 1.35, k]);
    parts.push([p.hip, p.neck.clone().lerp(p.hip, 0.18), 0.2, 'body'], [p.ftL, toe(p, 'ftL'), 0.08, 'boot'], [p.ftR, toe(p, 'ftR'), 0.08, 'boot']);
    const near = (q, a, b) => { const ab = b.clone().sub(a), t = Math.min(1, Math.max(0, q.clone().sub(a).dot(ab) / ab.lengthSq())); return [q.distanceTo(a.clone().addScaledVector(ab, t)), t]; };
    for (let x = -1.1; x < 1.6; x += size) for (let y = 0; y < 2.3; y += size) for (let z = -0.6; z < 0.9; z += size) {
      const q = V(x, y, z), d = q.clone().sub(p.head); let color = null;
      if (Math.abs(d.x) < 0.2 && d.y > -0.17 && d.y < 0.22 && Math.abs(d.z) < 0.18) { const ahead = d.z * front; color = d.y > 0.1 || ahead < -0.06 ? hairs[n] : skins[n]; if (ahead > 0.1 && d.y > -0.03 && d.y < 0.06 && Math.abs(Math.abs(d.x) - 0.09) < 0.045) color = '#1a1320'; }
      if (!color) { let best = 9; for (const [a, b, r, k] of parts) { const [far, t] = near(q, a, b); if (far < r && far / r < best) { best = far / r; color = k == 'body' ? (t < 0.14 ? kit.shorts : kit.shirt[Math.floor((x + 5) / (size * 1.6)) % 2]) : k == 'arm' ? kit.shirt[0] : k == 'hand' ? (one.team == 2 && t > 0.7 ? '#ffffff' : skins[n]) : k == 'thigh' ? (t < 0.7 ? kit.shorts : skins[n]) : k == 'shin' ? (t < 0.2 ? skins[n] : kit.sock) : kit.boot; } } }
      if (color) { const w = q.applyMatrix4(group.matrixWorld); put(w.x, w.y, w.z, `${size}|${one.turn}`, color); }
    }
  });
  for (let x = -26; x < 26; x += 0.5) for (let z = -13; z < 10; z += 0.5) { const line = (Math.abs(z - GOAL.z) < 0.26) || (Math.abs(z + 1) < 0.26 && Math.abs(x) < 5) || (Math.abs(Math.abs(x) - 4.75) < 0.26 && z > GOAL.z && z < -1), out = z < GOAL.z - 0.3; put(x, -0.25 + (random() < 0.06 && !line ? 0.03 : 0), z, '0.5|0', line ? '#ffffff' : out ? '#d9a45f' : Math.floor((z + 30) / 1.5) % 2 ? '#4fa843' : '#46993c'); }
  for (let r = 0; r < 7; r++) for (let x = -24; x < 24; x += 0.62) { put(x, 0.35 + r * 0.55, -8.4 - r * 0.8, '0.62|0', r % 2 ? '#e9e4f5' : '#cfc7e8'); if (random() < 0.8) { const c = ['#e8323a', '#ffffff', '#e8323a', '#ffc42e', '#2a6bff'][(random() * 5) | 0], up = random() * 0.14; put(x, 0.88 + r * 0.55 + up, -8.3 - r * 0.8, '0.4|0', c); put(x, 1.2 + r * 0.55 + up, -8.3 - r * 0.8, '0.28|0', skins[(random() * 5) | 0]); } }
  for (let k = 0; k < 9; k++) { const cx = -22 + k * 5.4, cy = 8 + (k * 7 % 4), n = 4 + (k % 4); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) put(cx + i * 0.9, cy + (i > 0 && i < n - 1 ? j * 0.9 : 0), -34, '0.9|0', '#ffffff'); }
  for (let x = -0.24; x <= 0.25; x += 0.06) for (let y = -0.24; y <= 0.25; y += 0.06) for (let z = -0.24; z <= 0.25; z += 0.06) { const d = Math.hypot(x, y, z); if (d < 0.25 && d > 0.15) put(BALL.x + x, 0.24 + y, BALL.z + z, '0.06|0', (Math.round(x * 16) + Math.round(y * 16) * 2 + Math.round(z * 16)) % 5 == 0 ? '#23233a' : '#ffffff'); }
  arc().getPoints(14).slice(1, -1).forEach((q) => put(q.x, q.y, q.z, '0.12|0', '#ffd23c'));
  bits.forEach((list, key) => { const [s, turn] = key.split('|').map(Number), mesh = new T.InstancedMesh(new T.BoxGeometry(s, s, s), std('#fff', { roughness: 0.75 }), list.length), m = new T.Matrix4(), tone = new T.Color(); list.forEach(([x, y, z, c], i) => { mesh.setMatrixAt(i, m.makeRotationY(turn).setPosition(x, y, z)); mesh.setColorAt(i, tone.set(c).multiplyScalar(0.95 + random() * 0.08)); }); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); });
  const white = std('#fff'); const { wide, high, z } = GOAL; scene.add(box(0.17, high, 0.17, white, -wide / 2, high / 2, z), box(0.17, high, 0.17, white, wide / 2, high / 2, z), box(wide + 0.17, 0.17, 0.17, white, 0, high, z), net(std('#ffffff'), 0.016, 0.28));
  draw();
}

function papel() {
  const random = seeded(33), { scene, draw } = stage({ sky: '#f4c9a8', sun: '#fff3e0', power: 3.4, from: [-5, 9, 11], fill: 0.62, eye: [0.7, 1.75, 9.4], at: [0.1, 1.3, -2], fov: 37, soft: 7, tone: T.NeutralToneMapping });
  const fibre = paint(1024, 1024, (c, w) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, w); for (let i = 0; i < 26000; i++) { c.fillStyle = random() < 0.5 ? '#000' : '#fff'; c.globalAlpha = random() * 0.07; c.fillRect(random() * w, random() * w, 1 + random() * 5, 1 + random() * 2); } for (let i = 0; i < 500; i++) { c.globalAlpha = 0.07; c.strokeStyle = '#000'; c.beginPath(); const x = random() * w, y = random() * w; c.moveTo(x, y); c.quadraticCurveTo(x + 10, y - 9, x + 22, y + random() * 12); c.stroke(); } }, [0.5, 0.5]);
  const card = (color) => std(color, { map: fibre, bumpMap: fibre, bumpScale: 0.6, roughness: 1, side: 2 }), jag = (list) => new T.Shape(list.map(([x, y]) => new T.Vector2(x, y)));
  const cut = (shape, color, z, parent = scene, thick = 0.02) => { const mesh = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 20 }), card(color)); mesh.position.z = z; mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };
  const round = (x, y, r) => { const s = new T.Shape(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; s[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * (1 + (i % 2) * 0.012), y + Math.sin(a) * r); } return s; };
  cut(round(3.9, 5.1, 1.6), '#f26b4e', -14.5, scene, 0.1);
  const hill = (base, tall, color, z, seed) => { const list = [[-22, -1]]; for (let x = -22; x <= 22; x += 0.7) list.push([x, base + Math.sin(x * 0.33 + seed) * tall + Math.sin(x * 0.9 + seed * 2) * tall * 0.3]); list.push([22, -1]); cut(jag(list), color, z, scene, 0.1); };
  hill(4.1, 0.9, '#e59a7c', -13.6, 1); hill(3.1, 0.7, '#b9677a', -12.8, 4);
  const roofs = ['#2f4a63', '#f7ead3', '#2a8a82', '#f2b84b', '#d94f3d'];
  for (let layer = 0; layer < 2; layer++) { let x = -13 + layer; while (x < 13) { const w = 1.4 + random() * 1.5, h = 1.7 + random() * 1.5 - layer * 0.5, z = -11.6 + layer * 1.3, color = roofs[(random() * 5) | 0]; cut(jag(random() < 0.5 ? [[x, -0.5], [x, h], [x + w / 2, h + 0.6], [x + w, h], [x + w, -0.5]] : [[x, -0.5], [x, h + 0.2], [x + w, h + 0.2], [x + w, -0.5]]), color, z, scene, 0.08); for (let i = 0; i < 2; i++) cut(jag([[x + w * (0.18 + i * 0.4), h - 0.9], [x + w * (0.18 + i * 0.4), h - 0.35], [x + w * (0.4 + i * 0.4), h - 0.35], [x + w * (0.4 + i * 0.4), h - 0.9]]), color == '#f7ead3' ? '#2f4a63' : '#f7ead3', z + 0.12, scene, 0.03); x += w + 0.1; } }
  const grass = new T.Mesh(new T.PlaneGeometry(60, 40), card('#3f9b6c')); grass.material.map = grass.material.bumpMap = (() => { const m = fibre.clone(); m.repeat.set(14, 9); return m; })(); grass.rotation.x = -1.5708; grass.receiveShadow = true; scene.add(grass);
  for (let i = 0; i < 7; i += 2) { const band = box(60, 0.02, 1.7, card('#358a5e'), 0, 0.01, -7 + i * 1.9); scene.add(band); }
  lines((a, b, c, d) => scene.add(box(Math.abs(c - a) + 0.12, 0.02, Math.abs(d - b) + 0.12, card('#fbf4e2'), (a + c) / 2, 0.03, (b + d) / 2)));
  scene.add(net(std('#fbf4e2'), 0.014, 0.26)); { const { wide, high, z } = GOAL, m = card('#fbf4e2'); scene.add(box(0.16, high, 0.03, m, -wide / 2, high / 2, z), box(0.16, high, 0.03, m, wide / 2, high / 2, z), box(wide + 0.3, 0.16, 0.03, m, 0, high, z + 0.03)); }
  const kits = [['#d94f3d', '#fbf4e2', '#fbf4e2', '#d94f3d'], ['#2f4a63', '#f2b84b', '#f2b84b', '#2f4a63'], ['#f2b84b', '#2f4a63', '#2f4a63', '#f2b84b']], skins = ['#a9694a', '#6d3f2d', '#e9b48e', '#8a5238', '#d99a72'], hairs = ['#2b2230', '#2b2230', '#8c3b24', '#2b2230', '#2b2230'];
  CAST.forEach((one, n) => {
    const g = new T.Group(), k = 1.05, p = Object.fromEntries(Object.entries(POSES[one.pose]).map(([key, v]) => [key, V((v.x + v.z * (one.pose == 'kick' ? 0.75 : 0)) * k, v.y * k, 0)])), kit = kits[one.team];
    const strip = (a, b, r1, r2, color, z) => { const u = b.clone().sub(a).normalize(), s = V(-u.y, u.x, 0), at = (q, r, e) => [q.x + s.x * r + u.x * e, q.y + s.y * r + u.y * e]; cut(jag([at(a, r1, -0.03), at(b, r2, 0.03), at(b, -r2, 0.03), at(a, -r1, -0.03)]), color, z, g); };
    const foot = (f, z) => { const q = p[f], s = one.pose == 'kick' ? -1 : f == 'ftL' ? -1 : 1; cut(jag([[q.x - s * 0.08, q.y + 0.07], [q.x + s * 0.06, q.y + 0.07], [q.x + s * 0.24, q.y - 0.02], [q.x + s * 0.24, q.y - 0.07], [q.x - s * 0.09, q.y - 0.07]]), '#2b2230', z, g); };
    strip(p.shL, p.elL, 0.09, 0.08, kit[0], -0.09); strip(p.elL, p.haL, 0.055, 0.045, skins[n], -0.12); cut(round(p.haL.x, p.haL.y, 0.075), one.team == 2 ? '#fbf4e2' : skins[n], -0.09, g);
    [['hiL', 'knL', 'ftL', -0.06], ['hiR', 'knR', 'ftR', 0.0]].forEach(([a, b, c, z]) => { foot(c, z + 0.02); strip(p[b], p[c], 0.085, 0.06, kit[3], z); strip(p[a], p[b], 0.11, 0.08, skins[n], z - 0.02); strip(p[a], p[a].clone().lerp(p[b], 0.62), 0.14, 0.15, kit[2], z + 0.03); });
    strip(p.hip, p.neck, 0.18, 0.25, kit[0], 0.06); const mid = p.hip.clone().lerp(p.neck, 0.3), high = p.hip.clone().lerp(p.neck, 0.92); [-0.1, 0.1].forEach((d) => strip(mid.clone().add(V(d, 0, 0)), high.clone().add(V(d, 0, 0)), 0.035, 0.035, kit[1], 0.09));
    strip(p.neck, p.head, 0.06, 0.06, skins[n], 0.04); cut(round(p.head.x, p.head.y, 0.17), skins[n], 0.1, g);
    const h = p.head; cut(jag([[h.x - 0.18, h.y + 0.0], [h.x - 0.16, h.y + 0.15], [h.x - 0.05, h.y + 0.22], [h.x + 0.1, h.y + 0.2], [h.x + 0.18, h.y + 0.08], [h.x + 0.17, h.y - 0.01], [h.x + 0.05, h.y + 0.08], [h.x - 0.08, h.y + 0.06]].concat(one.pose == 'kick' ? [[h.x - 0.12, h.y - 0.12]] : [])), hairs[n], 0.14, g);
    strip(p.shR, p.elR, 0.09, 0.08, kit[0], 0.12); strip(p.elR, p.haR, 0.055, 0.045, skins[n], 0.1); cut(round(p.haR.x, p.haR.y, 0.075), one.team == 2 ? '#fbf4e2' : skins[n], 0.13, g);
    place(g, one); g.rotation.y *= 0.3; if (one.pose == 'run' && one.team == 1) g.scale.x = -1; scene.add(g);
  });
  const ball = new T.Group(); cut(round(0, 0, 0.23), '#fbf4e2', 0, ball); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3; cut(round(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.045), '#2b2230', 0.025, ball, 0.01); } cut(round(0, 0, 0.06), '#2b2230', 0.025, ball, 0.01); ball.position.copy(BALL).setY(0.24); scene.add(ball);
  arc().getPoints(13).slice(1, -1).forEach((q) => { const one = cut(round(0, 0, 0.055), '#fbf4e2', 0); one.position.copy(q); });
  draw();
}

function facetas() {
  const random = seeded(5), { scene, draw } = stage({ sky: '#f7d9c4', fog: ['#f2c3b0', 14, 60], sun: '#ffd9a0', power: 4.4, from: [8, 6.5, 2], fill: 0.5, eye: [1, 1.8, 8.8], at: [0.1, 1.15, -2], soft: 2, tone: T.NeutralToneMapping, expose: 1.02 });
  const facet = (color) => std(color, { flatShading: true, roughness: 0.9 }), chip = (shape, amount) => { const flat = shape.toNonIndexed ? shape : shape, p = flat.attributes.position, seen = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((q) => q.toFixed(2)).join(); seen[k] ??= [random() - 0.5, random() - 0.5, random() - 0.5]; p.setXYZ(i, p.getX(i) + seen[k][0] * amount, p.getY(i) + seen[k][1] * amount, p.getZ(i) + seen[k][2] * amount); } flat.computeVertexNormals(); return flat; };
  const land = chip(new T.PlaneGeometry(60, 50, 40, 34).toNonIndexed(), 0.14), tone = [], pick = new T.Color(); for (let i = 0; i < land.attributes.position.count; i += 3) { pick.set(random() < 0.5 ? '#3fa37c' : '#48ad83').multiplyScalar(0.95 + random() * 0.09); for (let k = 0; k < 3; k++) tone.push(pick.r, pick.g, pick.b); } land.setAttribute('color', new T.Float32BufferAttribute(tone, 3));
  const ground = new T.Mesh(land, std('#fff', { vertexColors: true, flatShading: true, roughness: 1 })); ground.rotation.x = -1.5708; ground.position.y = -0.06; ground.receiveShadow = true; scene.add(ground);
  lines((a, b, c, d) => { const one = box(Math.abs(c - a) + 0.12, 0.05, Math.abs(d - b) + 0.12, std('#fff4e4'), (a + c) / 2, 0.02, (b + d) / 2); one.castShadow = false; scene.add(one); });
  [['#7a5d8c', -40, 15, 9], ['#a86f8d', -30, 9, 8], ['#cf8a86', -22, 5, 6]].forEach(([color, z, tall, wide], l) => { for (let x = -40; x < 42; x += wide * 0.75) { const h = tall * (0.6 + random() * 0.6), one = new T.Mesh(chip(new T.ConeGeometry(wide, h, 6, 3).toNonIndexed(), wide * 0.12), facet(color)); one.position.set(x + random() * 3, h / 2 - 0.6, z); one.rotation.y = random() * 3; scene.add(one); } });
  const sun = new T.Mesh(new T.CircleGeometry(6.5, 40), new T.MeshBasicMaterial({ color: '#fff0d2', fog: false })); sun.position.set(-13, 15, -60); scene.add(sun);
  for (let i = 0; i < 26; i++) { const x = (random() - 0.5) * 34, z = -9 - random() * 8, s = 0.9 + random() * 0.8, trunk = limb(V(x, 0, z), V(x, s, z), 0.12, 0.08, facet('#6b4256'), 5); scene.add(trunk); const crown = new T.Mesh(chip(new T.IcosahedronGeometry(s, 0).toNonIndexed(), 0.25), facet(['#2f7f78', '#3f9a7c', '#e07a5f', '#f2a65a'][(random() * 4) | 0])); crown.position.set(x, s * 1.6, z); crown.castShadow = true; scene.add(crown); }
  scene.add(frame(facet('#fff8ec'), 0.085, 5), net(std('#fff8ec'), 0.01, 0.3));
  const kits = [['#e4474b', '#fff4e4', '#fff4e4', '#e4474b', '#2d2440'], ['#3458b8', '#24397c', '#fff4e4', '#3458b8', '#2d2440'], ['#f5b83d', '#2d2440', '#f5b83d', '#f5b83d', '#2d2440']], skins = ['#b8764f', '#7c4a34', '#efbd98', '#9c6243', '#d99f76'], hairs = ['#2d2030', '#1f1820', '#c7683a', '#2d2030', '#1f1820'];
  CAST.forEach((one, n) => {
    const p = POSES[one.pose], g = new T.Group(), [shirt, shorts, sock, , boot] = kits[one.team].map(facet), skin = facet(skins[n]), hair = facet(hairs[n]);
    const cloth = { arm: shirt, hand: skin, thigh: skin, shin: sock };
    LIMBS.forEach(([a, b, r1, r2, k]) => g.add(limb(p[a], p[b], r1 * (k == 'thigh' ? 1.02 : 1.05), r2, cloth[k], 5)));
    [['hiL', 'knL'], ['hiR', 'knR']].forEach(([a, b]) => g.add(limb(p[a].clone().add(V(0, 0.06, 0)), p[a].clone().lerp(p[b], 0.62), 0.145, 0.15, shorts, 6)));
    [['shL', 'elL'], ['shR', 'elR']].forEach(([a, b]) => g.add(limb(p[a], p[a].clone().lerp(p[b], 0.75), 0.105, 0.115, shirt, 6)));
    const body = limb(p.hip.clone().lerp(p.neck, -0.06), p.neck, 0.165, 0.245, shirt, 7); body.scale.z = 0.72; g.add(body);
    if (one.team == 0) { const sash = limb(p.hip.clone().lerp(p.neck, 0.42), p.hip.clone().lerp(p.neck, 0.62), 0.212, 0.23, facet('#fff4e4'), 7); sash.scale.z = 0.74; g.add(sash); }
    g.add(limb(p.neck, p.head, 0.065, 0.06, skin, 5));
    const head = new T.Mesh(new T.IcosahedronGeometry(0.165, 1), skin); head.scale.set(0.88, 1.12, 1); head.position.copy(p.head); head.castShadow = true;
    const cap = new T.Mesh(chip(new T.IcosahedronGeometry(0.175, 1).toNonIndexed(), 0.03), hair), front = p.head.z < p.neck.z ? -1 : 1; cap.scale.set(0.95, 0.85, 1); cap.position.copy(p.head).add(V(0, 0.075, -0.045 * front)); cap.castShadow = true; g.add(head, cap);
    ['ftL', 'ftR'].forEach((f) => { g.add(limb(p[f], toe(p, f), 0.075, 0.045, boot, 5)); });
    if (one.team == 2) ['haL', 'haR'].forEach((h) => { const glove = new T.Mesh(new T.IcosahedronGeometry(0.1, 0), facet('#fff4e4')); glove.position.copy(p[h]); g.add(glove); });
    scene.add(place(g, one));
  });
  const ball = new T.Mesh(new T.IcosahedronGeometry(0.21, 1), facet('#ffffff')); ball.position.copy(BALL).setY(0.21); ball.castShadow = true; scene.add(ball); dots(scene, new T.MeshBasicMaterial({ color: '#fff4e4' }), 0.05);
  draw();
}

const bodyOf = (p, material, extra = {}) => {
  const g = new T.Group(), joint = (at, r, m = material) => { const one = new T.Mesh(new T.SphereGeometry(r, 24, 18), m); one.position.copy(at); one.castShadow = true; g.add(one); return one; };
  LIMBS.forEach(([a, b, r1, r2]) => { g.add(limb(p[a], p[b], r1, r2, material, 20)); joint(p[a], r1); joint(p[b], r2); });
  const shirt = extra.shirt || material, body = limb(p.hip, p.neck.clone().lerp(p.hip, 0.06), 0.15, 0.2, shirt, 28); body.scale.z = 0.62; g.add(body);
  const top = joint(p.neck.clone().lerp(p.hip, 0.1), 0.2, shirt); top.scale.set(1.12, 0.5, 0.62); const seat = joint(p.hip, 0.16); seat.scale.set(1.1, 0.85, 0.8);
  [['shL', 'elL'], ['shR', 'elR']].forEach(([a, b]) => { g.add(limb(p[a], p[a].clone().lerp(p[b], 0.75), 0.095, 0.1, shirt, 20)); joint(p[a], 0.094, shirt); });
  [['hiL', 'knL'], ['hiR', 'knR']].forEach(([a, b]) => g.add(limb(p[a].clone().add(V(0, 0.08, 0)), p[a].clone().lerp(p[b], 0.7), 0.13, 0.15, material, 20)));
  g.add(limb(p.neck, p.head, 0.06, 0.058, material)); joint(p.head, 0.135).scale.set(0.85, 1.12, 0.98);
  const bush = joint(p.head.clone().add(V(0, 0.07, p.head.z < p.neck.z ? 0.03 : -0.03)), extra.hair ?? 0.13); bush.scale.y = 0.85;
  ['ftL', 'ftR'].forEach((f) => { g.add(limb(p[f], toe(p, f), 0.06, 0.04, material)); joint(toe(p, f), 0.04); joint(p[f], 0.062); });
  return g;
};

function siluetas() {
  const { scene, camera, renderer } = stage({ sky: '#ff7a3c', fill: 0, sun: '#ffb070', power: 0, eye: [1.3, 0.75, 8.2], at: [0.1, 1.5, -2], fov: 40, tone: T.NoToneMapping });
  const flat = (color) => new T.MeshBasicMaterial({ color, side: 2 }), random = seeded(8);
  const back = new T.Mesh(new T.PlaneGeometry(120, 60), new T.MeshBasicMaterial({ map: paint(1600, 900, (c, w, h) => { const g = c.createRadialGradient(980, 560, 20, 980, 560, 1000); g.addColorStop(0, '#ffe08a'); g.addColorStop(0.22, '#ffb052'); g.addColorStop(0.55, '#f2552c'); g.addColorStop(1, '#8e1f35'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(980, 520, 128, 0, 7); c.fill(); }) })); back.position.set(0, 10, -50); scene.add(back);
  [['#c83a30', -34, 1.5, 7], ['#8f2434', -24, 0.6, 5.2], ['#4d1430', -15, 0, 3.1]].forEach(([color, z, base, tall], l) => { let x = -34; while (x < 34) { const w = 1.6 + random() * 3, h = base + tall * (0.45 + random() * 0.65), one = new T.Mesh(new T.PlaneGeometry(w, h), flat(color)); one.position.set(x + w / 2, h / 2, z); scene.add(one); if (random() < 0.45) { const mast = new T.Mesh(new T.PlaneGeometry(0.07, 1.8), flat(color)); mast.position.set(x + w * 0.6, h + 0.8, z); scene.add(mast); } if (random() < 0.35) { const tank = new T.Mesh(new T.PlaneGeometry(0.8, 0.9), flat(color)); tank.position.set(x + w * 0.35, h + 0.6, z); scene.add(tank); } x += w; } });
  [-5.2, 2.6].forEach((x) => { scene.add(limb(V(x, 0, -11), V(x, 8, -11), 0.09, 0.07, flat('#1c0a1c'))); for (let i = 0; i < 6; i++) { const lamp = new T.Mesh(new T.CircleGeometry(0.2, 20), flat('#fff3c4')); lamp.position.set(x - 0.55 + (i % 3) * 0.55, 8 + (i > 2 ? 0.5 : 0), -10.9); scene.add(lamp); } });
  const dark = flat('#170818'), ground = new T.Mesh(new T.PlaneGeometry(120, 60), new T.MeshBasicMaterial({ map: paint(1024, 1024, (c, w) => { const g = c.createLinearGradient(0, 0, 0, w); g.addColorStop(0.3, '#a52c30'); g.addColorStop(0.5, '#3d1029'); g.addColorStop(0.68, '#170818'); c.fillStyle = g; c.fillRect(0, 0, w, w); }) })); ground.rotation.x = -1.5708; ground.position.y = -0.005; scene.add(ground);
  const glow = flat('#ff9a4d'); lines((a, b, c, d) => { const one = new T.Mesh(new T.PlaneGeometry(Math.abs(c - a) + 0.07, Math.abs(d - b) + 0.07), glow); one.rotation.x = -1.5708; one.position.set((a + c) / 2, 0.004, (b + d) / 2); scene.add(one); });
  scene.add(frame(dark, 0.065), net(flat('#5a1a2c'), 0.009, 0.2));
  const shirts = ['#fff0c9', '#170818', '#ffcf3f'];
  CAST.forEach((one, n) => { scene.add(place(bodyOf(POSES[one.pose], dark, { shirt: flat(shirts[one.team]), hair: [0.17, 0.12, 0.13, 0.15, 0.12][n] }), one)); const cast = new T.Mesh(new T.PlaneGeometry(0.45, 5.5), new T.MeshBasicMaterial({ color: '#12050f', transparent: true, opacity: 0.55 })); cast.rotation.x = -1.5708; cast.position.set(one.at[0] - 0.15, 0.003, one.at[2] + 2.7); scene.add(cast); });
  const ball = new T.Mesh(new T.SphereGeometry(0.17, 32, 24), flat('#fff0c9')); ball.position.copy(BALL); scene.add(ball); dots(scene, flat('#fff0c9'), 0.036, 18);
  renderer.render(scene, camera);
}

function luz() {
  const { scene, camera, renderer } = stage({ sky: '#04050b', fill: 0, power: 0, eye: [1, 1.7, 8.4], at: [0.1, 1.15, -2], fov: 39, tone: T.ACESFilmicToneMapping });
  const beam = (color, k = 2.2) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k) }), tube = (points, r, material, closed) => scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points, closed, 'catmullrom', 0.35), 90, r, 10, closed), material));
  const mirror = new T.Group();
  const people = [beam('#ff2f5e', 2.6), beam('#1fa8ff', 2.4), beam('#ffd23c', 2)], line = beam('#5a6cff', 0.75);
  CAST.forEach((one) => {
    const p = POSES[one.pose], m = people[one.team], g = new T.Group(), run = (list, r = 0.024) => g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(list, false, 'catmullrom', 0.25), 60, r, 10), m));
    run([p.haL, p.elL, p.shL, p.neck.clone().lerp(p.hip, 0.04), p.shR, p.elR, p.haR]); run([toe(p, 'ftL'), p.ftL, p.knL, p.hiL, p.hip.clone().lerp(p.neck, 0.35).add(V(-0.13, 0, 0)), p.shL]); run([toe(p, 'ftR'), p.ftR, p.knR, p.hiR, p.hip.clone().lerp(p.neck, 0.35).add(V(0.13, 0, 0)), p.shR]);
    run([p.hiL.clone().add(V(-0.05, -0.24, 0)), p.hip.clone().add(V(0, 0.04, 0)), p.hiR.clone().add(V(0.05, -0.24, 0))], 0.016);
    const head = new T.Mesh(new T.TorusGeometry(0.135, 0.024, 12, 48), m); head.position.copy(p.head); head.scale.set(0.85, 1.08, 1); g.add(head);
    place(g, one); scene.add(g); const twin = g.clone(); mirror.add(twin);
  });
  const h = GOAL.wide / 2; [scene, mirror].forEach((into) => { into.add(frame(beam('#ffffff', 1.7), 0.035)); into.add(net(beam('#8fa2ff', 0.3), 0.006, 0.2)); });
  for (let i = -14; i <= 14; i++) { const a = limb(V(i * 1.1, 0, -14), V(i * 1.1, 0, 9), 0.004, 0.004, beam('#2a3cff', 0.35), 4); scene.add(a); } for (let z = -14; z < 9; z += 1.1) scene.add(limb(V(-16, 0, z), V(16, 0, z), 0.004, 0.004, beam('#2a3cff', 0.35), 4));
  lines((a, b, c, d) => scene.add(limb(V(a, 0.01, b), V(c, 0.01, d), 0.022, 0.022, line, 8)));
  for (let r = 0; r < 5; r++) tube([V(-17, 1 + r * 0.8, -9), V(-9, 1.2 + r * 0.8, -12 - r * 0.6), V(9, 1.2 + r * 0.8, -12 - r * 0.6), V(17, 1 + r * 0.8, -9)], 0.012, beam('#5a6cff', 0.4));
  const random = seeded(3), crowd = new T.InstancedMesh(new T.SphereGeometry(0.035, 8, 6), new T.MeshBasicMaterial(), 520), m = new T.Matrix4(), c = new T.Color(); for (let i = 0; i < 520; i++) { const r = (random() * 5) | 0; crowd.setMatrixAt(i, m.setPosition((random() - 0.5) * 26, 1.45 + r * 0.8 + random() * 0.15, -12 - r * 0.6)); crowd.setColorAt(i, c.set(['#ff2f5e', '#ffffff', '#ffd23c'][(random() * 3) | 0]).multiplyScalar(random() * 1.4)); } scene.add(crowd);
  const ball = new T.Mesh(new T.SphereGeometry(0.15, 32, 24), beam('#ffffff', 2.4)); ball.position.copy(BALL); scene.add(ball); tube(arc().getPoints(30), 0.018, beam('#ffffff', 1.1)); const twin = ball.clone(); mirror.add(twin);
  mirror.scale.y = -1; mirror.traverse((one) => { if (one.material) { one.material = one.material.clone(); one.material.color.multiplyScalar(0.16); one.material.side = 2; } }); scene.add(mirror);
  const composer = new EffectComposer(renderer, new T.WebGLRenderTarget(WIDE, TALL, { type: T.HalfFloatType, samples: 4 })); composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new T.Vector2(WIDE, TALL), 0.55, 0.55, 0.55)); composer.addPass(new OutputPass()); composer.render();
}

const sheet = (w, h) => { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; document.querySelector('#art').append(canvas); return canvas.getContext('2d'); };

function pixeles() {
  const c = sheet(400, 225), random = seeded(12), dot = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const greens = ['#3f9a3a', '#4aa843']; for (let i = 0; i < 8; i++) dot(0, 58 + i * 21, 400, 21, greens[i % 2]);
  for (let i = 0; i < 900; i++) dot(random() * 400, 60 + random() * 165, 1, 1, random() < 0.5 ? '#378a35' : '#5cb84f');
  dot(0, 0, 400, 44, '#2b2440'); for (let r = 0; r < 6; r++) { dot(0, r * 7 + 6, 400, 1, '#433a63'); for (let x = r % 2 * 3; x < 400; x += 6) if (random() < 0.88) { const skin = ['#e8b088', '#a86a42', '#6e412a'][(random() * 3) | 0], shirt = ['#e8323a', '#ffffff', '#e8323a', '#f7c531'][(random() * 4) | 0], up = random() < 0.25 ? 1 : 0; dot(x, r * 7 - up, 3, 3, skin); dot(x, r * 7 - up, 3, 1, '#1d1526'); dot(x - 1, r * 7 + 3 - up, 5, 3, shirt); if (up) { dot(x - 1, r * 7 - 1, 1, 4, skin); dot(x + 3, r * 7 - 1, 1, 4, skin); } } }
  dot(0, 44, 400, 14, '#1c1830'); const ads = [['#f7c531', '#1c1830', 'YERBA EL ABUELO'], ['#e8323a', '#fff', 'PIZZA LA QUINTA'], ['#2a62d8', '#fff', 'RADIO POTRERO'], ['#fff', '#1c1830', 'CLUB SOCIAL']]; ads.forEach(([a, b, text], i) => { dot(i * 100 + 1, 46, 98, 10, a); c.fillStyle = b; c.font = '400 8px Silk'; c.textAlign = 'center'; c.fillText(text, i * 100 + 50, 54); });
  const L = '#eef7e6'; dot(0, 74, 400, 1, L); [[96, 208, 70], [142, 116, 28]].forEach(([x, w, h]) => { dot(x, 74, 1, h, L); dot(x + w, 74, 1, h, L); dot(x, 74 + h, w + 1, 1, L); }); for (let a = 0.35; a < 2.8; a += 0.02) dot(200 + Math.cos(a) * 30, 136 + Math.sin(a) * 22, 1, 1, L); dot(199, 124, 2, 2, L);
  for (let y = 50; y < 74; y += 3) for (let x = 152; x < 249; x += 3) { dot(x, y, 1, 1, '#d5dbe8'); if ((x + y) % 2) dot(x + 1, y + 1, 1, 1, '#9aa3bb'); } dot(150, 48, 2, 27, '#fff'); dot(249, 48, 2, 27, '#fff'); dot(150, 47, 101, 2, '#fff'); dot(150, 49, 101, 1, '#aab2c8');
  const art = {
    back: ['.....hhhh......', '....hhhhhh.....', '....hhhhhh.....', '....hhhhhh.....', '.....ssss......', '..aabbabbaa....', '.aabbabbabbaa..', 'ss.abbabbab.aa.', 's..abbabbab..ss', '...abbabbab...s', '...abbabbab....', '...wwwwwwww....', '...wwwwwwww....', '...www..www....', '...ss....sss...', '...ss.....kk...', '...kk......kkb.', '...kk.......bb.', '...bb..........'],
    front: ['.....hhhh......', '....hhhhhh.....', '....hssssh.....', '....sesses.....', '.....ssss......', '...aaaaaaaa....', '..aaaaaaaaaa...', '..aa.aaaa.aa...', '..ss.aaaa.ss...', '..s..aaaa..s...', '.....aaaa......', '....wwwwwww....', '....wwwwwww....', '....www.www....', '....ss...ss....', '....kk...kk....', '....kk...kk....', '...bbb...bbb...'],
    run: ['......hhhh.....', '.....hhhhhh....', '.....hhsss.....', '.....hssses....', '......sss......', '....aaaaaa.....', '...aaaaaaaa.ss.', '..aa.aaaa.aas..', '..ss.aaaa......', '...s.aaaa......', '.....wwwww.....', '....wwwwwwww...', '....www..www...', '...ss.....ss...', '..kk......kk...', '.bkk......kk...', '.bb.......bbb..'],
    dive: ['..................gg.', '...............hh.gg.', '....bb....aaaa.hsss..', '..bbkkk.wwaaaaaassh..', '.......sswaaaaaashh..', '.....kksswwaaaaa.ss..', '..bbkk..www..aa...ss.', '..b...........s...gg.', '..................gg.'],
  };
  const man = (key, x, y, colors, size = 1) => { const rows = art[key], w = rows[0].length * size; c.fillStyle = 'rgba(20,50,25,.45)'; c.beginPath(); c.fillRect(x - w * 0.35 | 0, y - 1, w * 0.8 | 0, 3); rows.forEach((row, j) => [...row].forEach((k, i) => { if (k != '.') dot(x - (w / 2 | 0) + i * size, y - rows.length * size + j * size, size, size, colors[k]); })); };
  const red = { h: '#2a1712', s: '#b87548', a: '#e8323a', b: '#ffffff', w: '#ffffff', k: '#e8323a', e: '#1b1220' }, blue = { h: '#d9a13a', s: '#f0be94', a: '#2a62d8', w: '#1a3c96', k: '#f7c531', b: '#1b1220', e: '#1b1220' };
  man('dive', 222, 73, { h: '#2a1712', s: '#d99a6c', a: '#f7c531', w: '#1b1220', k: '#f7c531', b: '#1b1220', g: '#ffffff' }); man('front', 118, 118, blue); man('run', 300, 128, { ...blue, h: '#1b1220', s: '#8a5434' }); man('run', 62, 166, { ...red, a: '#e8323a', b: '#1b1220' });
  man('back', 158, 208, { ...red, a: '#e8323a', b: '#ffffff' }, 2);
  for (let i = 1; i < 15; i++) { const t = i / 15; dot(192 + 48 * t + Math.sin(t * 3.14) * 22, 184 - 128 * t - Math.sin(t * 3.14) * 12, 2, 2, i % 2 ? '#f7c531' : '#fff3b0'); }
  c.fillStyle = 'rgba(20,50,25,.45)'; c.fillRect(186, 194, 11, 3); ['..kwwk..', '.wwkkww.', 'wwwkkwww', 'kwwwwwwk', 'kkwwwwkk', 'wwwwwwww', '.wwkkww.', '..wkkw..'].forEach((row, j) => [...row].forEach((k, i) => k != '.' && dot(187 + i, 187 + j, 1, 1, k == 'w' ? '#fff' : '#1b1220')));
  dot(236, 52, 9, 1, '#f7c531'); dot(236, 60, 9, 1, '#f7c531'); dot(236, 52, 1, 9, '#f7c531'); dot(244, 52, 1, 9, '#f7c531');
}

function tiza() {
  const c = sheet(WIDE, TALL), random = seeded(17); c.fillStyle = '#22352f'; c.fillRect(0, 0, WIDE, TALL);
  for (let i = 0; i < 260; i++) { c.save(); c.translate(random() * WIDE, random() * TALL); c.rotate(-0.4 + random() * 0.5); c.globalAlpha = random() * 0.035; c.fillStyle = '#dfeee6'; c.beginPath(); c.ellipse(0, 0, 120 + random() * 300, 12 + random() * 46, 0, 0, 7); c.fill(); c.restore(); }
  const grit = (x, y, w, color, dense = 1) => { c.fillStyle = color; for (let k = 0; k < w * 1.5 * dense; k++) { const a = random() * 6.28, r = Math.sqrt(random()) * w / 2; c.globalAlpha = 0.25 + random() * 0.6; c.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.3, 1.3); } };
  const stroke = (points, w = 7, color = '#f4f1e6', loop) => { const line = points.map(([x, y]) => [x + (random() - 0.5) * 3, y + (random() - 0.5) * 3]); if (loop) line.push(line[0]); const curve = new T.CatmullRomCurve3(line.map(([x, y]) => V(x, y, 0)), false, 'catmullrom', loop === 0 ? 0 : 0.5), n = Math.ceil(curve.getLength() / 1.5); for (let i = 0; i <= n; i++) { const q = curve.getPoint(i / n); grit(q.x, q.y, w * (0.8 + 0.3 * Math.sin(i * 0.03)), color, 0.6); } };
  const line = (x1, y1, x2, y2, w, color) => stroke([[x1, y1], [(x1 + x2) / 2 + (random() - 0.5) * 5, (y1 + y2) / 2 + (random() - 0.5) * 5], [x2, y2]], w, color), W = '#f4f1e6', R = '#ff8d84', Y = '#ffdf6b', B = '#8fd0ff';
  line(0, 452, WIDE, 446, 6); line(330, 450, 90, 640, 6); line(1310, 448, 1560, 640, 6); line(90, 640, 1560, 640, 6);
  line(470, 448, 472, 158, 11); line(1180, 448, 1178, 156, 11); line(466, 158, 1184, 156, 11);
  for (let x = 510; x < 1170; x += 44) line(x, 172, 825 + (x - 825) * 0.9, 440, 2, '#b9cdc4'); for (let y = 196; y < 440; y += 38) line(486, y, 1166, y + 2, 2, '#b9cdc4');
  const man = (j, color, w = 10) => { const at = (k) => j[k]; stroke([at('haL'), at('elL'), at('neck'), at('elR'), at('haR')], w, color); line(...at('neck'), ...at('hip'), w * 1.1, color); stroke([at('hip'), at('knL'), at('ftL')], w, color); stroke([at('hip'), at('knR'), at('ftR')], w, color); const [x, y] = at('head'), r = j.r; stroke(Array.from({ length: 12 }, (_, i) => [x + Math.cos(i / 12 * 6.28) * r, y + Math.sin(i / 12 * 6.28) * r * 1.08]), w * 0.85, color, 1); };
  const fit = (pose, x, y, s, r, flip = 1, lean = 0) => ({ ...Object.fromEntries(Object.entries(POSES[pose]).map(([k, v]) => [k, [x + (v.x + v.z * lean) * s * flip, y - v.y * s]])), r });
  man(fit('kick', 520, 838, 262, 36, 1, 0.8), W, 13); man(fit('dive', 905, 452, 128, 19), Y, 9); man(fit('stand', 350, 585, 112, 15), B, 8); man(fit('run', 1290, 610, 118, 16, -1), B, 8); man(fit('run', 130, 720, 140, 19), W, 9);
  stroke(Array.from({ length: 16 }, (_, i) => [688 + Math.cos(i / 16 * 6.28) * 34, 806 + Math.sin(i / 16 * 6.28) * 34]), 7, W, 1); stroke(Array.from({ length: 5 }, (_, i) => [688 + Math.cos(i / 5 * 6.28 - 1.57) * 13, 806 + Math.sin(i / 5 * 6.28 - 1.57) * 13]), 6, W, 1); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 - 1.57; line(688 + Math.cos(a) * 14, 806 + Math.sin(a) * 14, 688 + Math.cos(a) * 31, 806 + Math.sin(a) * 31, 4); }
  const path = new T.QuadraticBezierCurve3(V(716, 772, 0), V(1090, 470, 0), V(1118, 206, 0)); for (let i = 0; i < 17; i += 1) { if (i % 2) continue; const a = path.getPoint(i / 17), b = path.getPoint((i + 1.1) / 17); line(a.x, a.y, b.x, b.y, 8, R); } line(1118, 200, 1088, 236, 9, R); line(1118, 200, 1138, 242, 9, R); stroke(Array.from({ length: 14 }, (_, i) => [1118 + Math.cos(i / 14 * 6.28) * 46, 204 + Math.sin(i / 14 * 6.28) * 40]), 6, R, 1);
  c.globalAlpha = 0.9; c.fillStyle = R; c.font = '400 40px Sketch'; c.fillText('¡acá!', 1196, 214); c.globalAlpha = 1;
}

function minimo() {
  const c = sheet(WIDE, TALL), at = (x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }, line = (list, w, color, dash = []) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash(dash); c.beginPath(); list.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); c.setLineDash([]); };
  c.fillStyle = '#e9e4d8'; c.fillRect(0, 0, WIDE, TALL); const L = '#d3ccbb';
  line([[150, 120], [1450, 120], [1450, 1000]], 8, L); line([[150, 120], [150, 1000]], 8, L); line([[430, 120], [430, 430], [1170, 430], [1170, 120]], 8, L); line([[590, 120], [590, 250], [1010, 250], [1010, 120]], 8, L); c.strokeStyle = L; c.lineWidth = 8; c.beginPath(); c.arc(800, 430, 110, 0, Math.PI); c.stroke(); c.beginPath(); c.arc(800, 1000, 210, 0, 7); c.stroke();
  line([[640, 120], [640, 60], [960, 60], [960, 120]], 16, '#1d1d1f');
  c.fillStyle = '#e8432f22'; c.beginPath(); c.moveTo(640, 642); c.lineTo(872, 120); c.lineTo(952, 120); c.closePath(); c.fill();
  c.strokeStyle = '#e8432f'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(640, 642); c.quadraticCurveTo(960, 420, 918, 112); c.stroke(); at(918, 104, 20, '#e8432f');
  c.font = '700 44px Space'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const man = (x, y, r, color, text, ink, face) => { c.fillStyle = color; c.beginPath(); c.moveTo(x + Math.cos(face) * r * 1.42, y + Math.sin(face) * r * 1.42); c.arc(x, y, r, face + 0.78, face - 0.78); c.closePath(); c.fill(); c.fillStyle = ink; c.font = `700 ${r * 0.9}px Space`; c.fillText(text, x, y + 3); };
  c.strokeStyle = '#e8432f55'; c.lineWidth = 6; c.beginPath(); c.arc(590, 706, 92, 0, 7); c.stroke();
  line([[300, 520], [300, 330]], 6, '#e8432f', [2, 18]); line([[1260, 620], [1180, 480]], 6, '#e8432f', [2, 18]);
  man(590, 706, 60, '#e8432f', '9', '#fff', -0.9); man(300, 570, 46, '#e8432f', '7', '#fff', -1.57); man(1286, 668, 46, '#e8432f', '10', '#fff', -2.1); man(860, 810, 46, '#e8432f', '5', '#fff', -1.57);
  man(500, 480, 46, '#2145d6', '2', '#fff', 1.2); man(1010, 520, 46, '#2145d6', '6', '#fff', 2.7); man(1130, 330, 46, '#2145d6', '4', '#fff', 1.9); man(850, 168, 48, '#f2b20f', '1', '#1d1d1f', 0.2);
  at(646, 636, 26, '#1d1d1f'); at(646, 636, 20, '#fff');
}

const WORLDS = { metegol, chapitas, cubos, papel, facetas, siluetas, luz, pixeles, tiza, minimo };
const id = new URLSearchParams(location.search).get('m') || window.MUNDO;
document.documentElement.dataset.m = id;
Promise.all([...document.fonts].map((one) => one.load())).then(() => { WORLDS[id](); const drawn = document.querySelector('#art canvas'); if (!drawn.getContext('2d')) { const still = new Image(); still.onload = () => { drawn.replaceWith(still); window.READY = true; }; still.src = drawn.toDataURL(); } else window.READY = true; });
