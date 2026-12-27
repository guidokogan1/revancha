import * as T from 'three';
import { MeshoptDecoder } from '../../node_modules/meshoptimizer/meshopt_decoder_reference.js';
import { rim, glow, underSky, clamp } from './core.js';
import { LEG } from './motion.js';
import { TABLE, DATA, ATLAS } from './bodies.js';

const { shoulder: [OUT, TOP], upper: UPPER, spine: WAIST, head: NECK } = TABLE.joint;
export const BONES = [
  ['hips', null, 0, LEG.hip, 0], ['spine', 'hips', 0, WAIST - LEG.hip, 0], ['head', 'spine', 0, NECK - WAIST, 0],
  ['armL', 'spine', OUT, TOP - WAIST, 0.02], ['foreL', 'armL', 0, -UPPER, 0],
  ['armR', 'spine', -OUT, TOP - WAIST, 0.02], ['foreR', 'armR', 0, -UPPER, 0],
  ['legL', 'hips', LEG.out, 0, 0], ['shinL', 'legL', 0, -LEG.thigh, 0], ['footL', 'shinL', 0, -LEG.shin, 0],
  ['legR', 'hips', -LEG.out, 0, 0], ['shinR', 'legR', 0, -LEG.thigh, 0], ['footR', 'shinR', 0, -LEG.shin, 0],
];
const boneId = Object.fromEntries(BONES.map(([name], i) => [name, i]));
export const REGION = { skin: 0, hair: 1, shirt: 2, trim: 3, shorts: 4, hem: 5, socks: 6, boots: 7, sole: 8, laces: 9, glove: 10, eye: 11, band: 12, lash: 13, teeth: 14, gum: 15 };
export const MOODS = TABLE.moods;
export const FACES = TABLE.faces.length;
const BARE = new Set(['bald', 'buzz']);

let bytes;
const opened = new Map();
const view = (Type, id) => {
  if (!bytes) { const text = atob(DATA); bytes = new Uint8Array(text.length); for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i); }
  if (!opened.has(id)) {
    const [at, size, count, stride] = TABLE.store[id], out = new Uint8Array(count * (stride || 2));
    if (count) MeshoptDecoder.decodeGltfBuffer(out, count, stride || 2, bytes.subarray(at, at + size), stride ? 'ATTRIBUTES' : 'TRIANGLES', 'NONE');
    opened.set(id, out);
  }
  return new Type(opened.get(id).buffer);
};

export const skin = { ready: false };
const sheets = ATLAS.map((src) => {
  const sheet = new T.Texture(), image = new Image();
  sheet.anisotropy = 4;
  image.onload = () => { sheet.image = image; sheet.needsUpdate = true; skin.ready = sheets.every((one) => one.image); };
  image.src = src;
  return sheet;
});

const WIDE = 1024;
let feelings;
function moodTexture() {
  if (feelings) return feelings;
  const rows = Math.ceil(TABLE.spots / WIDE), layers = MOODS.length * 2, data = new Uint8Array(WIDE * rows * layers * 4).fill(128);
  TABLE.deltas.flat().forEach((id, layer) => data.set(view(Uint8Array, id), layer * rows * WIDE * 4));
  feelings = new T.DataTexture(data, WIDE, rows * layers);
  feelings.needsUpdate = true;
  feelings.rows = rows;
  return feelings;
}

export function bind(bones) {
  const spot = (x, y, z, way) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), way), new T.Vector3(1, 1, 1)).invert(), rest = {};
  const plain = {};
  BONES.forEach(([name, parent, x, y, z]) => {
    const [a, b, c] = parent ? plain[parent] : [0, 0, 0];
    plain[name] = [a + x, b + y, c + z];
    rest[name] = new T.Matrix4().makeTranslation(-plain[name][0], -plain[name][1], -plain[name][2]);
  });
  ['L', 'R'].forEach((side) => {
    const [upper, fore] = TABLE.ways[side].map((way) => new T.Vector3(...way)), [x, y, z] = plain[`arm${side}`], elbow = new T.Vector3(x, y, z).addScaledVector(upper, UPPER);
    rest[`arm${side}`] = spot(x, y, z, upper);
    rest[`fore${side}`] = spot(elbow.x, elbow.y, elbow.z, fore);
  });
  return new T.Skeleton(bones, BONES.map(([name]) => rest[name]));
}

const geometries = new Map();
export function bodyGeometry(look, keeper, fine) {
  const key = [look.face, look.style, look.beard, keeper, look.band, fine].join();
  if (geometries.has(key)) return geometries.get(key);
  const top = fine ? 0 : 1, parts = [], face = TABLE.faces[look.face];
  const add = (name, piece, shell, options = {}) => parts.push({ name, piece, shell, count: piece.counts[top], ...options });
  Object.entries(TABLE.pieces).forEach(([name, piece]) => {
    if (name == (keeper ? 'arms' : 'glove') || name == 'forearms' && !keeper) return;
    if (name == 'beard' && look.beard != 2 || name == 'tache' && look.beard != 3) return;
    add(name, piece, piece.shell || face.pieces[name]);
  });
  if (!BARE.has(look.style)) { const piece = TABLE.hair[look.style]; add('hair', piece, piece.shell, { region: REGION.hair, wide: face.wide, tall: face.tall }); }
  else add('hair', TABLE.hair.fade, TABLE.hair.fade.shell, { region: REGION.skin, scalp: true, wide: face.wide * 0.985, tall: face.tall * 0.99 });
  face.eyes.forEach((eye) => add('eye', TABLE.eye, null, { region: REGION.eye, eye }));
  let ring;
  if (look.band) {
    ring = new T.TorusGeometry(1, 0.05, 8, fine ? 56 : 28).rotateX(Math.PI / 2).scale(0.196 * face.wide, 0.5, 0.246).rotateX(-0.16).translate(0, NECK + 0.31 * face.tall, 0.09);
    parts.push({ ring, count: ring.attributes.position.count });
  }
  const total = parts.reduce((sum, { count }) => sum + count, 0);
  const position = new Float32Array(total * 3), normal = new Int8Array(total * 4), aux = new Uint8Array(total * 4), uv = new Uint16Array(total * 2), spot = new Float32Array(total).fill(-1), skinIndex = new Uint8Array(total * 4), skinWeight = new Uint8Array(total * 4), index = [[], [], []];
  let start = 0;
  parts.forEach((part) => {
    const { piece, shell, count, ring: hoop } = part;
    if (hoop) {
      for (let i = 0; i < count; i++) {
        for (let k = 0; k < 3; k++) { position[(start + i) * 3 + k] = hoop.attributes.position.getComponent(i, k); normal[(start + i) * 4 + k] = hoop.attributes.normal.getComponent(i, k) * 127; }
        aux.set([REGION.band, 255, 0, 0], (start + i) * 4);
        skinIndex[(start + i) * 4] = boneId.head;
        skinWeight[(start + i) * 4] = 255;
      }
      index.forEach((list) => { for (let i = 0; i < hoop.index.count; i++) list.push(start + hoop.index.getX(i)); });
      hoop.dispose();
      start += count;
      return;
    }
    const place = view(Int16Array, shell ? shell[0] : piece.at, count * 3), facing = shell && view(Int8Array, shell[1], count * 4), marks = piece.surface && view(Uint8Array, piece.surface[1], count * 2), sheet = piece.surface && piece.surface[0] >= 0 && view(Uint16Array, piece.surface[0], count * 2), regions = piece.region < 0 && view(Uint8Array, -1 - piece.region, count);
    for (let i = 0; i < count; i++) {
      const at = start + i;
      if (part.eye) {
        for (let k = 0; k < 3; k++) { const way = place[i * 4 + k] / 16000; position[at * 3 + k] = part.eye[k] + way * part.eye[3]; normal[at * 4 + k] = way * 127; }
        aux.set([REGION.eye, 255, 0, 0], at * 4);
      } else {
        for (let k = 0; k < 3; k++) { position[at * 3 + k] = place[i * 4 + k] / TABLE.scale; normal[at * 4 + k] = facing[i * 4 + k]; }
        if (part.wide) { position[at * 3] *= part.wide; position[at * 3 + 1] = NECK + (position[at * 3 + 1] - NECK) * part.tall; }
        aux.set([part.region ?? (regions ? regions[i * 4] : piece.region), facing[i * 4 + 3] + 127, part.scalp ? 255 : marks[i * 4], marks[i * 4 + 1]], at * 4);
        if (sheet) { uv[at * 2] = sheet[i * 2]; uv[at * 2 + 1] = sheet[i * 2 + 1]; }
      }
      if (piece.spot != null) spot[at] = piece.spot + i;
      if (!piece.skin) { skinIndex[at * 4] = boneId.head; skinWeight[at * 4] = 255; }
    }
    if (piece.skin) { skinIndex.set(view(Uint8Array, piece.skin[0]).subarray(0, count * 4), start * 4); skinWeight.set(view(Uint8Array, piece.skin[1]).subarray(0, count * 4), start * 4); }
    index.forEach((list, i) => { const [at, many] = piece.index[i ? i + 1 : top]; if (many) view(Uint16Array, at, many).forEach((v) => list.push(start + v)); });
    start += count;
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new T.BufferAttribute(normal, 4, true));
  geometry.setAttribute('aux', new T.BufferAttribute(aux, 4, true));
  geometry.setAttribute('sheet', new T.BufferAttribute(uv, 2, true));
  geometry.setAttribute('spot', new T.BufferAttribute(spot, 1));
  geometry.setAttribute('skinIndex', new T.BufferAttribute(skinIndex, 4));
  geometry.setAttribute('skinWeight', new T.BufferAttribute(skinWeight, 4, true));
  const [full, mid, low] = index;
  geometry.setIndex([...full, ...mid, ...low]);
  geometry.userData.parts = { full: [0, full.length], mid: [full.length, mid.length], low: [full.length + mid.length, low.length] };
  geometry.setDrawRange(0, full.length);
  geometries.set(key, geometry);
  if (geometries.size > 40) { const [oldest, spare] = geometries.entries().next().value; spare.dispose(); geometries.delete(oldest); }
  return geometry;
}

export function glove(body, side) {
  const { position, normal, aux } = body.attributes, [from, many] = body.userData.parts.full, places = [], facing = [], seen = new Map(), index = [], ways = [new T.Vector3(side * 0.36, -0.86, 0.36), new T.Vector3(side * -0.86, -0.36, 0)].map((way) => way.normalize()), spot = new T.Vector3(), middle = new T.Vector3(side * 0.95, 1.95, 0.27);
  const put = (out) => out.push(spot.dot(ways[1]), spot.dot(ways[0]), spot.z);
  const add = (i) => {
    if (!seen.has(i)) {
      seen.set(i, places.length / 3);
      spot.fromBufferAttribute(position, i).sub(middle);
      put(places);
      spot.fromBufferAttribute(normal, i);
      put(facing);
    }
    return seen.get(i);
  };
  for (let i = from; i < from + many; i += 3) {
    const corners = [0, 1, 2].map((k) => body.index.getX(i + k));
    if (corners.every((c) => aux.array[c * 4] == REGION.glove && position.getX(c) * side > 0)) { const [a, b, c] = corners.map(add); index.push(...(side > 0 ? [a, b, c] : [a, b, c])); }
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(places, 3));
  out.setAttribute('normal', new T.Float32BufferAttribute(facing, 3));
  out.setIndex(index);
  return out;
}

export const STAND = { torso: 0, bag: 4, shoe: 5, face: 10, skin: 11, hair: 12, sock: 13, eye: 14, mouth: 15 };
const WORN = { [REGION.hair]: STAND.hair, [REGION.lash]: STAND.hair, [REGION.shirt]: STAND.torso, [REGION.trim]: STAND.torso, [REGION.shorts]: STAND.bag, [REGION.hem]: STAND.bag, [REGION.socks]: STAND.sock, [REGION.boots]: STAND.shoe, [REGION.sole]: STAND.shoe, [REGION.laces]: STAND.shoe, [REGION.eye]: STAND.eye, [REGION.teeth]: STAND.mouth, [REGION.gum]: STAND.mouth };
export function supporter(face, style, size) {
  const body = bodyGeometry({ face, style, beard: 0, band: false }, false, false), { position, normal, aux, skinIndex, skinWeight } = body.attributes, [from, many] = body.userData.parts.low, seen = new Map();
  const out = { position: [], normal: [], part: [], limb: [], dark: [], index: [], mouth: [0, 0, 0] }, spot = new T.Vector3(), way = new T.Vector3(), axis = new T.Vector3(0, 0, 1);
  let teeth = 0;
  for (let i = 0; i < position.count; i++) if (aux.array[i * 4] == REGION.teeth) { teeth++; out.mouth.forEach((v, k) => { out.mouth[k] = v + position.getComponent(i, k) * size; }); }
  out.mouth = out.mouth.map((v) => v / Math.max(teeth, 1));
  const add = (i) => {
    let arm = 0, head = 0, side = 1;
    for (let k = 0; k < 4; k++) {
      const name = BONES[skinIndex.getComponent(i, k)][0], share = skinWeight.array[i * 4 + k] / 255;
      if (/^(arm|fore)/.test(name)) { arm += share; side = name.endsWith('L') ? 1 : -1; }
      if (name == 'head') head += share;
    }
    spot.fromBufferAttribute(position, i);
    way.fromBufferAttribute(normal, i).normalize();
    if (arm > 0) {
      const [x, y] = TABLE.ways.L[0], turn = -side * Math.atan2(x, -y) * 0.9 * arm;
      spot.x -= side * OUT; spot.y -= TOP;
      spot.applyAxisAngle(axis, turn);
      way.applyAxisAngle(axis, turn);
      spot.x += side * OUT; spot.y += TOP;
    }
    const at = out.part.length;
    out.position.push(...spot.multiplyScalar(size));
    out.normal.push(...way);
    out.part.push(WORN[aux.array[i * 4]] ?? (head > 0.5 ? STAND.face : STAND.skin));
    out.limb.push(arm);
    out.dark.push(clamp((aux.array[i * 4 + 1] - 0) / 255, 0, 1));
    return at;
  };
  for (let i = from; i < from + many; i++) { const v = body.index.getX(i); if (!seen.has(v)) seen.set(v, add(v)); out.index.push(seen.get(v)); }
  return out;
}

const CLOTH = `
  float dice(vec3 p){ p = fract(p * vec3(0.1031, 0.11369, 0.13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
  float mist(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(dice(i), dice(i + vec3(1, 0, 0)), f.x), mix(dice(i + vec3(0, 1, 0)), dice(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(dice(i + vec3(0, 0, 1)), dice(i + vec3(1, 0, 1)), f.x), mix(dice(i + vec3(0, 1, 1)), dice(i + 1.0), f.x), f.y), f.z); }
  float crease(float v){ return 1.0 - abs(v * 2.0 - 1.0); }
  float near(float v, float at, float wide){ return smoothstep(wide, wide * 0.25, abs(v - at)); }
  float folds(vec3 p, int region){
    if (region == 2) {
      float side = abs(p.x), arm = smoothstep(0.46, 0.64, side), low = smoothstep(2.3, 1.75, p.y);
      vec2 pit = vec2(side - 0.46, p.y - 2.6); float away = length(pit);
      float fan = crease(mist(vec3(atan(pit.y, pit.x) * 2.6 + uSway * 0.4, away * 1.2, p.z * 1.6 + uSeed))) * exp(-away * 2.4);
      float hang = crease(mist(vec3(p.x * 4.2 + uSway * 0.5, p.y * 1.1 + uSeed, p.z * 4.2)));
      float bunch = crease(mist(vec3(p.x * 1.7 + uSeed, p.y * 7.5 - side * 2.0 + uSway * 0.6, p.z * 2.0)));
      return fan * 0.045 + hang * 0.014 * (1.0 - arm) + bunch * 0.026 * low;
    }
    if (region == 4) return crease(mist(vec3(p.x * 5.5 + uSway * 0.7, p.y * 1.6 + uSeed, p.z * 5.0))) * 0.024 + crease(mist(vec3(p.x * 2.0, p.y * 8.0 - abs(p.x) * 5.0, p.z * 2.0 + uSeed))) * 0.016 * smoothstep(1.5, 1.85, p.y);
    if (region == 6) return crease(mist(vec3(p.x * 3.0, p.y * 11.0, p.z * 3.0 + uSeed))) * 0.012 * smoothstep(0.42, 0.18, p.y);
    return 0.0;
  }
  vec3 eyeball(vec3 ray){
    vec2 look = ray.xy - uGaze;
    float far = asin(clamp(length(look), 0.0, 1.0)), soft = max(fwidth(far), 0.012), turn = atan(look.y, look.x), under = smoothstep(0.25, -0.42, look.y);
    float fibre = 0.88 + 0.12 * sin(turn * 23.0 + sin(turn * 7.0) * 2.0) * smoothstep(0.24, 0.36, far);
    vec3 iris = uIris * fibre * mix(0.8, 1.7, under) * mix(1.0, 0.3, smoothstep(0.38, 0.5, far));
    vec3 white = vec3(0.74, 0.71, 0.68) * mix(vec3(0.82, 0.72, 0.7), vec3(1.0), smoothstep(0.98, 0.55, length(ray.xy)));
    vec3 eye = mix(white, iris, smoothstep(0.51 + soft, 0.51 - soft, far));
    eye = mix(eye, vec3(0.008, 0.006, 0.008), smoothstep(0.24 + soft, 0.24 - soft, far));
    eye *= mix(0.6, 1.0, smoothstep(0.72, 0.3, ray.y)) * mix(0.75, 1.0, smoothstep(0.95, 0.6, abs(ray.x)));
    float shine = smoothstep(0.1 + soft, 0.1 - soft, distance(ray.xy, uGaze * 0.7 + vec2(0.13, 0.17)));
    return mix(eye, vec3(1.0), min(shine, 1.0));
  }`;

const FEEL = `
  attribute vec4 aux; attribute vec2 sheet; attribute float spot;
  uniform float uMood[${MOODS.length}]; uniform sampler2D uFeel; uniform vec2 uLift; uniform vec3 uFlop;
  varying vec4 vAux; varying vec3 vRest; varying vec3 vRestNormal; varying vec2 vSheet;
  const float SIZES[${MOODS.length}] = float[](${TABLE.moodScale.map((v) => v.toFixed(5)).join()});
  void feel(inout vec3 place, inout vec3 facing){
    if (spot < -0.5) return;
    int id = int(spot + 0.5); ivec2 at = ivec2(id % ${WIDE}, id / ${WIDE}); const int rows = ${Math.ceil(TABLE.spots / WIDE)};
    for (int m = 0; m < ${MOODS.length}; m++) {
      float w = uMood[m]; if (abs(w) < 0.004) continue;
      place += (texelFetch(uFeel, at + ivec2(0, m * 2 * rows), 0).rgb * 255.0 - 128.0) / 127.0 * SIZES[m] * w;
      facing += (texelFetch(uFeel, at + ivec2(0, (m * 2 + 1) * rows), 0).rgb * 255.0 - 128.0) / 127.0 * 1.6 * w;
    }
  }`;

const ROUGH = [0.5, 0.46, 0.78, 0.8, 0.8, 0.8, 0.9, 0.3, 0.42, 0.7, 0.6, 0.16, 0.85, 0.6, 0.22, 0.35];
export function figureMaterial(shared) {
  const material = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, side: T.DoubleSide });
  const uniforms = shared || { uTone: { value: ROUGH.map(() => new T.Color()) }, uRough: { value: ROUGH }, uShirt: { value: null }, uAtlas: { value: sheets[0] }, uRelief: { value: sheets[1] }, uFeel: { value: moodTexture() }, uMood: { value: MOODS.map(() => 0) }, uWarm: { value: new T.Color() }, uIris: { value: new T.Color() }, uShort: { value: 0 }, uStubble: { value: 0 }, uRim: rim, uLift: { value: new T.Vector2() }, uFlop: { value: new T.Vector3() }, uSway: { value: 0 }, uSeed: { value: 0 }, uGrime: { value: 0 }, uSweat: { value: 0 }, uSoil: { value: new T.Color('#7a5532') }, uGlow: glow, uGaze: { value: new T.Vector2() } };
  material.tones = uniforms;
  material.onBeforeCompile = (shader) => {
    underSky(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${FEEL}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 felt = position; feel(felt, objectNormal); objectNormal = normalize(objectNormal);')
      .replace('#include <begin_vertex>', `vec3 transformed = felt; float region = floor(aux.x * 255.0 + 0.5);
        vAux = vec4(region, aux.yzw); vRest = position; vRestNormal = normal; vSheet = sheet;
        if (region == 1.0 && aux.w < 0.9) { float loose = aux.z * aux.z * 1.1; vec3 out3 = normalize(position - vec3(0.0, ${(NECK + 0.4).toFixed(3)}, -0.05)), slide = uFlop * loose * (0.8 + 0.4 * sin(position.x * 9.0 + position.z * 7.0)); transformed += slide - out3 * min(dot(slide, out3), 0.0) + out3 * length(slide) * 0.12; }
        if (region == 2.0) transformed += uFlop * vec3(0.7, 0.45, 0.7) * smoothstep(2.15, 1.72, position.y) * smoothstep(0.75, 0.5, abs(position.x));
        if (region == 4.0) { float lift = position.x > 0.0 ? uLift.x : uLift.y, loose = smoothstep(1.75, 1.2, position.y); transformed.x += (sign(position.x) * 0.24 - position.x) * 0.3 * lift * loose; transformed.z -= max(0.0, position.z) * 0.3 * lift * loose; transformed.z -= max(0.0, -position.z) * 0.25 * lift * loose; }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec4 vAux; varying vec3 vRest; varying vec3 vRestNormal; varying vec2 vSheet;
        uniform vec3 uTone[16]; uniform float uRough[16]; uniform sampler2D uShirt, uAtlas, uRelief; uniform vec3 uWarm, uIris, uRim; uniform float uShort, uStubble, uSway, uSeed, uGrime, uSweat, uGlow; uniform vec3 uSoil; uniform vec2 uGaze;
        ${CLOTH}`)
      .replace('#include <color_fragment>', `
        int region = int(vAux.x + 0.5);
        vec3 tone = uTone[region], restN = normalize(vRestNormal), print = texture2D(uAtlas, vSheet).rgb, carved = texture2D(uRelief, vSheet).rgb;
        float wet = region == 11 ? 1.0 : 0.0, nap = 0.0, woven = region == 0 ? 1.0 : 0.0, shorn = 0.0, strand = 0.0, damp = 0.0, cavity = 1.0, pit = 0.0;
        if (region == 0) {
          vec3 h = vRest - vec3(0.0, ${NECK.toFixed(3)}, 0.0);
          tone = mix(tone, uWarm, print.g * 0.55) * print.r * 2.0;
          tone = mix(tone, uTone[1] * 0.8, print.b);
          float tiny = 1.0 - smoothstep(0.003, 0.012, fwidth(h.y) + fwidth(h.x)), dots = mist(h * 110.0) * 0.55 + mist(h * 210.0) * 0.45;
          pit = (mist(h * 300.0) - 0.5) * 0.0003 * (1.0 - smoothstep(0.0006, 0.0018, fwidth(h.x) + fwidth(h.y))) * step(-0.3, h.y);
          shorn = max(vAux.z * uShort, vAux.w * uStubble);
          nap = (dots - 0.5) * tiny * shorn;
          tone = mix(tone, uTone[1] * 1.15 * (1.0 + nap * 1.2), shorn * mix(1.0, 0.72 + 0.56 * dots, tiny));
          tone *= 0.985 + mist(vRest * 5.0 + uSeed) * 0.03;
          damp = uSweat * smoothstep(0.35, 0.75, mist(vRest * 7.0 + 3.0));
        } else if (region == 1) {
          float fibre = 1.0 - smoothstep(0.05, 0.3, fwidth(vAux.w)), lane = vAux.w * 11.0 + mist(vRest * 9.0) * 9.0;
          strand = mix(0.5, mist(vec3(lane, vAux.z * 1.6, 2.0)), fibre);
          if (vAux.z > 0.02 && strand < smoothstep(0.1, 1.0, vAux.z) * 0.5 + pow(abs(vAux.w * 2.0 - 1.0), 3.0) * 0.45 - 0.05 - 0.3 * (1.0 - fibre)) discard;
          if (vAux.z <= 0.02) { strand = mist(vec3(vRest.x * 90.0, vRest.y * 22.0, vRest.z * 90.0)); if (strand * 0.8 + 0.15 > vAux.w * 1.5) discard; }
          tone *= (0.5 + 0.75 * vAux.z) * (0.62 + strand * 0.76);
        } else if (region == 2) {
          float high = clamp((vRest.y - 1.9) / 1.72, 0.004, 0.996), around = atan(vRest.x / 0.5, abs(vRest.z) / 0.3) * 0.5, across = mix(around, vRest.x, smoothstep(0.5, 0.62, abs(vRest.x))) / 1.9;
          vec3 front = texture2D(uShirt, vec2(clamp(0.5 + across, 0.004, 0.996) * 0.5, high)).rgb, back = texture2D(uShirt, vec2(clamp(0.5 - across, 0.004, 0.996) * 0.5 + 0.5, high)).rgb;
          tone = mix(back, front, smoothstep(-0.02, 0.02, vRest.z));
          float soft = fwidth(vAux.w) + 0.02, slim = fwidth(vAux.z) + 0.02, collar = smoothstep(0.24 + soft, 0.24 - soft, vAux.w), cuff = smoothstep(0.26 + slim, 0.26 - slim, vAux.z);
          tone = mix(tone, uTone[3], max(collar, cuff));
          tone *= 1.0 - 0.3 * max(near(vAux.w, 0.27, 0.035), near(vAux.z, 0.29, 0.035));
        } else if (region == 4) {
          float slim = fwidth(vAux.z) + 0.02;
          tone = mix(tone, uTone[5], max(smoothstep(0.24 + slim, 0.24 - slim, vAux.z), step(0.9, abs(restN.x)) * step(abs(vRest.z + 0.02), 0.075)));
        } else if (region == 6) {
          strand = sin(atan(vRest.x - sign(vRest.x) * 0.24, vRest.z) * 30.0) * smoothstep(0.24, 0.34, vRest.y);
          tone = mix(tone, uTone[3], near(vAux.z, 0.87, 0.03) + near(vAux.z, 0.78, 0.03));
        } else if (region == 11) tone = eyeball(restN);
        else if (region == 14) tone *= 0.8 + 0.2 * vAux.y;
        float fold = folds(vRest, region) * (region == 6 ? 1.0 : 0.3), grainy = 1.0 - smoothstep(0.004, 0.02, fwidth(vRest.y));
        if (region == 2 || region == 4 || region == 7 || region == 8) { woven = 1.0; cavity = clamp(print.r * 2.0, 0.5, 1.2); tone *= cavity; }
        if (region == 2 || region == 4) {
          tone *= 0.97 + fold * 1.6;
          damp = uSweat * smoothstep(0.52, 0.7, mist(vec3(vRest.x * 3.0, vRest.y * 2.2, uSeed)) * (region == 2 ? smoothstep(1.9, 2.9, vRest.y) + 0.35 : 0.5));
          tone *= 1.0 - damp * 0.2;
        }
        if (region != 11 && vRest.y < 2.6) {
          float low = smoothstep(1.7, 0.1, vRest.y) + (region == 0 ? near(vRest.y, 0.94, 0.16) * step(vRest.y, 1.2) * 0.4 : 0.0) + (region == 4 ? smoothstep(0.0, -0.25, vRest.z) * 0.5 : 0.0);
          float smudge = mist(vRest * vec3(6.0, 4.0, 6.0) + uSeed * 3.0) * 0.65 + mist(vRest * 21.0) * 0.35;
          tone = mix(tone, uSoil * (0.8 + smudge * 0.4), smoothstep(1.02, 1.32, smudge + uGrime * low * 0.8) * (region == 7 ? 0.25 : 0.5));
        }
        diffuseColor.rgb = tone;
        float occlusion = min(vAux.y * 1.12, 1.0); if (region == 0) occlusion = mix(occlusion, 1.0, 0.45 * step(${NECK.toFixed(3)} - 0.1, vRest.y));`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(region == 0 ? 0.28 + carved.b * 0.5 : uRough[region], region == 0 ? 0.26 : 0.6, damp);
        roughnessFactor = mix(roughnessFactor, 0.75, shorn);
        if (region == 1) roughnessFactor = 0.52 + (strand - 0.5) * 0.3;`)
      .replace('#include <normal_fragment_maps>', `
        vec3 acrossX = dFdx(-vViewPosition), acrossY = dFdy(-vViewPosition);
        if (woven > 0.5) {
          vec2 stepX = dFdx(vSheet), stepY = dFdy(vSheet); vec3 q1 = cross(acrossY, normal), q0 = cross(normal, acrossX);
          vec3 along = q1 * stepX.x + q0 * stepY.x, over = q1 * stepX.y + q0 * stepY.y; float most = max(dot(along, along), dot(over, over));
          vec2 bump = (carved.rg * 2.0 - 1.0) * (region == 0 ? 0.9 : 1.15);
          if (most > 0.0) normal = normalize((along * bump.x + over * bump.y) * faceDirection / sqrt(most) + normal);
        }
        float relief = fold * 0.4 + 0.006 * nap + pit;
        if (region == 1) relief += 0.0012 * strand;
        vec3 sideX = cross(acrossY, normal), sideY = cross(normal, acrossX);
        float area = dot(acrossX, sideX) * faceDirection;
        normal = normalize(abs(area) * normal - sign(area) * (dFdx(relief) * sideX + dFdy(relief) * sideY) * 1.2);`)
      .replace('#include <aomap_fragment>', `
        float shut = mix(0.24, 1.0, occlusion);
        vec3 bleed = region == 0 ? pow(vec3(shut), vec3(0.8, 1.04, 1.1)) : vec3(shut);
        reflectedLight.indirectDiffuse *= bleed; reflectedLight.directDiffuse *= mix(vec3(1.0), bleed, 0.6); reflectedLight.indirectSpecular *= shut * shut; reflectedLight.directSpecular *= 1.0 - wet * 0.85; if (region == 1) { reflectedLight.indirectSpecular *= 0.34; reflectedLight.directSpecular *= 0.5; }`)
      .replace('#include <opaque_fragment>', `
        float edge = clamp(1.0 - dot(normalize(vViewPosition), normal), 0.0001, 0.9999);
        float lit = smoothstep(-0.25, 0.75, normal.y) * occlusion;
        outgoingLight += diffuseColor.rgb * (region == 0 ? vec3(1.04, 0.98, 0.95) : vec3(1.0)) * uGlow * pow(1.0 - edge, 1.4) * mix(0.35, 1.0, occlusion);
        if (region == 0) outgoingLight += diffuseColor.rgb * vec3(0.42, 0.24, 0.18) * pow(edge, 2.0) * 0.4;
        else if (region != 1 && region != 11) outgoingLight += diffuseColor.rgb * pow(edge, 3.0) * 0.45 * occlusion;
        if (region == 0) { float shade = dot(outgoingLight, vec3(0.33)) / max(dot(diffuseColor.rgb, vec3(0.33)), 0.02); outgoingLight *= mix(vec3(1.02, 0.98, 0.96), vec3(1.0), smoothstep(0.25, 1.0, shade)); }
        outgoingLight += uRim * pow(edge, 4.0) * lit * (1.0 - wet) * (region == 1 ? 0.14 : 0.3);
        outgoingLight = mix(outgoingLight, vec3(0.5, 0.54, 0.6), clamp(1.0 - opacity, 0.0, 1.0) * 0.6);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'figure';
  return material;
}
