import * as T from 'three';
import { Builder, KIND, clay, canvasTexture, seeded, lerp, calm, sectorOf } from './core.js';
import { foliage } from './matter.js';

export const WALLS = ['#c4695a', '#cfa350', '#4f8f88', '#d6c8ac', '#6d85b4', '#c98a9c', '#91a872', '#a8573f', '#d9d2c3', '#9c4a36'];
const LETTER = '"Archivo", "Arial Narrow", sans-serif';

export const sign = (text, background, ink, w, h, options = {}) => {
  const wide = options.sharp || 512, material = new T.MeshStandardMaterial({ roughness: 0.6, map: canvasTexture(wide, Math.round((wide * h) / w), (ctx, cw, ch) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, cw, ch);
    if (options.frame) { ctx.strokeStyle = options.frame; ctx.lineWidth = ch * 0.07; ctx.strokeRect(ch * 0.08, ch * 0.08, cw - ch * 0.16, ch * 0.84); }
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let size = ch * 0.74;
    do { ctx.font = `${options.lean ? 'italic ' : ''}800 ${size}px ${LETTER}`; size *= 0.94; } while (ctx.measureText(text).width > cw * 0.88);
    if (options.shadow) { ctx.fillStyle = options.shadow; ctx.fillText(text, cw / 2 + size * 0.05, ch * 0.54 + size * 0.05); ctx.fillStyle = ink; }
    ctx.fillText(text, cw / 2, ch * 0.54);
    if (options.worn) { const random = seeded(text.length); ctx.globalAlpha = 0.12; ctx.fillStyle = '#3a2a20'; for (let i = 0; i < 60; i++) ctx.fillRect(random() * cw, random() * ch, random() * 30, random() * 3 + 1); }
  }) });
  if (options.lit) { material.emissive = new T.Color('#ffffff'); material.emissiveMap = material.map; material.emissiveIntensity = options.lit; }
  return new T.Mesh(new T.PlaneGeometry(w, h), material);
};

const placer = (x, z, turn) => { const c = Math.cos(turn), s = Math.sin(turn); return (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c]; };

const BLOOM = new Set(['#9a78c9', '#7a5fa8']);
export function tree(build, x, z, size, green, random) {
  build.grove.push([x, z, size * (3.7 + random() * 0.8), (random() * 3) | 0, random() < 0.5 ? -1 : 1, BLOOM.has(green) ? 1 : 0]);
}
export const bush = (build, x, z, size, random) => build.grove.push([x, z, size, 3, random() < 0.5 ? -1 : 1, 0]);

export function grove(list, tone) {
  const shape = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0), geometry = new T.InstancedBufferGeometry(), spots = [], looks = [];
  geometry.index = shape.index;
  geometry.attributes.position = shape.attributes.position;
  geometry.attributes.uv = shape.attributes.uv;
  list.forEach(([x, z, size, kind, flip, bloom]) => { spots.push(x, z, size); looks.push(kind, flip, bloom); });
  geometry.setAttribute('aSpot', new T.InstancedBufferAttribute(new Float32Array(spots), 3));
  geometry.setAttribute('aLook', new T.InstancedBufferAttribute(new Float32Array(looks), 3));
  geometry.instanceCount = list.length;
  const uniforms = { uLeaves: foliage, uTone: { value: new T.Color(...tone) }, uWind: { value: 0 } };
  const plant = (material) => {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSpot, aLook; uniform float uWind; varying vec2 vLeaf; varying vec3 vLook;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]) + 1e-5); float sway = sin(uWind * 1.3 + aSpot.x) * 0.012 * position.y * position.y;
          transformed = vec3(aSpot.x, -0.12, aSpot.y) + right * (position.x + sway) * aSpot.z + vec3(0.0, position.y * aSpot.z, 0.0); vLook = aLook; vLeaf = vec2((aLook.x + 0.5 + (uv.x - 0.5) * aLook.y * 0.99) / 4.0, uv.y);`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uLeaves; uniform vec3 uTone; varying vec2 vLeaf; varying vec3 vLook;')
        .replace('#include <map_fragment>', `vec4 leaf = texture2D(uLeaves, vLeaf); if (leaf.a < 0.42) discard;
          float green = clamp((leaf.g - max(leaf.r, leaf.b)) * 14.0, 0.0, 1.0); leaf.rgb = mix(leaf.rgb, dot(leaf.rgb, vec3(0.3, 0.6, 0.1)) * vec3(1.35, 0.85, 1.95), vLook.z * green); diffuseColor = vec4(leaf.rgb * uTone, 1.0);`);
    };
    return material;
  };
  const mesh = new T.Mesh(geometry, plant(new T.MeshBasicMaterial()));
  mesh.customDepthMaterial = plant(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }));
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.wind = (now) => { uniforms.uWind.value = calm ? 0 : now; };
  return mesh;
}

export function house(build, x, z, w, h, d, color, random, turn = 0, lit = 0.4) {
  const at = placer(x, z, turn), part = (dx, y, dz, pw, ph, pd, tone, tilt = 0) => { const [px, pz] = at(dx, dz); build.box(px, y, pz, pw, ph, pd, tone, turn, tilt); };
  const front = d / 2, trim = random() < 0.6 ? '#f6ecd8' : '#d8c3a0', pitched = h < 8 && random() < 0.42, tall = h > 7.4, frame = ['#2f5d50', '#7a3b2a', '#3a4c78', '#5b4030'][(random() * 4) | 0];
  part(0, h / 2, 0, w, h, d, color);
  part(0, 0.55, front + 0.06, w, 1.1, 0.2, '#8c6a58');
  if (pitched) {
    const run = d * 0.62;
    part(0, h + run * 0.24, front - run * 0.42, w + 0.9, 0.4, run * 1.12, '#b5553a', 0.52);
    part(0, h + run * 0.24, -front + run * 0.42, w + 0.9, 0.4, run * 1.12, '#a94c34', -0.52);
    for (let i = 0; i <= Math.floor(w / 0.8); i++) part(-w / 2 + i * 0.8, h + run * 0.24 + 0.24, front - run * 0.42, 0.24, 0.2, run * 1.12, '#c8674a', 0.52);
    const [cx, cz] = at(w * 0.28, 0);
    build.box(cx, h + 2.6, cz, 0.9, 2.6, 0.9, '#c9826a').box(cx, h + 4, cz, 1.2, 0.3, 1.2, '#8c5a48');
  } else {
    part(0, h + 0.35, front - 0.15, w + 0.3, 0.9, 0.5, color);
    part(0, h - 0.15, front + 0.12, w + 0.3, 0.26, 0.5, trim);
    part(0, h + 0.85, front - 0.1, w + 0.5, 0.24, 0.8, trim);
  }
  const door = (random() - 0.5) * w * 0.36, glass = () => (random() < lit ? '#ffd27a' : '#3c5468');
  part(door, 1.9, front + 0.05, 2.1, 3.8, 0.22, trim);
  part(door, 1.75, front + 0.14, 1.6, 3.4, 0.2, frame);
  part(door, 3.15, front + 0.2, 1.3, 0.5, 0.16, glass());
  part(door, 0.12, front + 0.6, 2.2, 0.26, 1, '#b9ada0');
  const pane = (wx, y, big) => {
    part(wx, y, front + 0.04, 1.9, big, 0.2, trim);
    part(wx, y, front + 0.12, 1.4, big - 0.5, 0.18, glass());
    part(wx, y, front + 0.2, 0.1, big - 0.5, 0.14, trim);
    [-1, 1].forEach((k) => part(wx + k * 1.22, y, front + 0.12, 0.7, big - 0.2, 0.16, frame));
    part(wx, y - big / 2 - 0.1, front + 0.26, 2.2, 0.2, 0.5, trim);
  };
  [-1, 1].forEach((side) => { const wx = door + side * Math.max(3, w * 0.3); if (Math.abs(wx) < w / 2 - 1.5) { pane(wx, 2.7, 2.3); if (random() < 0.5) { const [px, pz] = at(wx, front + 0.55); for (let i = -2; i < 3; i++) build.ball(px + i * 0.35, 1.75, pz, 0.24, ['#e2435a', '#ffb52e', '#5a9c44'][(random() * 3) | 0], 1, 6); } } });
  if (tall) {
    [-0.27, 0.27].forEach((k) => pane(w * k, h - 2.6, 2.4));
    part(0, h - 4.05, front + 0.75, w * 0.86, 0.22, 1.6, trim);
    part(0, h - 2.95, front + 1.5, w * 0.86, 0.1, 0.1, '#2d2a30');
    for (let i = 0; i <= 14; i++) part((i / 14 - 0.5) * w * 0.86, h - 3.5, front + 1.5, 0.07, 1.1, 0.07, '#2d2a30');
  } else if (random() < 0.4) for (let i = 0; i < 6; i++) part(door + (i - 2.5) * 0.52, 4.25, front + 0.85, 0.52, 0.12, 1.9, i % 2 ? '#f8f1e2' : frame, 0.32);
  if (!pitched) {
    if (random() < 0.65) {
      const [tx, tz] = at((random() - 0.5) * w * 0.5, -d * 0.1);
      build.box(tx, h + 0.9, tz, 1.9, 1.6, 1.9, '#cdbda2');
      build.tube(tx, h + 2.8, tz, 0.95, 0.95, 2.2, random() < 0.5 ? '#3f72ad' : '#e5dcc6', 14);
      build.tube(tx, h + 4.05, tz, 0.35, 0.95, 0.4, '#5f6b78', 14);
    }
    if (random() < 0.5) {
      const y = h + 2.6, a = at(-w * 0.4, d * 0.15), b = at(w * 0.4, d * 0.15);
      [a, b].forEach(([px, pz]) => build.tube(px, h + 1.4, pz, 0.06, 0.06, 2.8, '#6b5a4c', 5));
      for (let i = 0; i < 6; i++) { const t = (i + 0.8) / 7; part(lerp(-w * 0.4, w * 0.4, t), y - 0.55, d * 0.15, 0.9, 1.1 + random() * 0.4, 0.06, ['#ffffff', '#e8574c', '#5b8fd6', '#ffd257', '#f3e3c8'][(random() * 5) | 0], (random() - 0.5) * 0.3); }
      part(0, y, d * 0.15, w * 0.8, 0.04, 0.04, '#3b3238');
    }
  }
}

const facades = new Map();
const facade = (tone, night) => {
  const key = tone + night;
  if (!facades.has(key)) facades.set(key, [0, 1].map((glow) => {
    const random = seeded(tone.charCodeAt(1) * 31 + tone.charCodeAt(3));
    const map = canvasTexture(256, 256, (ctx) => {
      ctx.fillStyle = glow ? '#000000' : '#ffffff';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const x = i * 64, y = j * 64, on = random() < (night ? 0.42 : 0.08), warm = random() < 0.75 ? '#ffcb74' : '#cfe4ff';
        if (glow) { if (on) { ctx.fillStyle = warm; ctx.fillRect(x + 14, y + 14, 36, 34); } random(); continue; }
        ctx.fillStyle = '#cfc6ba';
        ctx.fillRect(x + 10, y + 10, 44, 42);
        ctx.fillStyle = on ? warm : ['#54708a', '#465f78', '#6d8aa0'][(random() * 3) | 0];
        ctx.fillRect(x + 14, y + 14, 36, 34);
        ctx.fillStyle = 'rgba(255,255,255,.22)';
        ctx.beginPath(); ctx.moveTo(x + 14, y + 40); ctx.lineTo(x + 40, y + 14); ctx.lineTo(x + 50, y + 14); ctx.lineTo(x + 16, y + 48); ctx.fill();
        ctx.fillStyle = '#e9e2d6';
        ctx.fillRect(x + 31, y + 14, 2, 34);
        ctx.fillStyle = 'rgba(40,28,30,.32)';
        ctx.fillRect(x + 8, y + 52, 48, 4);
        ctx.fillRect(x, y + 62, 64, 2);
      }
    }, true);
    return map;
  }));
  return facades.get(key);
};
export const dropFacades = () => { facades.forEach((pair) => pair.forEach((map) => map.dispose())); facades.clear(); };

export class Blocks {
  constructor(night) { this.night = night; this.lots = new Map(); }

  tower(x, z, w, h, d, tone, turn = 0) {
    if (!this.lots.has(tone)) this.lots.set(tone, []);
    const geometry = new T.BoxGeometry(w, h, d), { uv, normal } = geometry.attributes, floor = 3.6;
    for (let i = 0; i < uv.count; i++) {
      const wide = Math.abs(normal.getX(i)) > 0.5 ? d : w, flat = Math.abs(normal.getY(i)) > 0.5;
      uv.setXY(i, flat ? 0.01 : (uv.getX(i) * Math.max(1, Math.round(wide / floor))) / 4, flat ? 0.01 : (uv.getY(i) * Math.max(1, Math.round(h / floor))) / 4);
    }
    geometry.applyMatrix4(new T.Matrix4().makeRotationY(turn).setPosition(x, h / 2, z));
    this.lots.get(tone).push(geometry);
    return this;
  }

  meshes() {
    return [...this.lots].map(([tone, list]) => {
      const out = { position: [], normal: [], uv: [], index: [] };
      list.forEach((geometry) => {
        const base = out.position.length / 3;
        ['position', 'normal', 'uv'].forEach((name) => { for (const v of geometry.attributes[name].array) out[name].push(v); });
        for (const at of geometry.index.array) out.index.push(at + base);
        geometry.dispose();
      });
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(out.position, 3));
      geometry.setAttribute('normal', new T.Float32BufferAttribute(out.normal, 3));
      geometry.setAttribute('uv', new T.Float32BufferAttribute(out.uv, 2));
      geometry.setIndex(out.index);
      geometry.setAttribute('aKind', new T.Float32BufferAttribute(new Float32Array(out.position.length / 3).fill(KIND.plaster), 1));
      const [map, glow] = facade(tone, this.night), material = clay({ color: tone, map: map.clone(), glow: 0, real: true });
      if (this.night) { material.emissive = new T.Color('#ffffff'); material.emissiveMap = glow.clone(); material.emissiveIntensity = 0.95; }
      const mesh = new T.Mesh(geometry, material);
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    });
  }
}

export function flats(blocks, build, x, z, w, h, d, tone, random, turn = 0) {
  const at = placer(x, z, turn), floors = Math.floor(h / 3.6), part = (dx, y, dz, pw, ph, pd, color) => { const [px, pz] = at(dx, dz); build.slab(px, y, pz, pw, ph, pd, color, turn); };
  blocks.tower(x, z, w, h, d, tone, turn);
  part(0, h + 0.4, 0, w + 0.5, 0.8, d + 0.5, '#d9cfc0');
  part(0, 2.05, d / 2 + 0.4, w + 0.1, 0.3, 1.2, '#b8a898');
  part(0, 1, d / 2 + 0.06, w - 0.4, 2, 0.16, '#4a5a66');
  const bays = random() < 0.5 ? [-0.25, 0.25] : [0];
  for (let f = 1; f < floors; f++) bays.forEach((k) => {
    const wide = bays.length > 1 ? w * 0.36 : w * 0.6, y = f * 3.6;
    part(w * k, y + 0.05, d / 2 + 0.75, wide, 0.2, 1.5, '#e6dccb');
    part(w * k, y + 0.62, d / 2 + 1.46, wide, 0.95, 0.09, f % 2 ? '#f0e8da' : '#c8d4d6');
    if (random() < 0.3) part(w * k + (random() - 0.5) * wide * 0.6, y + 0.7, d / 2 + 0.6, 0.9, 1.1, 0.7, ['#5a9c44', '#4d8a3c', '#d8574a'][(random() * 3) | 0]);
  });
  part(w * 0.2, h + 2, 0, w * 0.3, 2.6, d * 0.4, '#c9bba6');
  const [tx, tz] = at(-w * 0.22, 0);
  build.tube(tx, h + 2.2, tz, 1.2, 1.2, 2.8, '#d8d2c4', 12);
}

const CARS = ['#8c2a22', '#d8d6d0', '#2b4a73', '#b89a4a', '#3a5a4c', '#1b1c22', '#8b929a', '#a7a9a6', '#5d7f8e'];
function carBody(kind) {
  const build = new Builder(), long = kind == 'van' ? 2.7 : 2.35, white = '#ffffff';
  const plain = build.add.bind(build);
  build.add = (geometry, x, y, z, color, ...turns) => { build.as = color == '#243240' ? KIND.glass : color == white ? KIND.paint : KIND.metal; return plain(geometry, x, y, z, color, ...turns); };
  build.box(0, 0.98, 0, long * 2, 0.86, 2.15, white);
  if (kind == 'round') { build.box(-0.15, 1.78, 0, 2.9, 1.1, 1.8, white).box(-0.15, 1.8, 0, 3, 0.74, 1.62, '#243240').box(-0.15, 1.8, 0, 2.3, 0.76, 1.86, '#243240').box(-0.2, 1.8, 0, 0.16, 0.86, 1.9, white).box(-0.15, 2.28, 0, 2.6, 0.2, 1.74, white); }
  else if (kind == 'van') { build.box(-0.35, 2.05, 0, 4.5, 1.7, 2.05, white).box(1.75, 2.15, 0, 0.7, 0.95, 1.9, '#243240', 0, 0, 0.18).box(0.9, 2.2, 0, 1.1, 0.8, 2.12, '#243240'); }
  else if (kind == 'pickup') { build.box(0.35, 1.85, 0, 1.9, 1.1, 1.95, white).box(0.35, 1.9, 0, 2, 0.68, 1.72, '#243240').box(0.35, 1.9, 0, 1.5, 0.7, 2.02, '#243240').box(-1.55, 1.3, 0, 1.5, 0.4, 1.75, '#2a2a2e'); }
  else { build.box(-0.3, 1.74, 0, 2.7, 0.95, 1.84, white).box(-0.3, 1.76, 0, 2.86, 0.62, 1.62, '#243240').box(-0.3, 1.76, 0, 2.2, 0.64, 1.9, '#243240').box(-0.3, 1.76, 0, 0.14, 0.7, 1.92, white).box(-0.3, 2.2, 0, 2.3, 0.16, 1.74, white); }
  [-1, 1].forEach((side) => {
    [long * 0.62, -long * 0.62].forEach((wx) => { build.add(new T.CylinderGeometry(0.52, 0.52, 0.42, 16), wx, 0.52, side * 0.92, '#1c1b20', 0, Math.PI / 2); build.add(new T.CylinderGeometry(0.27, 0.27, 0.46, 10), wx, 0.52, side * 0.93, '#c9ccd2', 0, Math.PI / 2); });
    build.slab(long + 0.03, 1.08, side * 0.72, 0.1, 0.3, 0.42, '#fff3cf').slab(-long - 0.03, 1.08, side * 0.72, 0.1, 0.26, 0.4, '#d8362c').slab(0.1, 1.12, side * 1.09, 0.34, 0.07, 0.05, '#8a8d94');
  });
  build.box(long, 0.68, 0, 0.24, 0.26, 2.2, '#8f949c').box(-long, 0.68, 0, 0.24, 0.26, 2.2, '#8f949c');
  return build.mesh({ rough: 0.36 });
}

export function cars(spots) {
  const group = new T.Group(), kinds = ['sedan', 'round', 'van', 'pickup'], matrix = new T.Matrix4(), color = new T.Color();
  kinds.forEach((kind, k) => {
    const all = spots.filter((_, i) => [0, 1, 0, 3, 1, 2][i % 6] == k), body = all.length && carBody(kind);
    for (let part = 0; part < 8; part++) {
      const mine = all.map((spot, i) => [...spot.slice(0, 3), spot[3] || CARS[(i * 5 + k * 2) % CARS.length]]).filter(([x, z]) => sectorOf(x, z, 8) == part);
      if (!mine.length) continue;
      const many = new T.InstancedMesh(body.geometry, body.material, mine.length);
      mine.forEach(([x, z, turn, tone], i) => { many.setMatrixAt(i, matrix.makeRotationY(turn).setPosition(x, 0.02, z)); many.setColorAt(i, color.set(tone)); });
      many.castShadow = many.receiveShadow = true;
      many.computeBoundingSphere();
      group.add(many);
    }
  });
  return group;
}

export function traffic(x0, x1, z, count) {
  const group = new T.Group(), list = [];
  for (let i = 0; i < count; i++) {
    const body = carBody(['round', 'sedan', 'van', 'pickup'][i % 4]);
    body.material.color.set(CARS[(i * 3 + 1) % CARS.length]);
    const way = i % 2 ? 1 : -1;
    body.position.set(lerp(x0, x1, (i + 0.4) / count), 0.05, z + way * 1.7);
    body.rotation.y = way > 0 ? 0 : Math.PI;
    group.add(body);
    list.push([body, way, 9 + (i % 3) * 2.5]);
  }
  group.drive = (dt) => { if (!calm) list.forEach(([body, way, speed]) => { body.position.x += way * speed * dt; if (body.position.x > x1) body.position.x = x0; if (body.position.x < x0) body.position.x = x1; }); };
  return group;
}

export function road(build, x, z, long, wide, turn = 0) {
  const at = placer(x, z, turn), part = (dx, y, dz, w, h, d, tone) => { const [px, pz] = at(dx, dz); build.slab(px, y, pz, w, h, d, tone, turn); };
  part(0, 0.0, 0, long, 0.1, wide, '#5d5d68');
  [-1, 1].forEach((side) => { part(0, 0.13, side * (wide / 2 + 1.1), long, 0.26, 2.2, '#bdb3a6'); part(0, 0.14, side * (wide / 2 + 0.1), long, 0.3, 0.26, '#e4dccd'); });
  for (let i = 0; i < long / 6; i++) part(-long / 2 + 3 + i * 6, 0.07, 0, 2.6, 0.02, 0.22, '#f4e6b8');
}

export function parking(build, x, z, columns, rows, random, full = 0.75) {
  const spots = [], wide = columns * 3.2, deep = rows * 9.4;
  build.slab(x, 0.0, z, wide + 5, 0.12, deep + 3, '#63636e');
  for (let r = 0; r < rows; r++) {
    const rz = z - deep / 2 + 4.7 + r * 9.4;
    for (let c = 0; c <= columns; c++) build.slab(x - wide / 2 + c * 3.2, 0.08, rz, 0.16, 0.03, 5.4, '#f1ead8');
    for (let c = 0; c < columns; c++) if (random() < full) spots.push([x - wide / 2 + 1.6 + c * 3.2, rz + (random() - 0.5) * 0.4, (random() < 0.5 ? 1 : -1) * (Math.PI / 2) + (random() - 0.5) * 0.06]);
  }
  return spots;
}

export function garage(build, root, x, z, turn = 0) {
  const at = placer(x, z, turn), part = (dx, y, dz, w, h, d, tone, tilt) => { const [px, pz] = at(dx, dz); build.box(px, y, pz, w, h, d, tone, turn, tilt); };
  part(0, 3.4, -1.5, 15, 6.8, 9, '#d9b46a');
  part(0, 1.2, 3.05, 15.05, 2.4, 0.16, '#3d6f8e');
  part(0, 7, 3, 15.6, 1, 0.9, '#8c4a34');
  part(-2.6, 2.5, 3.12, 7.8, 5, 0.2, '#2a2024');
  part(-2.6, 5.05, 3.25, 8.2, 0.5, 0.4, '#8f949c');
  for (let i = 0; i < 4; i++) part(-2.6, 4.7 - i * 0.24, 3.3, 7.8, 0.16, 0.14, i % 2 ? '#a9afb7' : '#c4c9d0');
  part(4.6, 1.9, 3.12, 1.9, 3.8, 0.22, '#7a3b2a');
  [[5.9, 0], [6.1, 0.74], [5.7, 1.48]].forEach(([dx, y]) => { const [px, pz] = at(dx + 1, 4.1); build.add(new T.TorusGeometry(0.72, 0.3, 8, 16), px, 0.32 + y, pz, '#25232a', 0, Math.PI / 2); });
  [[-7.6, 4.4], [-7, 5.2]].forEach(([dx, dz], i) => { const [px, pz] = at(dx, dz); build.tube(px, 0.9, pz, 0.55, 0.55, 1.8, i ? '#c5412f' : '#2f6fb8', 12); });
  const board = sign('TALLER EL TUERCA', '#fff3d6', '#b5341f', 9.6, 1.5, { shadow: '#ffc23c', worn: true }), [bx, bz] = at(-1.8, 3.5);
  board.position.set(bx, 7.05, bz);
  board.rotation.y = turn;
  root.add(board);
  const [cx, cz] = at(-2.6, 3.4);
  return [[cx, cz, turn - Math.PI / 2, '#e2483a']];
}

export function church(build, x, z, tone = '#f0e2c6') {
  build.box(x, 7, z, 13, 14, 20, tone).box(x, 14.8, z, 14, 1.4, 21, '#b5553a');
  build.box(x, 12, z + 10.4, 7, 24, 5, tone).box(x, 24.4, z + 10.4, 7.8, 0.8, 5.8, '#d8c39c');
  build.add(new T.SphereGeometry(3.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), x, 24.6, z + 10.4, '#4f8f8a');
  build.slab(x, 29, z + 10.4, 0.22, 3, 0.22, '#e8c65a').slab(x, 29.3, z + 10.4, 1.4, 0.22, 0.22, '#e8c65a');
  build.box(x, 3, z + 13, 2.8, 6, 0.4, '#6b3f2a').add(new T.CylinderGeometry(1.3, 1.3, 0.3, 20), x, 17, z + 13, '#fdf6e6', 0, Math.PI / 2);
}

export function crane(build, x, z, tone) {
  [[-4, -4], [4, -4], [-4, 4], [4, 4]].forEach(([dx, dz]) => build.box(x + dx, 14, z + dz, 1, 28, 1, tone));
  [8, 18, 27.5].forEach((y) => build.box(x, y, z - 4, 9, 0.8, 0.8, tone).box(x, y, z + 4, 9, 0.8, 0.8, tone));
  build.box(x, 29, z, 10, 2.4, 10, tone).box(x - 6, 32, z, 6, 4, 6, '#e8e2d2').box(x + 10, 34, z, 44, 1.6, 1.8, tone, 0, 0, 0.12).box(x + 1, 38, z, 1, 14, 1, tone, 0, 0, -0.2);
  build.slab(x + 24, 24, z, 0.12, 24, 0.12, '#2a2a34').box(x + 24, 11, z, 6, 3, 3, '#e2703a');
}

export function lamp(build, glows, x, z, turn) {
  build.tube(x, 4.2, z, 0.09, 0.16, 8.4, '#3c4048', 7);
  build.slab(x + Math.sin(turn), 8.3, z + Math.cos(turn), 0.14, 0.14, 2, '#3c4048', turn).slab(x + Math.sin(turn) * 1.9, 8.2, z + Math.cos(turn) * 1.9, 0.5, 0.2, 0.9, '#fff1c8', turn);
  glows.push([x + Math.sin(turn) * 1.9, 8, z + Math.cos(turn) * 1.9]);
}

export function birds() {
  const count = 9, geometry = new T.BufferGeometry(), seat = [];
  geometry.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.5, 0, 0, -0.4, 1.2, 0.1, -0.2, 0, 0, 0.5, -1.2, 0.1, -0.2, 0, 0, -0.4], 3));
  const uniforms = { time: { value: 0 } }, mesh = new T.InstancedMesh(geometry, new T.ShaderMaterial({ side: T.DoubleSide, uniforms, vertexShader: 'uniform float time; void main(){ vec3 p = position; float id = float(gl_InstanceID); p.y += abs(p.x) * sin(time * 7.0 + id * 1.7) * 0.5; float a = time * 0.09 + id * 0.05; vec3 at = vec3(50.0 + cos(a) * (62.0 + sin(id) * 5.0), 27.0 + sin(id * 2.3) * 3.0, -34.0 + sin(a) * 24.0 + cos(id * 1.4) * 4.0); float h = -a; p.xz = mat2(cos(h), sin(h), -sin(h), cos(h)) * p.xz; gl_Position = projectionMatrix * viewMatrix * vec4(p + at, 1.0); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.09, 0.08, 0.11, 1.0); }' }), count);
  mesh.frustumCulled = false;
  mesh.uniforms = uniforms;
  return mesh;
}

export function pigeons(random) {
  const body = new T.SphereGeometry(0.2, 8, 6).scale(0.8, 0.85, 1.7).translate(0, 0.32, 0).toNonIndexed(), head = new T.SphereGeometry(0.11, 6, 5).translate(0, 0.56, 0.27).toNonIndexed(), wings = [[0.1, 0.4, 0.2], [0.1, 0.4, -0.26], [0.95, 0.44, -0.12], [-0.1, 0.4, 0.2], [-0.95, 0.44, -0.12], [-0.1, 0.4, -0.26]];
  const geometry = new T.BufferGeometry(), count = 22, seats = new Float32Array(count * 4);
  geometry.setAttribute('position', new T.Float32BufferAttribute([...body.attributes.position.array, ...head.attributes.position.array, ...wings.flat()], 3));
  for (let i = 0; i < count; i++) { const flank = i < 13; seats.set(flank ? [58 + random() * 16, -3.4 - random() * 2.6, random() * 6.28, random()] : [20 + random() * 11, -3.4 - random() * 2.6, random() * 6.28, random()], i * 4); }
  geometry.setAttribute('aSeat', new T.InstancedBufferAttribute(seats, 4));
  const uniforms = { time: { value: 0 }, gone: { value: -1 } };
  const mesh = new T.InstancedMesh(geometry, new T.ShaderMaterial({
    side: T.DoubleSide, uniforms,
    vertexShader: `attribute vec4 aSeat; uniform float time, gone; varying float vShade;
      void main(){
        vec3 p = position; float id = aSeat.w, fly = max(gone - id * 0.5, 0.0), up = smoothstep(0.0, 0.25, fly), turn = aSeat.z + sin(time * 0.3 + id * 20.0) * 0.8 * (1.0 - up);
        float wing = step(0.5, abs(p.x)); p.x *= mix(1.0, mix(0.2, 1.0, up), wing); p.y += wing * sin(fly * 34.0 + id * 6.0) * 0.6 * up;
        float peck = (1.0 - up) * smoothstep(0.55, 1.0, sin(time * (2.0 + id) + id * 40.0)); if (p.z > 0.12 && wing < 0.5) { p.y -= peck * 0.34 * (p.z + 0.4); p.z += peck * 0.08; }
        turn = mix(turn, 3.14 + (id - 0.5) * 2.4, up); p.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p.xz;
        vec3 at = vec3(aSeat.x, 0.0, aSeat.y) + vec3(sin(turn) * 7.0, 5.2 + id * 2.5, cos(turn) * 7.0) * fly * vec3(1.0, 1.0, 1.0);
        vShade = 0.55 + 0.5 * smoothstep(0.1, 0.7, position.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(p + at, 1.0);
        if (fly > 9.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: `varying float vShade; void main(){ gl_FragColor = vec4(vec3(0.17, 0.175, 0.2) * vShade, 1.0);
      #include <colorspace_fragment>
      }`,
  }), count);
  mesh.frustumCulled = false;
  mesh.uniforms = uniforms;
  mesh.startle = () => { if (uniforms.gone.value < 0) uniforms.gone.value = 0; };
  mesh.live = (dt, now) => { uniforms.time.value = now; if (uniforms.gone.value >= 0) { uniforms.gone.value += dt; if (uniforms.gone.value > 40) uniforms.gone.value = -1; } };
  return mesh;
}
