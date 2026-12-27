import * as T from 'three';
import { clamp } from './core.js';
import { HAIRS, Player, SKINS, maneOf } from './players.js';

export const CAST = 12, POSES = 5, WIDE = 3.1, HIGH = 5.9;
const CELL = [112, 214], PLAIN = ['#23262e', '#b9b3a4', '#44576f', '#6d3d38'], PANTS = ['#27303f', '#1d1e24', '#3a4254', '#54493d'];
export const photo = { value: null };
const taken = new Map();

const outfit = (kit, i) => {
  const pants = PANTS[i % PANTS.length];
  return i % 3 == 2 ? { shirt: PLAIN[(i / 3) | 0], shorts: pants, socks: pants, collar: PLAIN[(i / 3) | 0] } : { ...kit, shorts: pants, socks: pants };
};

export function photograph(renderer, describe, team, air) {
  const key = [team.name, team.c1, team.c2].join();
  if (taken.has(key)) { photo.value = taken.get(key).texture; return; }
  const { kit } = describe({ st: { n: 'Hincha', num: 1 }, i: 1 }, team), scene = new T.Scene(), sun = new T.DirectionalLight('#fff1dc', 2.6);
  const camera = new T.OrthographicCamera(-(CAST * WIDE) / 2, (CAST * WIDE) / 2, HIGH - 0.1, -0.1, 1, 80);
  camera.position.set(0, 0, 30);
  camera.updateMatrixWorld();
  sun.position.set(-3, 6, 5);
  scene.environment = air;
  scene.environmentIntensity = 0.8;
  scene.add(sun);
  const people = Array.from({ length: CAST }, (_, i) => {
    const skin = SKINS[(i * 7 + 1) % SKINS.length], styles = HAIRS.filter((style) => style != 'bald'), look = { skin, hair: i == 7 ? '#8d8a88' : maneOf(skin, i * 5 + 1), style: styles[(i * 3) % styles.length], boots: '#1a1920', band: false, seed: 40961 * (i + 3) + i };
    const actor = new Player(look, outfit(kit, i), null, false);
    actor.body.material.tones.uWrap.value = 1;
    actor.seed = i;
    actor.body.frustumCulled = false;
    actor.group.position.x = (i - (CAST - 1) / 2) * WIDE;
    scene.add(actor.group);
    return actor;
  });
  const target = new T.WebGLRenderTarget(CELL[0] * CAST, CELL[1] * POSES, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, samples: 4, anisotropy: 4 });
  const clear = new T.Color(), alpha = renderer.getClearAlpha(), { autoClear } = renderer;
  renderer.getClearColor(clear);
  renderer.setClearColor('#000000', 0);
  target.scissorTest = true;
  for (let pose = 0; pose < POSES; pose++) {
    people.forEach((actor, i) => {
      actor.face = pose == 4 ? Math.PI : 0;
      actor.group.rotation.y = actor.face + ((i * 37) % 11 - 5) * 0.06;
      actor.pose(pose == 1 ? { speed: 0, phase: 0, stance: 'arms', top: 1, look: 0, gaze: 0 } : { speed: 0, phase: 0, cheer: pose == 2 || pose == 3 }, 0, pose == 3 ? 0.61 : 0.27);
      actor.group.updateMatrixWorld(true);
    });
    target.viewport.set(0, pose * CELL[1], CELL[0] * CAST, CELL[1]);
    target.scissor.copy(target.viewport);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
  }
  renderer.setRenderTarget(null);
  renderer.setClearColor(clear, alpha);
  renderer.autoClear = autoClear;
  people.forEach((actor) => actor.remove());
  taken.set(key, target);
  if (taken.size > 3) { const [oldest, spare] = taken.entries().next().value; spare.dispose(); taken.delete(oldest); }
  photo.value = target.texture;
}

const VERTEX = `attribute vec4 aFan; uniform float time, hype, night, clear; varying vec2 vCell; varying vec3 vTint; varying float vDeep, vFar;
  void main(){
    vec3 at = instanceMatrix[3].xyz; float seed = aFan.x, who = aFan.y, tall = aFan.z, turn = aFan.w, beat = time * (3.4 + seed * 1.4) + seed * 40.0;
    float keen = step(fract(seed * 7.3), 0.12 + hype * 0.85), leap = max(sin(beat), 0.0) * keen * (0.05 + hype * 0.75), sway = sin(time * 0.7 + seed * 30.0) * 0.05;
    vec3 place = (modelMatrix * vec4(at, 1.0)).xyz, look = cameraPosition - place; vec2 toward = normalize(look.xz);
    float back = step(dot(toward, vec2(sin(turn), cos(turn))), -0.15), up = keen * step(0.35, hype * 1.3 + 0.2 * sin(beat * 0.5));
    float pose = back > 0.5 ? 4.0 : up > 0.5 ? 2.0 + step(0.0, sin(beat * 0.5 + seed * 9.0)) : step(0.62, fract(seed * 17.0));
    float side = fract(seed * 23.0) < 0.5 ? -1.0 : 1.0;
    vec3 across = vec3(toward.y, 0.0, -toward.x), p = at + across * (position.x * ${WIDE.toFixed(2)} + sway * position.y) * tall + vec3(0.0, ((position.y * ${HIGH.toFixed(2)}) - 0.1) * tall + leap, 0.0);
    vCell = vec2((who + 0.5 + position.x * side) / ${CAST}.0, (pose + position.y) / ${POSES}.0);
    vDeep = mix(1.0, mix(1.25, 0.4, smoothstep(0.0, 26.0, at.y)), night) * mix(0.55, 1.0, smoothstep(0.0, 0.35, position.y));
    vTint = vec3(0.82 + 0.3 * fract(seed * 91.0)) * mix(vec3(1.05, 1.0, 0.93), vec3(0.94, 1.0, 1.06), fract(seed * 57.0));
    vec4 view = viewMatrix * modelMatrix * vec4(p, 1.0); vFar = length(view.xyz) - clear;
    gl_Position = projectionMatrix * view;
  }`;
const FRAGMENT = `uniform sampler2D photo; uniform vec3 tone, haze; varying vec2 vCell; varying vec3 vTint; varying float vDeep, vFar;
  void main(){
    vec4 c = texture2D(photo, vCell); if (c.a < 0.42) discard;
    gl_FragColor = vec4(mix(c.rgb / c.a * vTint * vDeep * tone, haze, smoothstep(26.0, 300.0, vFar) * 0.45), 1.0);
    #include <colorspace_fragment>
  }`;

const card = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]];
export function block(seats, uniforms, random) {
  const geometry = new T.InstancedBufferGeometry(), fan = new Float32Array(seats.length * 4), matrix = new T.Matrix4();
  geometry.setAttribute('position', new T.Float32BufferAttribute(card.flatMap(([x, y]) => [x, y, 0]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const mesh = new T.InstancedMesh(geometry, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...uniforms, photo }, vertexShader: VERTEX, fragmentShader: FRAGMENT }), seats.length);
  seats.forEach(([x, y, z, look], i) => {
    mesh.setMatrixAt(i, matrix.makeTranslation(x + (random() - 0.5) * 0.45, y, z + (random() - 0.5) * 0.3));
    fan.set([random(), (random() * CAST) | 0, clamp(0.8 + random() * 0.12, 0, 1), look], i * 4);
  });
  geometry.setAttribute('aFan', new T.InstancedBufferAttribute(fan, 4));
  mesh.computeBoundingSphere();
  mesh.boundingSphere.radius += 5;
  return mesh;
}
