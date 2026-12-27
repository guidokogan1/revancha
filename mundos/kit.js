import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export { T };
export const WIDE = 1600, TALL = 900;
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

const side = (list) => Object.fromEntries(Object.entries(list).map(([key, at]) => [key, V(...at)]));
export const POSES = {
  kick: side({ hip: [0, 0.96, 0], neck: [-0.03, 1.46, -0.1], head: [-0.03, 1.7, -0.17], shL: [-0.21, 1.42, -0.05], elL: [-0.5, 1.34, -0.12], haL: [-0.74, 1.5, -0.24], shR: [0.18, 1.42, -0.12], elR: [0.4, 1.2, 0.1], haR: [0.62, 1.06, 0.26], hiL: [-0.1, 0.93, 0], knL: [-0.15, 0.51, -0.17], ftL: [-0.14, 0.08, 0], hiR: [0.11, 0.93, 0.02], knR: [0.26, 0.56, 0.22], ftR: [0.44, 0.5, 0.62] }),
  dive: side({ hip: [0.1, 1.0, 0], neck: [0.55, 1.28, 0.05], head: [0.78, 1.4, 0.1], shL: [0.44, 1.42, 0], elL: [0.82, 1.68, 0.05], haL: [1.16, 1.9, 0.1], shR: [0.62, 1.12, 0.08], elR: [0.98, 1.3, 0.12], haR: [1.3, 1.62, 0.12], hiL: [0.04, 1.08, 0], knL: [-0.36, 1.0, 0.05], ftL: [-0.72, 0.78, -0.1], hiR: [0.14, 0.92, 0], knR: [-0.16, 0.6, 0.16], ftR: [-0.52, 0.36, 0.02] }),
  stand: side({ hip: [0, 0.94, 0], neck: [0, 1.45, 0.05], head: [0, 1.7, 0.1], shL: [-0.21, 1.41, 0.03], elL: [-0.42, 1.14, 0.05], haL: [-0.4, 0.9, 0.22], shR: [0.21, 1.41, 0.03], elR: [0.42, 1.14, 0.05], haR: [0.42, 0.9, 0.2], hiL: [-0.11, 0.92, 0], knL: [-0.22, 0.5, 0.12], ftL: [-0.26, 0.08, 0], hiR: [0.11, 0.92, 0], knR: [0.22, 0.5, 0.12], ftR: [0.28, 0.08, 0] }),
  run: side({ hip: [0, 0.96, 0], neck: [0.12, 1.46, 0.05], head: [0.2, 1.7, 0.06], shL: [0.08, 1.42, -0.17], elL: [-0.16, 1.18, -0.24], haL: [-0.02, 0.98, -0.3], shR: [0.12, 1.42, 0.2], elR: [0.34, 1.2, 0.28], haR: [0.56, 1.38, 0.22], hiL: [0.03, 0.93, -0.1], knL: [0.38, 0.72, -0.1], ftL: [0.26, 0.3, -0.12], hiR: [0, 0.93, 0.1], knR: [-0.14, 0.52, 0.12], ftR: [-0.52, 0.34, 0.12] }),
};
export const CAST = [
  { pose: 'kick', at: [-1.35, 0, 3.4], turn: -0.42, team: 0, number: '9' },
  { pose: 'dive', at: [0.55, 0, -4.7], turn: 0, team: 2, number: '1' },
  { pose: 'stand', at: [-2.7, 0, -1.7], turn: 0.3, team: 1, number: '4' },
  { pose: 'run', at: [3.5, 0, -0.9], turn: 0.2, team: 1, number: '6' },
  { pose: 'run', at: [-4.7, 0, 0.6], turn: 1.1, team: 0, number: '7' },
];
export const BALL = V(-0.5, 0.17, 2.55), GOAL = { wide: 5.6, high: 2.2, z: -5.2, deep: 1.3 }, MARK = V(2.35, 1.8, -5.2);

export const limb = (a, b, r1, r2, material, sides = 16) => {
  const span = b.clone().sub(a), mesh = new T.Mesh(new T.CylinderGeometry(r2, r1, span.length(), sides), material);
  mesh.position.copy(a).addScaledVector(span, 0.5);
  mesh.quaternion.setFromUnitVectors(V(0, 1, 0), span.normalize());
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};
export const box = (w, h, d, material, x = 0, y = 0, z = 0) => {
  const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};
export const place = (group, { at, turn }) => { group.position.set(...at); group.rotation.y = turn; return group; };
export const arc = (lift = 1.1, bend = 0.9) => new T.QuadraticBezierCurve3(BALL, V((BALL.x + MARK.x) / 2 + bend, 1.4 + lift, -1.6), MARK);
export const paint = (w, h, draw, repeat) => {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  if (repeat) { map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(...repeat); }
  return map;
};
export function net(material, thick = 0.012, step = 0.2) {
  const group = new T.Group(), { wide, high, z, deep } = GOAL, h = wide / 2, bars = [];
  for (let x = -h; x <= h + 0.01; x += step) bars.push([V(x, 0, z - deep), V(x, high * 0.95, z - deep * 0.75)], [V(x, high * 0.95, z - deep * 0.75), V(x, high, z)]);
  for (let y = 0; y <= high; y += step) { const back = z - deep + (deep * 0.25 * y) / high; bars.push([V(-h, y, back), V(h, y, back)], [V(-h, y, back), V(-h, y, z)], [V(h, y, back), V(h, y, z)]); }
  for (let d = step; d < deep * 0.75; d += step) bars.push([V(-h, high, z - d), V(h, high, z - d)], [V(-h, 0, z - d), V(-h, high, z - d)], [V(h, 0, z - d), V(h, high, z - d)]);
  bars.forEach(([a, b]) => { const one = limb(a, b, thick, thick, material, 4); one.castShadow = false; group.add(one); });
  return group;
}
export function frame(material, r = 0.07, sides = 16) {
  const { wide, high, z } = GOAL, h = wide / 2, group = new T.Group();
  group.add(limb(V(-h, 0, z), V(-h, high, z), r, r, material, sides), limb(V(h, 0, z), V(h, high, z), r, r, material, sides), limb(V(-h - r, high, z), V(h + r, high, z), r, r, material, sides));
  return group;
}
export function stage({ sky = '#ffffff', fog, sun = '#ffffff', power = 3, from = [5, 9, 6], fill = 0.6, eye = [0.9, 1.9, 8.6], at = [0.1, 1.05, -2], fov = 38, expose = 1, tone = T.ACESFilmicToneMapping, soft = 5, reach = 13, size = [WIDE, TALL], clear }) {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: !!clear });
  renderer.setPixelRatio(1);
  renderer.setSize(...size);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.VSMShadowMap;
  renderer.toneMapping = tone;
  renderer.toneMappingExposure = expose;
  document.querySelector('#art').append(renderer.domElement);
  const scene = new T.Scene(), light = new T.DirectionalLight(sun, power), camera = new T.PerspectiveCamera(fov, size[0] / size[1], 0.05, 400);
  if (!clear) scene.background = new T.Color(sky);
  if (fog) scene.fog = new T.Fog(...fog);
  if (fill) { scene.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = fill; }
  light.position.set(...from);
  light.castShadow = true;
  light.shadow.mapSize.setScalar(4096);
  Object.assign(light.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: 60 });
  light.shadow.radius = soft;
  light.shadow.blurSamples = 16;
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.02;
  scene.add(light, light.target);
  camera.position.set(...eye);
  camera.lookAt(...at);
  return { renderer, scene, camera, light, draw: () => renderer.render(scene, camera) };
}
