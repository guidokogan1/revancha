import * as T from 'three';
import { Muneco } from './muneco.js';
import { LOOK } from './figura.js';
import { KITS, NIGHT, CAST } from './gente.js';
const mode = new URLSearchParams(location.search).get('m') || 'cara', night = mode.startsWith('n');
new T.TextureLoader().load(document.querySelector('#barro').src, (map) => {
  map.wrapS = map.wrapT = T.RepeatWrapping; map.anisotropy = 8; LOOK.earth = map; LOOK.pixel = night;
  const [w, h] = [1600, 900], renderer = new T.WebGLRenderer({ canvas: document.querySelector('#c'), antialias: !night, preserveDrawingBuffer: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.setSize(w, h); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new T.Scene(), sun = new T.DirectionalLight('#ffb876', 4.2), fill = new T.HemisphereLight('#a9b6cc', '#5a4630', 1.5), camera = new T.PerspectiveCamera(24, w / h, 0.1, 300); scene.background = new T.Color('#8d8272'); scene.add(fill);
  sun.position.set(-20, 14, 16); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 }); sun.shadow.normalBias = 0.03; scene.add(sun);
  const floor = new T.Mesh(new T.PlaneGeometry(200, 200), new T.MeshStandardMaterial({ color: '#6b5a3f' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const t0 = performance.now(), made = [], add = (who, x, turn, face, frames, state) => { const { look, kit, number, keeper } = CAST[who], one = new Muneco(look, (night ? NIGHT : KITS)[kit], number, keeper); one.group.position.set(x, 0, 0); one.face = one.group.rotation.y = turn; scene.add(one.group); for (let i = 0; i < frames; i++) one.pose({ speed: 0, face, ...state }, 1 / 60, i / 60); made.push(one); };
  const all = /todos/.test(mode) ? ['arce', 'sosa', 'vega', 'toledo', 'cabrera', 'muro'] : ['arce', 'sosa', 'cabrera', 'muro'];
  if (/todos/.test(mode)) { const moods = { todos: ['calm', 'smile', 'calm', 'grit', 'calm', 'smile'], todosb: ['shout', 'joy', 'awe', 'joy', 'grit', 'sad'], todosc: ['smile', 'calm', 'grit', 'calm', 'shout', 'joy'] }[mode], turns = mode == 'todosc' ? [0.9, 0.9, 0.9, -0.9, -0.9, -0.9] : [0.3, 0.15, 0, 0, -0.15, -0.3]; all.forEach((who, i) => add(who, (i % 3 - 1) * 2.7 + (i > 2 ? 100 : 0), turns[i], moods[i], 40)); made.forEach((one, i) => { one.group.position.set((i % 3 - 1) * 2.8, i > 2 ? -3.2 : 0, i > 2 ? 0.1 : 0); }); floor.visible = false; camera.position.set(0, 3.45, 16); camera.lookAt(0, 3.45, 0); }
  if (/cuerpo/.test(mode)) { all.forEach((who, i) => add(who, (i - 1.5) * 3.6, [0.35, 0.1, -0.1, -0.35][i], ['smile', 'joy', 'grit', 'calm'][i], 40)); camera.position.set(0, 4.6, 17); camera.lookAt(0, 3, 0); }
  if (/cara/.test(mode)) { all.forEach((who, i) => add(who, (i - 1.5) * 2.5, [0.5, 0.15, -0.15, -0.5][i], ['calm', 'smile', 'grit', 'calm'][i], 40)); camera.position.set(0, 5.1, 10); camera.lookAt(0, 4.75, 0); }
  if (/atras/.test(mode)) { all.forEach((who, i) => add(who, (i - 1.5) * 3.6, Math.PI + [0.5, 0.1, -0.1, -0.6][i], 'calm', 40 + i * 9, { speed: i % 2 ? 11 : 0, velocity: { x: 0, y: -11 } })); camera.position.set(0, 5, 17); camera.lookAt(0, 3, 0); }
  renderer.render(scene, camera); window.LISTO = [Math.round(performance.now() - t0), made.map((one) => one.body.geometry.attributes.position.count)];
});
