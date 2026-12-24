import * as T from 'three';
import { W, H, G0, G1, BAR, Builder, toon, canvasTexture, seeded, clamp, lerp } from './core.js';
import { PLACES } from './places.js';

const EDGE = 9;
const HOUSES = ['#e8604c', '#f2b63d', '#3aa6a0', '#f3e3c3', '#5b7fd1', '#e88fb0', '#9ccf6a', '#f08a3c'];
const SIGNS = ['MATE COSIDO', 'FERRETERÍA TITO', 'PIZZA LA QUINTA', 'RADIO POTRERO', 'YERBA EL ABUELO', 'GASEOSA FÚLBO', 'KIOSCO 24', 'BOTINES PATADÓN'];

export const sky = (place) => {
  const material = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new T.Color(place.sky[0]) }, low: { value: new T.Color(place.sky[1]) }, glow: { value: new T.Color(place.sky[2]) }, sun: { value: new T.Vector3(-0.72, 0.16, -0.68).normalize() }, stars: { value: place.stars } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vDir; uniform vec3 top, low, glow, sun; uniform float stars;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      void main(){
        vec3 d = normalize(vDir); float h = clamp(d.y, 0.0, 1.0);
        vec3 c = mix(low, top, smoothstep(0.0, 0.55, h));
        float s = max(dot(d, sun), 0.0);
        c = mix(c, glow, smoothstep(0.86, 1.0, s) * 0.55);
        if (stars < 0.3) c = mix(c, glow, smoothstep(0.9965, 0.997, s));
        vec2 q = d.xz / (d.y + 0.18) * 2.4;
        float cloud = noise(q) * 0.6 + noise(q * 2.3) * 0.3 + noise(q * 5.0) * 0.1;
        c = mix(c, mix(glow, low, 0.35), step(0.58, cloud) * 0.5 * smoothstep(0.02, 0.16, h) * (1.0 - stars * 0.75));
        vec2 g = floor(d.xz / (d.y + 0.3) * 90.0);
        c += step(0.9972, hash(g)) * stars * smoothstep(0.1, 0.4, h) * 0.8;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(new T.SphereGeometry(420, 32, 18), material);
  mesh.renderOrder = -10;
  return mesh;
};

const lattice = new Float32Array(256 * 256);
{
  const random = seeded(77);
  for (let i = 0; i < lattice.length; i++) lattice[i] = random();
}
const valueNoise = (x, y) => {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx *= fx * (3 - 2 * fx);
  fy *= fy * (3 - 2 * fy);
  const a = (iy & 255) << 8, b = ((iy + 1) & 255) << 8, c = ix & 255, d = (ix + 1) & 255;
  return lerp(lerp(lattice[a + c], lattice[a + d], fx), lerp(lattice[b + c], lattice[b + d], fx), fy);
};

function pitchTexture(id, grass, scale) {
  const place = PLACES[id], spanX = W + EDGE * 2, spanY = H + EDGE * 2;
  const width = Math.round(spanX * scale), height = Math.round(spanY * scale);
  return canvasTexture(width, height, (ctx) => {
    const image = ctx.createImageData(width, height), pixels = image.data;
    const [g1, g2, d1] = [place.grass[0], place.grass[1], place.dirt].map((hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; });
    const wear = clamp(1.08 - grass, 0.02, 1);
    for (let py = 0; py < height; py++) {
      const y = py / scale - EDGE;
      for (let px = 0; px < width; px++) {
        const x = px / scale - EDGE;
        const big = valueNoise(x * 0.09 + 5, y * 0.09 + 9), mid = valueNoise(x * 0.34, y * 0.34), fine = valueNoise(x * 2.6, y * 2.6), grain = valueNoise(x * 7, y * 9);
        const mouth = Math.max(0, 1 - Math.hypot((Math.min(x, W - x) - 2) / 13, (y - 32) / 10)), middle = Math.max(0, 1 - Math.hypot((x - 50) / 15, (y - 32) / 11));
        const bare = big * 0.62 + mid * 0.25 + fine * 0.2 + (mouth * 0.6 + middle * 0.3) * (0.35 + wear * 0.6);
        const cut = lerp(1.28, 0.6, wear);
        const earth = clamp((bare - cut) * 9, 0, 1);
        const band = Math.floor((x + 100) / 10) % 2 ? g1 : g2;
        const light = 0.9 + mid * 0.1 + (grain - 0.5) * 0.16 + (fine - 0.5) * 0.1;
        const crumb = 0.9 + mid * 0.12 + (grain - 0.5) * 0.12;
        const rimmed = earth > 0.05 && earth < 0.6 ? 0.82 : 1;
        const i = (py * width + px) * 4;
        for (let k = 0; k < 3; k++) pixels[i + k] = lerp(band[k] * light, d1[k] * crumb, earth) * rimmed;
        pixels[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    if (place.stars > 0.3) {
      ctx.globalCompositeOperation = 'multiply';
      const pool = ctx.createRadialGradient(width / 2, height / 2, height * 0.2, width / 2, height / 2, width * 0.58);
      pool.addColorStop(0, '#ffffff');
      pool.addColorStop(0.55, '#d8dcf2');
      pool.addColorStop(1, '#6f74a8');
      ctx.fillStyle = pool;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.setTransform(scale, 0, 0, scale, EDGE * scale, EDGE * scale);
    ctx.strokeStyle = ctx.fillStyle = place.line;
    ctx.lineWidth = 0.42;
    if (id == 'potrero') ctx.setLineDash([2.6, 0.5, 1.4, 0.7]);
    ctx.strokeRect(0, 0, W, H);
    ctx.beginPath();
    ctx.moveTo(50, 0);
    ctx.lineTo(50, H);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(50, 32, 8.5, 0, 7);
    ctx.stroke();
    [0, 1].forEach((side) => {
      const x = side ? W : 0, k = side ? -1 : 1;
      ctx.strokeRect(side ? W - 16 : 0, 14, 16, 36);
      ctx.strokeRect(side ? W - 6 : 0, 23, 6, 18);
      ctx.beginPath();
      ctx.arc(x + k * 11, 32, 8.5, side ? Math.PI - 0.94 : -0.94, side ? Math.PI + 0.94 : 0.94);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + k * 11, 32, 0.45, 0, 7);
      ctx.fill();
      [0, H].forEach((y) => { ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 7); ctx.stroke(); });
    });
    ctx.beginPath();
    ctx.arc(50, 32, 0.5, 0, 7);
    ctx.fill();
  });
}

export function pitch(id, grass, scale) {
  const mesh = new T.Mesh(new T.PlaneGeometry(W + EDGE * 2, H + EDGE * 2), toon({ map: pitchTexture(id, grass, scale), rimPower: 0 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(50, 0, 32);
  mesh.receiveShadow = true;
  return mesh;
}

export function goal(side) {
  const group = new T.Group(), post = new Builder(), out = side ? 1 : -1, x = side ? W : 0, deep = 3.6, r = 0.2;
  [G0, G1].forEach((z) => {
    post.tube(x, BAR / 2, z, r, r, BAR, '#ffffff', 10);
    post.add(new T.CylinderGeometry(0.09, 0.09, Math.hypot(deep, BAR * 0.96), 6), x + (out * deep) / 2, BAR / 2, z, '#d9dce4', 0, 0, out * Math.atan2(deep, BAR * 0.96));
    post.tube(x + (out * deep) / 2, 0.08, z, 0.08, 0.08, deep, '#d9dce4', 6, 0, Math.PI / 2);
  });
  post.add(new T.CylinderGeometry(r, r, G1 - G0 + r * 2, 10), x, BAR, 32, '#ffffff', 0, Math.PI / 2);
  post.add(new T.CylinderGeometry(0.08, 0.08, G1 - G0, 6), x + out * deep, 0.08, 32, '#d9dce4', 0, Math.PI / 2);
  const frame = post.mesh();
  const points = [], rows = 9, columns = 16;
  const at = (u, v) => [x + out * deep * v, BAR * (1 - v), lerp(G0, G1, u)];
  for (let i = 0; i <= columns; i++) for (let j = 0; j < rows; j++) points.push(...at(i / columns, j / rows), ...at(i / columns, (j + 1) / rows));
  for (let j = 0; j <= rows; j++) for (let i = 0; i < columns; i++) points.push(...at(i / columns, j / rows), ...at((i + 1) / columns, j / rows));
  [G0, G1].forEach((z) => {
    for (let k = 1; k <= 7; k++) {
      const v = k / 8;
      points.push(x + out * deep * v, 0, z, x + out * deep * v, BAR * (1 - v), z);
      points.push(x, BAR * (1 - v), z, x + out * deep * v, BAR * (1 - v), z);
    }
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  const wave = { hit: { value: new T.Vector3(0, 0, 0) }, power: { value: 0 } };
  const net = new T.LineSegments(geometry, new T.ShaderMaterial({
    transparent: true, uniforms: wave, depthWrite: false,
    vertexShader: `uniform vec3 hit; uniform float power; void main(){ vec3 p = position; float d = distance(p.yz, hit.yz); float free = smoothstep(0.0, 1.2, abs(p.x - ${x.toFixed(1)})); p.x += ${out.toFixed(1)} * power * exp(-d * d * 0.16) * free; p.y += power * 0.25 * exp(-d * d * 0.1) * free; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'void main(){ gl_FragColor = vec4(1.0, 1.0, 1.0, 0.62); }',
  }));
  net.frustumCulled = false;
  group.add(frame, net);
  frame.layers.enable(1);
  net.layers.enable(1);
  group.wave = wave;
  return group;
}

const sign = (text, background, ink, w, h) => {
  const material = new T.MeshBasicMaterial({ map: canvasTexture(512, Math.round((512 * h) / w), (ctx, cw, ch) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let size = ch * 0.78;
    do { ctx.font = `italic 700 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; size *= 0.94; } while (ctx.measureText(text).width > cw * 0.92);
    ctx.fillText(text, cw / 2, ch * 0.54);
  }) });
  return new T.Mesh(new T.PlaneGeometry(w, h), material);
};

function tree(build, x, z, size, green, random) {
  build.tube(x, size * 0.7, z, size * 0.1, size * 0.16, size * 1.4, '#6b4630', 7);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + random();
    build.ball(x + Math.cos(a) * size * 0.42, size * (1.45 + random() * 0.4), z + Math.sin(a) * size * 0.42, size * (0.44 + random() * 0.14), i % 2 ? green : '#3f7a3a', 0.85, 9);
  }
  build.ball(x, size * 2, z, size * 0.5, green, 0.9, 9);
}

function house(build, x, z, w, h, d, color, random, turn = 0) {
  const cos = Math.cos(turn), sin = Math.sin(turn);
  const at = (dx, dz) => [x + dx * cos + dz * sin, z - dx * sin + dz * cos];
  const part = (dx, y, dz, pw, ph, pd, tone) => { const [px, pz] = at(dx, dz); build.box(px, y, pz, pw, ph, pd, tone, turn); };
  part(0, h / 2, 0, w, h, d, color);
  part(0, 0.7, d / 2 + 0.05, w + 0.05, 1.4, 0.12, '#7a5546');
  part(0, h + 0.2, 0, w + 0.5, 0.45, d + 0.5, '#f0e6d2');
  const front = d / 2 + 0.08, door = (random() - 0.5) * w * 0.3;
  part(door, 1.9, front, 1.9, 3.8, 0.2, '#3a2a2e');
  part(door, 1.85, front + 0.1, 1.5, 3.5, 0.12, HOUSES[(random() * HOUSES.length) | 0]);
  [-1, 1].forEach((side) => {
    const wx = door + side * w * 0.32;
    if (Math.abs(wx) > w / 2 - 1.2) return;
    part(wx, 3, front, 2.1, 2.2, 0.16, '#f7efdf');
    part(wx, 3, front + 0.08, 1.6, 1.7, 0.12, random() < 0.5 ? '#ffd98a' : '#33415f');
    part(wx, 1.75, front + 0.35, 2.3, 0.25, 0.6, '#f0e6d2');
  });
  if (h > 7) [-0.28, 0.28].forEach((k) => { part(w * k, h - 2.4, front, 2, 2.3, 0.16, '#f7efdf'); part(w * k, h - 2.4, front + 0.08, 1.5, 1.8, 0.12, random() < 0.6 ? '#ffd98a' : '#33415f'); });
  if (random() < 0.75) {
    const [tx, tz] = at((random() - 0.5) * w * 0.5, -d * 0.1);
    build.box(tx, h + 1, tz, 1.8, 1.2, 1.8, '#c9b9a0');
    build.tube(tx, h + 2.7, tz, 1, 1, 2.1, random() < 0.5 ? '#3f6fae' : '#d9d2c0', 12);
    build.tube(tx, h + 3.9, tz, 0.4, 1, 0.4, '#55606e', 12);
  } else {
    const [ax, az] = at(w * 0.25, 0);
    build.tube(ax, h + 1.6, az, 0.05, 0.05, 3, '#33333b', 5);
    build.box(ax, h + 2.8, az, 1.6, 0.06, 0.06, '#33333b');
    build.box(ax, h + 2.4, az, 1.2, 0.06, 0.06, '#33333b');
  }
}

function cables(points) {
  const list = [];
  for (let i = 0; i < points.length - 1; i++) for (let line = 0; line < 3; line++) for (let k = 0; k < 10; k++) {
    [k / 10, (k + 1) / 10].forEach((t) => { const [a, b] = [points[i], points[i + 1]]; list.push(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - line * 0.5 - Math.sin(Math.PI * t) * 1.5, lerp(a[2], b[2], t) + line * 0.25); });
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(list, 3));
  return new T.LineSegments(geometry, new T.LineBasicMaterial({ color: '#2a2230' }));
}

function floodlight(build, glows, x, z, h, lookX, lookZ) {
  build.tube(x, h / 2, z, 0.35, 0.7, h, '#8d93a5', 8);
  const turn = Math.atan2(lookX - x, lookZ - z);
  build.box(x, h + 1.8, z, 7.5, 4.6, 0.8, '#4a4f63', turn);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const off = (i - 1.5) * 1.75;
    glows.push([x + Math.cos(turn) * off + Math.sin(turn) * 0.5, h + 0.9 + j * 1.9, z - Math.sin(turn) * off + Math.cos(turn) * 0.5]);
  }
}

const glowMap = () => canvasTexture(64, 64, (ctx) => {
  const light = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  light.addColorStop(0, 'rgba(255,255,255,1)');
  light.addColorStop(0.18, 'rgba(255,250,230,.75)');
  light.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 64, 64);
});

const FAN_VERTEX = `attribute vec3 aShirt; attribute vec3 aSkin; attribute float aSeed; attribute float part; uniform float time, hype, night; varying vec3 vColor; varying float vLight;
  void main(){
    vec3 p = position; float beat = time * (4.6 + aSeed * 1.6) + aSeed * 40.0;
    float keen = step(aSeed, 0.25 + hype * 0.8);
    float jump = abs(sin(beat)) * (0.1 + hype * 0.95) * keen;
    if (part > 1.5) { float raise = clamp(keen * (0.25 + hype * 1.1), 0.0, 1.0); float a = -2.7 * raise + sin(beat * 1.4 + aSeed * 9.0) * 0.35 * raise; vec3 q = p - vec3(0.0, 1.55, 0.0); q.yz = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.yz; p = q + vec3(0.0, 1.55, 0.0); }
    p.x += sin(beat * 0.5) * 0.08; p.y += jump;
    vColor = part < 0.5 ? aShirt : aSkin; if (part > 1.5) vColor = mix(aShirt, aSkin, step(1.62, abs(position.y - 1.55) + 1.0));
    vec3 n = normalize(mat3(instanceMatrix) * normal);
    vLight = 0.62 + 0.42 * step(0.15, dot(n, normalize(vec3(-0.5, 0.8, 0.45)))); vLight *= mix(1.0, mix(1.05, 0.3, clamp(instanceMatrix[3].y / 34.0, 0.0, 1.0)), night);
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  }`;
const FAN_FRAGMENT = `varying vec3 vColor; varying float vLight; uniform vec3 tone; void main(){ gl_FragColor = vec4(vColor * vLight * tone, 1.0);
  #include <colorspace_fragment>
  }`;

let fanShape = null;
function fanGeometry() {
  if (fanShape) return fanShape;
  const out = { position: [], normal: [], part: [], index: [] };
  const put = (geometry, x, y, z, part) => {
    const start = out.position.length / 3, { position, normal } = geometry.attributes;
    for (let i = 0; i < position.count; i++) { out.position.push(position.getX(i) + x, position.getY(i) + y, position.getZ(i) + z); out.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i)); out.part.push(part); }
    for (let i = 0; i < geometry.index.count; i++) out.index.push(start + geometry.index.getX(i));
  };
  put(new T.CylinderGeometry(0.42, 0.36, 1.5, 6, 1, true), 0, 1, 0, 0);
  put(new T.SphereGeometry(0.38, 6, 5), 0, 2.1, 0, 1);
  [-1, 1].forEach((side) => put(new T.BoxGeometry(0.19, 0.95, 0.19), side * 0.5, 1.12, 0, 2));
  fanShape = out;
  return out;
}

function crowd(spots, share, kit, night, random) {
  const seats = spots.filter(([, y]) => random() < share * (night ? 1.7 - y / 26 : 1));
  const shape = fanGeometry(), geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(shape.position, 3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(shape.normal, 3));
  geometry.setAttribute('part', new T.Float32BufferAttribute(shape.part, 1));
  geometry.setIndex(shape.index);
  const shirt = new Float32Array(seats.length * 3), skin = new Float32Array(seats.length * 3), seed = new Float32Array(seats.length);
  const uniforms = { time: { value: 0 }, hype: { value: 0 }, night: { value: night ? 1 : 0 }, tone: { value: new T.Color(night ? '#c9c4e6' : '#fff1dc') } };
  const mesh = new T.InstancedMesh(geometry, new T.ShaderMaterial({ uniforms, vertexShader: FAN_VERTEX, fragmentShader: FAN_FRAGMENT }), seats.length);
  const colors = [kit.c1, kit.c1, kit.c1, kit.c1, kit.c2, kit.c2, '#2b2a38', '#f3e6cf', '#5d7fb8'].map((hex) => new T.Color(hex));
  const tones = ['#f0c49c', '#d89a6a', '#b9784a', '#8a5433', '#f5d3b5'].map((hex) => new T.Color(hex));
  const matrix = new T.Matrix4(), place = new T.Vector3(), turn = new T.Quaternion(), size = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  seats.forEach(([x, y, z, look], i) => {
    const s = 1.05 + random() * 0.25;
    matrix.compose(place.set(x + (random() - 0.5) * 0.35, y, z + (random() - 0.5) * 0.25), turn.setFromAxisAngle(up, look + (random() - 0.5) * 0.4), size.set(s, s, s));
    mesh.setMatrixAt(i, matrix);
    colors[(random() * colors.length) | 0].toArray(shirt, i * 3);
    tones[(random() * tones.length) | 0].toArray(skin, i * 3);
    seed[i] = random();
  });
  geometry.setAttribute('aShirt', new T.InstancedBufferAttribute(shirt, 3));
  geometry.setAttribute('aSkin', new T.InstancedBufferAttribute(skin, 3));
  geometry.setAttribute('aSeed', new T.InstancedBufferAttribute(seed, 1));
  mesh.frustumCulled = false;
  mesh.uniforms = uniforms;
  return mesh;
}

function flag(x, y, z, kit, size, turn) {
  const uniforms = { time: { value: 0 }, map: { value: canvasTexture(256, 160, (ctx) => {
    ctx.fillStyle = kit.c1;
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = kit.c2;
    ctx.fillRect(0, 54, 256, 52);
    ctx.fillStyle = kit.c1;
    ctx.font = 'italic 700 50px "Barlow Condensed", "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(kit.short || '', 128, 98);
  }) } };
  const cloth = new T.Mesh(new T.PlaneGeometry(size * 1.6, size, 14, 6), new T.ShaderMaterial({
    side: T.DoubleSide, uniforms,
    vertexShader: 'uniform float time; varying vec2 vUv; varying float vShade; void main(){ vUv = uv; vec3 p = position; float w = sin(uv.x * 7.0 - time * 5.0) * uv.x; p.z += w * 0.55; p.y += sin(uv.x * 4.0 - time * 3.0) * uv.x * 0.25; vShade = 0.86 + 0.18 * cos(uv.x * 7.0 - time * 5.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vShade; void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb * vShade, 1.0);
      #include <colorspace_fragment>
      }`,
  }));
  const group = new T.Group(), pole = new Builder().tube(0, size * 0.9, 0, 0.09, 0.11, size * 3, '#efe7d6', 6).mesh();
  cloth.position.set(size * 0.8, size * 1.85, 0);
  group.add(pole, cloth);
  group.position.set(x, y, z);
  group.rotation.y = turn;
  group.uniforms = uniforms;
  return group;
}

export function stadium(st, grass, fans, kit, quality) {
  const id = st.id, place = PLACES[id], random = seeded(id.length * 977 + 13), root = new T.Group(), near = new T.Group();
  const night = place.stars > 0.3;
  root.add(sky(place), pitch(id, grass, quality ? 17 : 12), near);
  const land = new T.Mesh(new T.CircleGeometry(400, 40), toon({ color: place.land, rimPower: 0 }));
  land.rotation.x = -Math.PI / 2;
  land.position.set(50, -0.06, 32);
  land.receiveShadow = true;
  root.add(land);
  const back = new Builder(), front = new Builder(), glows = [], far = [], close = [], flags = [];

  const dusk = (hex, y) => (night ? `#${new T.Color(hex).multiplyScalar(lerp(0.62, 0.2, clamp(y / 36, 0, 1))).getHexString()}` : hex);
  const terrace = (z0, dir, x0, x1, rows, rise, deep, colors, start = 0.4) => {
    const target = dir < 0 ? back : front, spots = dir < 0 ? far : close;
    for (let r = 0; r < rows; r++) {
      const y = start + r * rise, z = z0 + dir * (r + 0.5) * deep;
      target.box((x0 + x1) / 2, y / 2, z, x1 - x0, y, deep, dusk(colors[r % colors.length], y));
      for (let x = x0 + 0.7; x < x1 - 0.4; x += 1.25) spots.push([x, y, z, dir < 0 ? 0 : Math.PI]);
    }
  };
  const flank = (x0, dir, z0, z1, rows, rise, deep, colors, start = 0.4) => {
    for (let r = 0; r < rows; r++) {
      const y = start + r * rise, x = x0 + dir * (r + 0.5) * deep;
      back.box(x, y / 2, (z0 + z1) / 2, deep, y, z1 - z0, dusk(colors[r % colors.length], y));
      for (let z = z0 + 0.7; z < z1 - 0.4; z += 1.25) far.push([x, y, z, (-dir * Math.PI) / 2]);
    }
  };
  const boards = (z, turn, target) => {
    for (let i = 0; i < 8; i++) {
      const on = i % 2 == 0, board = sign(i == 3 ? (st.name || '').toUpperCase() : SIGNS[(i + id.length) % SIGNS.length], on ? kit.c1 : '#17141f', on ? (kit.c1.toLowerCase() == '#ffffff' ? '#17141f' : '#ffffff') : '#ffd23f', 12.2, 1.9);
      board.position.set(7 + i * 12.4, 1.05, z);
      board.rotation.y = turn;
      target.add(board);
    }
  };
  const bowl = (rx, ry, rows, rise, deep, colors, start, gap) => {
    const parts = 72;
    for (let r = 0; r < rows; r++) {
      const extra = gap && r >= gap ? 2.6 : 0, y = start + r * rise + extra;
      for (let i = 0; i < parts; i++) {
        const a = ((i + 0.5) / parts) * Math.PI * 2, ax = rx + r * deep, az = ry + r * deep;
        const x = 50 + Math.cos(a) * ax, z = 32 + Math.sin(a) * az, isNear = Math.sin(a) > 0.42;
        const tangent = Math.atan2(Math.cos(a) * az, -Math.sin(a) * ax), wide = ((Math.PI * 2) / parts) * Math.hypot(Math.sin(a) * ax, Math.cos(a) * az) + 0.5;
        const target = isNear ? front : back;
        target.box(x, y / 2, z, wide, y, deep + 0.4, dusk(colors[(r + (i % 9 == 0 ? 1 : 0)) % colors.length], y), -tangent);
        const seats = Math.floor(wide / 1.3), inward = Math.atan2(50 - x, 32 - z);
        for (let k = 0; k < seats; k++) { const off = (k - (seats - 1) / 2) * 1.3; (isNear ? close : far).push([x + Math.cos(tangent) * off, y, z + Math.sin(tangent) * off, inward]); }
      }
    }
  };

  if (id == 'potrero' || id == 'barrio') {
    const green = id == 'potrero' ? '#5a8f3c' : '#4f9a45';
    let x = -46;
    while (x < 146) {
      const w = 9 + random() * 7, h = random() < 0.35 ? 9 + random() * 3 : 5.4 + random() * 1.6;
      house(back, x + w / 2, -21 - random() * 1.5, w - 0.3, h, 9, HOUSES[(random() * HOUSES.length) | 0], random);
      x += w;
    }
    for (let i = 0; i < 26; i++) house(back, -70 + i * 10 + random() * 4, -38 - random() * 26, 9, 6 + random() * 12, 9, ['#c98d78', '#d8b98f', '#9d9ab8', '#b8a0a0', '#d79f6e'][(random() * 5) | 0], random);
    [[-26, -8], [-26, 16], [-26, 42], [126, -8], [126, 16], [126, 42]].forEach(([hx, hz]) => house(back, hx, hz, 13 + random() * 6, 5.5 + random() * 4, 10, HOUSES[(random() * HOUSES.length) | 0], random, hx < 0 ? Math.PI / 2 : -Math.PI / 2));
    back.box(50, 0.1, -12.6, 200, 0.24, 7, id == 'potrero' ? '#8f8794' : '#a7a9b3');
    [[-12, -10, 3.4], [22, -11, 3.8], [71, -10.6, 3.6], [112, -9, 4], [-14, 58, 4.2], [114, 60, 4]].forEach(([tx, tz, s]) => tree(back, tx, tz, s, green, random));
    const posts = [];
    for (let i = 0; i < 6; i++) {
      const px = -30 + i * 32;
      back.tube(px, 6, -9.4, 0.18, 0.28, 12, '#7a5a44', 7);
      back.box(px, 11.2, -9.4, 0.2, 0.2, 2.4, '#5c4334');
      posts.push([px, 11.4, -9.4]);
      if (i % 2) { back.box(px, 9.6, -8.2, 0.3, 0.2, 2.6, '#4a4550'); glows.push([px, 9.4, -7]); }
    }
    root.add(cables(posts));
  }
  if (id == 'potrero') {
    back.box(50, 1.6, -7.2, 118, 3.2, 0.5, '#e9dcc4');
    back.box(50, 3.3, -7.2, 118.6, 0.3, 0.9, '#b8553f');
    [['ACÁ NACIÓ TODO', 14, 26, kit.c1, '#ffffff'], [(kit.name || 'REVANCHA FC').toUpperCase(), 50, 28, '#ffffff', kit.c1], ['EL BARRIO NO SE RINDE', 85, 28, '#2a6fb8', '#ffd23f']].forEach(([text, sx, w, bg, ink]) => {
      const mural = sign(text, bg, ink, w, 2.7);
      mural.position.set(sx, 1.7, -6.9);
      root.add(mural);
    });
    [[104.5, 8], [105.6, 9.6], [-5, 52], [-6, 54]].forEach(([tx, tz], i) => back.add(new T.TorusGeometry(0.95, 0.36, 8, 14), tx, 0.36 + (i % 2) * 0.1, tz, '#22202a', 0, Math.PI / 2));
    [[-6, 14], [-7.4, 17.2], [106, 50], [107.6, 53]].forEach(([cx, cz], i) => { const tone = ['#f2f2f2', '#e8604c', '#3f6fae', '#f2f2f2'][i]; back.box(cx, 0.95, cz, 1.5, 0.16, 1.4, tone, i); back.box(cx - Math.sin(i) * 0.6, 1.7, cz - Math.cos(i) * 0.6, 1.5, 1.4, 0.16, tone, i); [-1, 1].forEach((k) => back.box(cx + k * 0.6 * Math.cos(i), 0.45, cz - k * 0.6 * Math.sin(i), 0.14, 0.9, 1.2, tone, i)); });
    back.box(38, 1.15, -10.6, 7.4, 1.5, 3, '#4f86b8').box(37.6, 2.4, -10.6, 4, 1.2, 2.7, '#bfe0ea').box(37.6, 3.05, -10.6, 4.1, 0.2, 2.8, '#4f86b8');
    [[35.6, -9.1], [40.6, -9.1]].forEach(([cx, cz]) => back.tube(cx, 0.65, cz, 0.65, 0.65, 0.3, '#22202a', 14, Math.PI / 2));
    for (let i = 0; i < 40; i++) far.push([4 + random() * 92, 0, -4.4 - random() * 1.6, 0]);
    for (let i = 0; i < 18; i++) close.push([4 + random() * 92, 0, 69 + random() * 3, Math.PI]);
    for (let i = 0; i < 12; i++) far.push([i % 2 ? 106 + random() * 5 : -6 - random() * 5, 0, 8 + random() * 48, i % 2 ? -Math.PI / 2 : Math.PI / 2]);
  }
  if (id == 'barrio') {
    terrace(-4.4, -1, 14, 86, 4, 1, 1.35, ['#c58a55', '#b27a48'], 0.8);
    terrace(69, 1, 24, 76, 2, 0.9, 1.3, ['#c58a55', '#b27a48'], 0.6);
    for (let i = 0; i <= 34; i++) back.tube(-6 + i * 3.3, 1.5, -3.7, 0.07, 0.07, 3, '#dfe3ea', 5);
    back.box(50, 2.95, -3.7, 113, 0.1, 0.1, '#dfe3ea').box(50, 1.5, -3.7, 113, 0.07, 0.07, '#dfe3ea');
    back.box(-3, 2.6, -7.5, 11, 5.2, 5, '#f3e3c3').box(-3, 5.4, -6.9, 12, 0.4, 7, kit.c1);
    const bar = sign('BUFFET', '#17141f', '#ffd23f', 8, 1.5);
    bar.position.set(-3, 4.3, -4.9);
    root.add(bar);
    boards(-3.2, 0, root);
  }
  if (id == 'municipal' || id == 'caja') {
    const tones = id == 'municipal' ? ['#8b8fa8', '#7c809a'] : [kit.c1, kit.c1, '#e9e6f2'];
    const rows = id == 'municipal' ? 11 : 18, rise = id == 'municipal' ? 1 : 1.25, start = 1.6;
    terrace(-6, -1, -6, 106, rows, rise, 1.4, tones, start);
    terrace(71, 1, -6, 106, rows - 3, rise, 1.4, tones, start);
    flank(-8, -1, 0, 64, id == 'municipal' ? 9 : 16, rise, 1.4, tones, start);
    flank(108, 1, 0, 64, id == 'municipal' ? 7 : 16, rise, 1.4, tones, start);
    boards(-4.4, 0, root);
    const top = start + rows * rise;
    if (id == 'caja') {
      back.box(50, top + 9, -25, 146, 1, 30, '#2f3658', 0, 0.06).box(-24, top + 7, 32, 26, 1, 84, '#2f3658').box(124, top + 7, 32, 26, 1, 84, '#2f3658');
      for (let i = 0; i < 9; i++) { back.box(-14 + i * 16, top + 3, -31, 1, 14, 1, '#59628c'); glows.push([-14 + i * 16, top + 7.6, -11]); }
    } else [[-16, -14], [116, -14]].forEach(([lx, lz]) => floodlight(back, glows, lx, lz, 30, 50, 32));
    for (let i = 0; i < 30; i++) back.box(-80 + i * 9, 6 + random() * 12, -70 - random() * 24, 7, 14 + random() * 28, 7, night ? '#2b2c52' : '#6d5f86');
  }
  if (id == 'tambor') {
    bowl(63, 41, 21, 1.45, 1.35, ['#5f8d92', '#527e84'], 2, 10);
    const ring = 63 + 21 * 1.35, ringZ = 41 + 21 * 1.35;
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; (Math.sin(a) > 0.42 ? front : back).box(50 + Math.cos(a) * (ring + 1), 18, 32 + Math.sin(a) * (ringZ + 1), 1.4, 38, 1.4, '#cfe4e2', -a); if (i % 3 == 0 && Math.sin(a) < 0.42) glows.push([50 + Math.cos(a) * ring, 37, 32 + Math.sin(a) * ringZ]); }
    boards(-4.6, 0, root);
  }
  if (id == 'coloso') {
    bowl(63, 41, 27, 1.35, 1.3, [kit.c1, kit.c1, kit.c2, kit.c1], 2, 12);
    const ring = 63 + 27 * 1.3, ringZ = 41 + 27 * 1.3;
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2, target = Math.sin(a) > 0.42 ? front : back;
      target.box(50 + Math.cos(a) * (ring - 6), 47, 32 + Math.sin(a) * (ringZ - 6), 15.6, 0.7, 16, '#322b52', -a + Math.PI / 2, 0.1);
      target.box(50 + Math.cos(a) * (ring + 2), 23, 32 + Math.sin(a) * (ringZ + 2), 1.2, 48, 1.2, '#6a5f9a', -a);
      if (Math.sin(a) < 0.42) glows.push([50 + Math.cos(a) * (ring - 14), 45, 32 + Math.sin(a) * (ringZ - 14)]);
    }
    boards(-4.6, 0, root);
    const screen = sign('EL COLOSO', '#17141f', '#ffd23f', 30, 9);
    screen.position.set(50, 33, -37);
    root.add(screen);
  }

  root.add(back.mesh());
  if (front.index.length) near.add(front.mesh());
  const limit = quality ? 4200 : 2300, share = clamp(0.12 + fans * 0.86, 0.1, 1);
  const crowds = [[far, root], [close, near]].filter(([spots]) => spots.length).map(([spots, parent]) => {
    const total = far.length + close.length, mesh = crowd(spots, Math.min(share, limit / total), kit, night, random);
    parent.add(mesh);
    return mesh;
  });
  const poles = id == 'potrero' ? [[30, -5.4], [74, -5.2]] : id == 'barrio' ? [[20, -9.6], [50, -9.6], [80, -9.6]] : [[12, -12], [34, -16], [58, -13], [84, -16]];
  poles.forEach(([fx, fz], i) => { const cloth = flag(fx, id == 'potrero' ? 0 : id == 'barrio' ? 4 : 6.5, fz, kit, id == 'potrero' ? 2.6 : 3.4, i % 2 ? 0.2 : -0.15); flags.push(cloth); root.add(cloth); });
  const corners = new Builder();
  [[0, 0], [W, 0], [0, H], [W, H]].forEach(([cx, cz]) => { corners.tube(cx, 1.3, cz, 0.06, 0.06, 2.6, '#fff6df', 6); corners.box(cx + 0.45, 2.25, cz, 0.9, 0.65, 0.06, kit.c1); });
  root.add(corners.mesh());
  if (glows.length) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(glows.flat(), 3));
    root.add(new T.Points(geometry, new T.PointsMaterial({ map: glowMap(), size: id == 'potrero' || id == 'barrio' ? 5 : 11, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: night ? '#fff6dc' : '#ffcf8a' })));
  }
  const goals = [goal(0), goal(1)];
  root.add(...goals);
  return { root, near, crowds, flags, goals, place, night };
}
