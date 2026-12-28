import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { W, H, G0, G1, BAR, softBox, seeded, clamp, lerp, calm, canvasTexture } from '../../src/gfx/core.js';
import { PLACES } from './lugares.js';
import { floor, beat, ripple } from './piso.js';

const tint = (shape, hex) => { const c = new T.Color(hex), n = shape.attributes.position.count, list = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(list, i * 3); shape.setAttribute('color', new T.BufferAttribute(list, 3)); shape.deleteAttribute('uv'); return shape.index ? shape.toNonIndexed() : shape; };
const brick = (w, h, d, hex, x, y, z, soft = 0.25, turnY = 0) => tint(softBox(w, h, d, soft).rotateY(turnY).translate(x, y, z), hex);
const ball = (r, hex, x, y, z, sx = 1, sy = 1, sz = 1) => tint(new T.SphereGeometry(r, 14, 9).scale(sx, sy, sz).translate(x, y, z), hex);
const paint = (rough = 0.82) => new T.MeshStandardMaterial({ vertexColors: true, roughness: rough });
const solid = (parts, { rough, cast = true } = {}) => { const mesh = new T.Mesh(mergeGeometries(parts), paint(rough)); mesh.castShadow = cast; mesh.receiveShadow = true; return mesh; };

export const sky = (place) => {
  const mesh = new T.Mesh(new T.SphereGeometry(520, 32, 18), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new T.Color(place.sky[0]) }, low: { value: new T.Color(place.sky[1]) }, glow: { value: new T.Color(place.sky[2]) }, stars: { value: place.stars || 0 } },
    vertexShader: 'varying vec3 vWay; void main(){ vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vWay; uniform vec3 top, low, glow; uniform float stars; float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); }
      void main(){ vec3 d = normalize(vWay); vec3 c = mix(low, top, smoothstep(0.02, 0.6, d.y)); c = mix(c, glow, smoothstep(0.12, -0.25, d.y) * 0.8);
        vec2 q = vec2(atan(d.z, d.x) * 14.0, d.y * 30.0), cell = floor(q); float seed = hash(cell); c += step(0.93, seed) * (1.0 - smoothstep(0.05, 0.12, length(fract(q) - 0.5))) * stars * smoothstep(0.15, 0.5, d.y);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
};

export function goal(side) {
  const group = new T.Group(), out = side ? 1 : -1, x = side ? W : 0, deep = 3.7, r = 0.52, span = G1 - G0, points = [], uv = [], index = [];
  const parts = [G0 - r / 2, G1 + r / 2].flatMap((z) => [brick(r, BAR + r, r, '#ffffff', x, (BAR + r) / 2, z, 0.14), brick(0.86, 0.9, 0.86, '#ff5a4a', x, 0.45, z, 0.16), brick(deep, 0.28, 0.28, '#ffffff', x + (out * deep) / 2, 0.16, z, 0.08), brick(0.28, BAR * 0.72, 0.28, '#ffffff', x + out * deep, BAR * 0.36, z, 0.08)]);
  parts.push(brick(r, r, span + r * 2, '#ffffff', x, BAR + r / 2, 32, 0.14), brick(0.28, 0.28, span + r, '#ffffff', x + out * deep, BAR * 0.72, 32, 0.08), brick(0.28, 0.28, span + r, '#ffffff', x + out * deep, 0.16, 32, 0.08));
  const rear = solid([...parts.slice(2, 4), ...parts.slice(6, 8), ...parts.slice(-2)], { rough: 0.45 }), frame = solid([...parts.slice(0, 2), ...parts.slice(4, 6), parts.at(-3)], { rough: 0.45 }), back = BAR * 0.72;
  const sheet = (columns, rows, at) => { const start = points.length / 3; for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) { const [p, q] = at(i / columns, j / rows); points.push(...p); uv.push(...q); } for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) { const a = start + j * (columns + 1) + i, b = a + columns + 1; index.push(a, a + 1, b, a + 1, b + 1, b); } };
  sheet(24, 10, (u, v) => [[x + out * deep, back * (1 - v), lerp(G0, G1, u)], [u * span, v * back]]);
  sheet(24, 6, (u, v) => [[x + out * deep * v, lerp(BAR, back, v), lerp(G0, G1, u)], [u * span, v * deep]]);
  [G0, G1].forEach((z) => sheet(6, 8, (u, v) => [[x + out * deep * u, lerp(BAR, back, u) * (1 - v), z], [deep * u, v * BAR]]));
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const wave = { hit: { value: new T.Vector3() }, power: { value: 0 }, beat: { value: 0 } };
  const net = new T.Mesh(geometry, new T.ShaderMaterial({
    transparent: true, uniforms: wave, side: T.DoubleSide, depthWrite: false,
    vertexShader: `uniform vec3 hit; uniform float power, beat; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; float d = distance(p.yz, hit.yz), free = smoothstep(0.0, 1.3, abs(p.x - ${x.toFixed(1)})) * smoothstep(0.0, 0.8, p.y), wave = exp(-d * d * 0.16) + 0.22 * sin(d * 2.4 - beat * 13.0) * exp(-d * 0.42); p.x += ${out.toFixed(1)} * power * wave * free; p.y += power * 0.2 * wave * free; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'varying vec2 vUv; void main(){ vec2 g = vUv * 1.25, w = max(fwidth(g), 0.0001), q = abs(fract(g - 0.5) - 0.5), line = smoothstep(vec2(0.07) + w, vec2(0.07), q) * min(vec2(1.0), 0.24 / w); float a = max(line.x, line.y); if (a < 0.02) discard; gl_FragColor = vec4(vec3(1.0), clamp(a, 0.0, 1.0) * 0.9); }',
  }));
  net.frustumCulled = false;
  net.add(rear);
  rear.layers.enable(1);
  group.add(frame, net);
  frame.layers.enable(1);
  net.layers.enable(1);
  return Object.assign(group, { wave, net, frame, solid: frame.material });
}

const FAN = { skins: ['#f3c19c', '#d8925f', '#8a5434', '#eeb185', '#6b3f28'], hair: ['#3a2418', '#231a2e', '#7a4420', '#ffc93c', '#c9412e'] };
const fanShapes = () => {
  const armed = (shape, side) => { shape.setAttribute('arm', new T.BufferAttribute(new Float32Array(shape.attributes.position.count).fill(side), 1)); return shape; };
  const part = (shape, hex = '#ffffff', side = 0) => armed(tint(shape, hex), side);
  const sleeve = (s) => part(new T.CapsuleGeometry(0.21, 0.42, 1, 6).translate(0.62 * s, 1.92, 0), '#ffffff', s), hand = (s) => part(new T.CapsuleGeometry(0.17, 0.42, 1, 6).translate(0.62 * s, 2.5, 0), '#ffffff', s);
  const disc = (r, tall, x, y, z, hex) => part(new T.CircleGeometry(r, 10).scale(1, tall, 1).translate(x, y, z), hex);
  return {
    body: mergeGeometries([part(new T.CapsuleGeometry(0.6, 0.5, 2, 9).scale(1, 1, 0.86).translate(0, 1.3, 0)), sleeve(1), sleeve(-1)]),
    pants: mergeGeometries([0.27, -0.27].map((x) => part(new T.CylinderGeometry(0.24, 0.2, 0.85, 7).translate(x, 0.42, 0)))),
    head: mergeGeometries([part(new T.SphereGeometry(0.68, 12, 9).translate(0, 2.42, 0)), hand(1), hand(-1), part(new T.SphereGeometry(0.13, 6, 5).translate(0, 2.3, 0.68))]),
    hair: part(new T.SphereGeometry(0.74, 11, 5, 0, 6.3, 0, 1.5).rotateX(-0.45).translate(0, 2.5, -0.05)),
    eyes: mergeGeometries([0.25, -0.25].flatMap((x) => [disc(0.17, 1.25, x, 2.5, 0.68, '#ffffff'), disc(0.09, 1.3, x * 0.9, 2.49, 0.7, '#241a38')]).concat([part(new T.CircleGeometry(0.2, 9, Math.PI, Math.PI).translate(0, 2.16, 0.66), '#7a1f2c')])),
  };
};
const PANTS = ['#2b2550', '#3f5fb8', '#5a4634', '#3a3a48', '#d8d2c4'];
function crowd(seats, shapes, uniforms, hues, random) {
  const group = new T.Group(), made = seats.map(([x, y, z, turn]) => ({ m: new T.Matrix4().makeRotationY(turn + (random() - 0.5) * 0.7).scale(new T.Vector3(1, 0.86 + random() * 0.24, 1)).setPosition(x, y, z), body: hues[(random() * hues.length) | 0], pants: PANTS[(random() * 5) | 0], head: FAN.skins[(random() * 5) | 0], hair: FAN.hair[(random() * 5) | 0], eyes: '#ffffff' }));
  const hop = () => {
    const material = paint(0.75);
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float time, hype; attribute float arm;').replace('#include <begin_vertex>', `vec3 transformed = position; vec3 seat = instanceMatrix[3].xyz; float seed = fract(sin(dot(seat.xz, vec2(12.9, 78.2))) * 43758.5), kind = fract(seed * 7.3), beat = abs(sin(time * (3.0 + seed * 1.5) + seed * 6.28));
        if (arm != 0.0) { float up = kind < 0.4 ? 0.35 : kind < 0.7 ? 1.7 + 0.5 * beat : 2.75, turn = mix(up, 0.25 + 0.35 * beat, clamp(hype * 1.4, 0.0, 1.0)) * -arm; vec2 joint = vec2(0.56 * arm, 1.62), way = transformed.xy - joint; float c = cos(turn), n = sin(turn); transformed.xy = joint + vec2(way.x * c - way.y * n, way.x * n + way.y * c); if (kind >= 0.4 && kind < 0.7) transformed.z += max(0.0, length(way) - 0.2) * 0.8; }
        transformed.y += beat * (0.03 + hype * 1.3) * (kind < 0.7 ? 1.0 : 0.4); transformed.x += sin(time * 2.2 + seed * 6.28) * 0.06 * position.y;
        if (distance(seat, cameraPosition) < 15.0) transformed *= 0.0;`);
    };
    material.customProgramCacheKey = () => 'hinchas2';
    return material;
  };
  const material = hop(), c = new T.Color();
  Object.entries(shapes).forEach(([name, shape]) => { const mesh = new T.InstancedMesh(shape, material, made.length); made.forEach((one, i) => { mesh.setMatrixAt(i, one.m); mesh.setColorAt(i, c.set(one[name])); }); mesh.computeBoundingSphere(); mesh.boundingSphere.radius += 3; group.add(mesh); });
  return group;
}

const sign = (text, bg, ink, w, h) => {
  const map = canvasTexture(Math.round((w / h) * 128), 128, (c, wide, tall) => { c.fillStyle = bg; c.fillRect(0, 0, wide, tall); let size = 92; c.font = `${size}px Lilita`; while (c.measureText(text).width > wide * 0.88 && size > 20) c.font = `${(size -= 4)}px Lilita`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ink; c.fillText(text, wide / 2, tall * 0.53); });
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: 0.7 }));
};
const pale = (hex) => { const c = new T.Color(hex); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.4; };

const TREES = ['#2f9d6a', '#43b35a', '#ff8fab', '#a884ff'];
const tree = (list, x, z, s, hex, y = 0) => list.push(brick(0.95 * s, 4 * s, 0.95 * s, '#8a5836', x, y + 2 * s, z, 0.2), brick(4.6 * s, 4 * s, 4.6 * s, hex, x, y + 5.4 * s, z, 0.8), brick(3 * s, 2.4 * s, 3 * s, hex, x + 0.4 * s, y + 8.3 * s, z, 0.6));
const house = (list, x, z, wall, roof, s = 1, turn = 0, y = 0) => {
  const c = Math.cos(turn), n = Math.sin(turn), at = (a, b) => [x + a * c + b * n, z - a * n + b * c], put = (w, h, d, hex, a, up, b, soft) => { const [px, pz] = at(a, b); list.push(brick(w, h, d, hex, px, y + up, pz, soft, turn)); };
  put(8 * s, 6 * s, 7 * s, wall, 0, 3 * s, 0, 0.35); put(1.9 * s, 3.2 * s, 0.4, '#7a4c30', -1.8 * s, 1.6 * s, 3.5 * s, 0.15); put(2.1 * s, 2 * s, 0.4, '#8fd6ff', 1.7 * s, 3.4 * s, 3.5 * s, 0.15); put(2.5 * s, 0.4 * s, 0.7, '#ffffff', 1.7 * s, 2.2 * s, 3.6 * s, 0.1);
  list.push(tint(new T.CylinderGeometry(0.3, 6.6 * s, 4 * s, 4).rotateY(Math.PI / 4).scale(1, 1, 0.92).rotateY(turn).translate(x, y + 8 * s, z), roof));
};
const block = (list, x, z, w, h, d, wall, night, random) => {
  list.push(brick(w, h, d, wall, x, h / 2, z, 0.4), brick(w + 0.8, 0.9, d + 0.8, '#ffffff', x, h, z, 0.25));
  for (let a = -w / 2 + 2.2; a < w / 2 - 1; a += 3.2) for (let b = 3; b < h - 2; b += 4) list.push(brick(1.7, 2, 0.3, night ? (random() < 0.6 ? '#ffe08a' : '#4a5590') : '#8fd6ff', x + a, b, z + d / 2, 0.12));
};
const lamp = (list, x, z, h) => { list.push(brick(1.1, h, 1.1, '#ffffff', x, h / 2, z, 0.25), brick(9, 5, 1.6, '#2b2550', x, h + 1.5, z, 0.5)); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) list.push(brick(2.1, 1.7, 0.5, '#fff6c8', x + (i - 1) * 2.7, h + 0.5 + j * 2.1, z + 0.9, 0.2)); };

export function stadium(st, grass, fans, kit, quality) {
  const { id } = st, place = PLACES[id], random = seeded(id.length * 977 + 13), root = new T.Group(), near = new T.Group(), rear = new T.Group(), night = place.stars > 0.3, field = floor(id, grass, true, st.name.toUpperCase()), pick = (list) => list[(random() * list.length) | 0];
  const stands = [], front = [], far = [], close = [], hind = [], back = [], scenery = [], uniforms = { time: { value: 0 }, hype: { value: 0 }, clear: { value: 0 } }, c1 = kit.c1, c2 = kit.c2, seat = [c1, pale(c1) ? '#2b2550' : '#ffffff'];
  root.add(sky(place), field, near, rear);
  const stand = (cx, cz, wide, turn, rows, tones, { rise = 2, deep = 3, list = cx < 0 ? back : stands, spots = cx < 0 ? hind : far, start = 1.6, wall = '#7a5cff' } = {}) => {
    const c = Math.cos(turn), s = Math.sin(turn), at = (x, z) => [cx + x * c + z * s, cz - x * s + z * c];
    for (let r = 0; r < rows; r++) {
      const [x, z] = at(0, -(r + 0.5) * deep), high = start + r * rise;
      list.push(brick(wide, high, deep - 0.06, tones[r % tones.length], x, high / 2, z, 0.28, turn));
      for (let i = -wide / 2 + 1.5; i < wide / 2 - 1; i += 2.2) { const [a, b] = at(i + (random() - 0.5) * 0.5, -(r + 0.5) * deep); spots.push([a, high, b, turn]); }
    }
    const [x, z] = at(0, -rows * deep - 0.7), top = start + rows * rise + 2.4;
    list.push(brick(wide + 1.6, top, 1.4, wall, x, top / 2, z, 0.4, turn));
    [-1, 1].forEach((k) => { const [a, b] = at(k * (wide / 2 + 0.9), -rows * deep / 2); list.push(brick(1.6, 3, rows * deep, wall, a, 1.5, b, 0.35, turn)); });
    return top;
  };
  const roof = (x, z, w, d, y, hex) => { stands.push(brick(w, 1.2, d, hex, x, y, z, 0.4), brick(w, 1.2, 1.4, '#ffffff', x, y - 0.5, z + d / 2, 0.3)); for (let a = -w / 2 + 3; a <= w / 2 - 2; a += (w - 6) / 4) stands.push(brick(0.8, y, 0.8, '#ffffff', x + a, y / 2, z - d / 2 + 1, 0.2)); };
  const boards = (z, texts) => texts.forEach((text, i) => { const wide = 96 / texts.length, x = 2 + (i + 0.5) * wide, on = i % 2 == 0, bg = on ? c1 : '#ffffff', board = sign(text, bg, pale(bg) ? '#2b2550' : '#ffffff', wide - 1, 2.1); stands.push(brick(wide - 0.4, 2.7, 0.8, bg, x, 1.35, z, 0.3)); board.position.set(x, 1.4, z + 0.42); root.add(board); });
  const far1 = (rows, tones, look, title) => {
    const top = stand(114, 32, 104, -Math.PI / 2, rows, tones, look), panel = sign(title, '#2b2550', '#ffd23f', 40, 8), x = 114 + rows * 3 + 1.4;
    stands.push(brick(1.6, 11, 43, '#ffffff', x + 1.1, top + 5, 32, 0.5), brick(1, 5, 1.4, '#ffffff', x + 1.1, top - 1, 16, 0.2), brick(1, 5, 1.4, '#ffffff', x + 1.1, top - 1, 48, 0.2));
    panel.position.set(x + 0.2, top + 5, 32);
    panel.rotation.y = -Math.PI / 2;
    root.add(panel);
    ['REVANCHA FC', 'SODA IRIS', '', 'FERRETERÍA TITO', 'REVANCHA FC'].forEach((text, i) => { const bg = i == 2 ? '#2b2550' : i % 2 ? '#ffffff' : c1, board = sign(text, bg, pale(bg) ? '#2b2550' : '#ffffff', 19, 2.3), z = -8 + i * 20; stands.push(brick(0.8, 2.9, 19.6, bg, 112.6, 1.45, z, 0.3)); board.position.set(112.15, 1.5, z); board.rotation.y = -Math.PI / 2; root.add(board); });
  };
  const row = (n, from, to, z, make) => { for (let i = 0; i < n; i++) make(lerp(from, to, n > 1 ? i / (n - 1) : 0.5) + (random() - 0.5) * 3, z + (random() - 0.5) * 3, i); };
  const WALLS = ['#fff1da', '#ffd98a', '#ff9f8a', '#9fd8ff', '#ffffff', '#b8e6b0'], ROOFS = ['#ff6a4c', '#3f8cff', '#7a5cff', '#2fae8a'];

  if (id == 'potrero') {
    row(11, -52, 152, -30, (x, z, i) => house(scenery, x, z, WALLS[i % 6], ROOFS[i % 4], 1.25 + random() * 0.25));
    row(9, -44, 144, -50, (x, z, i) => (i % 3 == 1 ? tree(scenery, x, z, 1.9, pick(TREES)) : house(scenery, x, z, pick(WALLS), pick(ROOFS), 1.6)));
    [[-42, 2, 1.57], [-44, 26, 1.57], [-42, 52, 1.57], [142, 4, -1.57], [144, 30, -1.57], [142, 56, -1.57]].forEach(([x, z, turn], i) => house(scenery, x, z, WALLS[(i + 2) % 6], ROOFS[i % 4], 1.3, turn));
    for (let i = 0; i < 25; i++) { const x = -10 + i * 5, tall = i % 7 == 3 ? 0 : 2.6; if (tall) stands.push(brick(4.9, tall, 1.3, ['#e8765a', '#f0906a'][i % 2], x, tall / 2, -11, 0.2)); }
    [['ACÁ NACIÓ TODO', 14, 26], ['EL BARRIO NO SE RINDE', 82, 32]].forEach(([text, x, w]) => { stands.push(brick(w + 1, 4.6, 1.6, '#ffffff', x, 2.3, -11.2, 0.35)); const mural = sign(text, x < 50 ? c1 : '#3f8cff', '#ffffff', w, 3.6); mural.position.set(x, 2.3, -10.36); root.add(mural); });
    [[-16, 6], [-17, 58], [48, -17], [92, -18]].forEach(([x, z], i) => tree(scenery, x, z, 1.25 + (i % 3) * 0.2, TREES[i % 4]));
    [[-9, 8], [-9, 11.4]].forEach(([x, z], i) => stands.push(brick(3, 3, 3, '#f0a040', x, 1.5, z, 0.25, i * 0.2), brick(3.2, 0.5, 3.2, '#b8642c', x, 2.7, z, 0.15, i * 0.2)));
    for (let i = 0; i < 44; i++) far.push([3 + random() * 94, 0, -6.4 - random() * 2, 0]);
    far1(4, ['#e2b27a', '#d19a5c'], { rise: 1.7, wall: '#b8642c' }, 'EL POTRERO');
    for (let i = 0; i < 18; i++) hind.push([-7 - random() * 4, 0, 6 + random() * 52, 1.57]);
    for (let i = 0; i < 20; i++) close.push([4 + random() * 92, 0, 70 + random() * 3, Math.PI]);
  }
  if (id == 'barrio') {
    const top = stand(50, -9, 74, 0, 4, [seat[0], seat[1]]); roof(50, -17, 78, 13, top + 7, c1);
    far1(6, seat, { rise: 1.9, wall: '#ffc93c' }, 'LA CANCHITA'); stand(-12, 32, 44, Math.PI / 2, 3, ['#ffc93c', '#ffffff']);
    stand(50, 73, 60, Math.PI, 3, seat, { list: front, spots: close });
    boards(-6.4, ['LA CANCHITA', 'BUFFET', 'VAMOS CARAJO', 'PANADERÍA SOL']);
    row(9, -48, 148, -44, (x, z, i) => block(scenery, x, z, 16 + random() * 5, 20 + (i * 7) % 4 * 7, 13, WALLS[i % 6], night, random));
    [[-46, 0], [-46, 28], [-46, 58], [146, 0], [146, 28], [146, 58]].forEach(([x, z], i) => block(scenery, x, z, 15, 17 + (i % 3) * 6, 15, WALLS[(i + 3) % 6], night, random));
    [[-4, -14], [104, -14], [-26, -20], [126, -20], [-28, 70], [128, 72]].forEach(([x, z], i) => tree(scenery, x, z, 1.5, TREES[i % 4]));
  }
  if (id == 'municipal' || id == 'caja') {
    const big = id == 'caja', rows = big ? 9 : 6, side = big ? 8 : 4, tones = big ? [c1, c1, seat[1]] : ['#ff9f6a', '#ffffff', '#ff9f6a'], wall = big ? '#ffc93c' : '#7a5cff';
    const top = stand(50, -9, 104, 0, rows, tones, { rise: big ? 2.6 : 2, wall }); stand(-12, 32, 66, Math.PI / 2, side, tones, { rise: big ? 2.6 : 2, wall }); far1(big ? 10 : 8, tones, { rise: big ? 2.5 : 2.1, wall }, big ? 'LA CAJA' : 'MUNICIPAL'); stand(50, 73, 100, Math.PI, big ? 6 : 4, tones, { list: front, spots: close, wall });
    boards(-6.4, big ? ['PUERTO NUEVO', 'LA CAJA', 'SODA IRIS', 'REVANCHA FC'] : ['MUNICIPAL', 'SODA IRIS', 'FERRETERÍA TITO', 'RADIO 9']);
    if (big) { roof(50, -30, 112, 14, top + 8, '#3f8cff'); row(12, -56, 156, -52, (x, z, i) => { for (let k = 0; k < 1 + (i % 3); k++) scenery.push(brick(15, 6, 7, ['#ff6a4c', '#3f8cff', '#2fc477', '#ffc93c', '#7a5cff'][(i + k) % 5], x, 3 + k * 6.1, z, 0.35)); }); }
    else { roof(50, -21, 60, 16, top + 7, c1); row(11, -50, 150, -48, (x, z, i) => (i % 3 == 2 ? tree(scenery, x, z, 2.2, pick(TREES)) : block(scenery, x, z, 15, 15 + (i % 4) * 7, 12, WALLS[i % 6], true, random))); }
    [[-18, -20], [118, -20], [-20, 82], [120, 82]].forEach(([x, z], i) => lamp(i < 2 ? stands : front, x, z, big ? 36 : 28));
  }
  if (id == 'tambor' || id == 'coloso') {
    const giant = id == 'coloso', rows = giant ? 11 : 8, tones = giant ? [c1, c1, '#ffc93c'] : ['#2fc4b2', '#ffffff', '#2fc4b2'], wall = giant ? '#ffc93c' : '#ff7a5a', look = { rise: giant ? 2.9 : 2.5, wall };
    const top = stand(50, -9, 86, 0, rows, tones, look); stand(-13, 32, 46, Math.PI / 2, rows, tones, look); far1(rows + 1, tones, look, giant ? 'EL COLOSO' : 'EL TAMBOR'); stand(50, 73, 86, Math.PI, rows - 3, tones, { ...look, list: front, spots: close });
    [[-2.5, -1.5, 0.785]].forEach(([x, z, turn]) => stand(x - Math.sin(turn) * 7, z - Math.cos(turn) * 7, 23, turn, rows, tones, look));
    boards(-6.4, giant ? ['EL COLOSO', 'LA FINAL', 'REVANCHA FC', 'EL COLOSO'] : ['EL TAMBOR', 'RADIO 9', 'SODA IRIS', 'EL TAMBOR']);
    const screen = sign(giant ? 'EL COLOSO' : 'EL TAMBOR', '#2b2550', '#ffd23f', 34, 9); stands.push(brick(37, 12, 2, '#ffffff', 50, top + 8, -10 - rows * 3, 0.5)); screen.position.set(50, top + 8, -8.9 - rows * 3); root.add(screen);
    if (!giant) [[-40, -40], [140, -44]].forEach(([x, z]) => { for (let k = 0; k < 7; k++) scenery.push(tint(new T.CylinderGeometry(5.4 - k * 0.3, 5.6 - k * 0.3, 7, 14).translate(x, 3.5 + k * 7, z), k % 2 ? '#ffffff' : '#ff7a5a')); });
    [[-14, -14], [114, -14], [-20, 80], [120, 80]].forEach(([x, z], i) => lamp(i < 2 ? stands : front, x, z, giant ? 46 : 40));
    row(8, -56, 156, -56, (x, z, i) => (i % 2 ? tree(scenery, x, z, 2, pick(TREES)) : block(scenery, x, z, 16, 24 + (i % 3) * 8, 13, WALLS[i % 6], true, random)));
  }
  [[-1.2, -1.2], [W + 1.2, -1.2], [-1.2, H + 1.2], [W + 1.2, H + 1.2]].forEach(([x, z], i) => stands.push(brick(0.26, 3.6, 0.26, '#ffffff', x, 1.8, z, 0.08), brick(1.7, 1.1, 0.16, i % 2 ? c1 : c2 && c2 != c1 ? c2 : '#ffc93c', x + 0.95, 3, z, 0.07)));

  root.add(solid(stands), solid(scenery));
  if (front.length) near.add(solid(front));
  if (back.length) rear.add(solid(back));
  const isles = [[-120, 8, -96, 4], [20, 24, -170, 5], [196, 14, -110, 4], [-130, -8, 60, 4], [214, -4, 70, 4], [120, 34, -190, 3]].map(([x, y, z, n], i) => {
    const parts = [];
    for (let a = 0; a < n; a++) for (let b = 0; b < 3; b++) { const px = (a - (n - 1) / 2) * 9, pz = (b - 1) * 9; parts.push(brick(8.9, 3, 8.9, place.tiles[(a + b) % 2], px, -1.5, pz, 0.35), brick(8.7, 7, 8.7, place.soil[0], px, -6.4, pz, 0.7)); if ((a + b) % 2) parts.push(brick(7, 6, 7, place.soil[1], px, -12.6, pz, 0.7)); }
    i % 2 ? house(parts, -4, 0, WALLS[i], ROOFS[i % 4], 1.6) : tree(parts, -7, 0, 2, TREES[i % 4]); tree(parts, 10, 3, 1.7, TREES[(i + 1) % 4]);
    const mesh = solid(parts, { cast: false }); mesh.position.set(x, y, z); mesh.userData = { y, i }; root.add(mesh); return mesh;
  });
  const puff = mergeGeometries([[3.4, 0, 0, 1.5, 0.95], [2.6, -4.6, -0.6, 1.3, 0.85], [2.8, 4.8, -0.5, 1.4, 0.85], [2.1, 1.8, 1.8, 1.2, 1]].map(([r, x, y, a, b]) => ball(r, '#ffffff', x, y, 0, a, b, 1))), fluff = new T.MeshStandardMaterial({ color: night ? '#aeb6ea' : '#ffffff', emissive: place.sky[1], emissiveIntensity: night ? 0.25 : 0.4, roughness: 1 });
  const clouds = [[-90, 74, -190, 5], [60, 96, -230, 6], [170, 66, -170, 4.6], [-170, 40, -60, 4], [250, 44, -30, 4.4], [-60, -34, 150, 5], [150, -36, 140, 5], [-110, -24, 10, 4], [214, -30, 20, 4]].map(([x, y, z, s]) => { const mesh = new T.Mesh(puff, fluff); mesh.position.set(x, y, z); mesh.scale.setScalar(s); mesh.userData.x = x; root.add(mesh); return mesh; });

  const limit = quality ? 1300 : 750, total = far.length + close.length + hind.length, share = Math.min(clamp(0.2 + fans * 0.8, 0.15, 0.94), limit / Math.max(1, total)), shapes = fanShapes(), hues = [c1, c1, c1, seat[1], c2 || '#ffc93c', '#ffc93c'], crowds = [];
  const settle = (spots, parent) => { const parts = new Map(); spots.filter(() => random() < share).forEach((spot) => { const key = Math.floor((Math.atan2(spot[2] - 32, spot[0] - 50) / 6.2832 + 0.5) * 8); parts.set(key, [...(parts.get(key) || []), spot]); }); parts.forEach((list) => { const group = crowd(list, shapes, uniforms, hues, random); group.uniforms = uniforms; parent.add(group); crowds.push(group); }); };
  settle(far, root); settle(close, near); settle(hind, rear);
  const goals = [goal(0), goal(1)];
  root.add(...goals);
  const wind = (now) => { beat(now); if (calm) return; isles.forEach((mesh) => { mesh.position.y = mesh.userData.y + Math.sin(now * 0.5 + mesh.userData.i * 1.7) * 1.6; }); clouds.forEach((mesh, i) => { mesh.position.x = mesh.userData.x + Math.sin(now * 0.05 + i) * 16; }); goals.forEach(({ wave }, i) => { if (wave.power.value > 2.3 && !goals[i].shook) { goals[i].shook = true; ripple(i ? W : 0, 32, 0.8); } else if (wave.power.value < 1) goals[i].shook = false; }); };
  return { root, near, rear, crowds, flags: [], goals, place, night, field, movers: [], flock: null, pecking: null, trees: { wind, visible: true } };
}
