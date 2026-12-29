import * as T from 'three';
import { Muneco } from './muneco.js';
import { KITS, CAST } from './gente.js';
const canvas = document.querySelector('#c'), renderer = new T.WebGLRenderer({ canvas, antialias: true }), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), sky = (scene.background = new T.Color('#9fd2f6')), sun = new T.DirectionalLight('#fff0dc', 2.5), fill = new T.HemisphereLight('#ffffff', '#d9b89a', 1.75), camera = new T.PerspectiveCamera(24, 1, 0.1, 200), aim = new T.Vector3();
sun.position.set(-7, 14, 16); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 9, bottom: -5 }); scene.add(sun, fill);
const GROUND = [new T.ShadowMaterial({ opacity: 0.22 }), new T.MeshStandardMaterial({ color: '#6f9a3c', roughness: 1 })]; const floor = new T.Mesh(new T.CircleGeometry(120, 48), GROUND[0]); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const CREW = { arce: 'El 9', sosa: 'La 7', muro: 'El arquero' }, made = {}; let one;
const GESTURES = [['calm', 'Reposo'], ['grit', 'Foco'], ['awe', 'Sorpresa'], ['joy', 'Festejo'], ['worry', 'Duda'], ['anger', 'Enojo'], ['wink', 'Guiño'], ['sad', 'Triste']];
const VIEWS = { cara: ['Cara', 5.0, 0, 3.7, 0], cuerpo: ['Cuerpo', 3.1, 0, 7.2, 0], juego: ['En juego', 3, 0, 26, 11] };
const me = { who: '', face: 'calm', view: 'cara', turn: 0.35, want: 0.35, far: 0 }, press = (box, value) => box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.value == value));
const act = (dt, now) => { one.keeper = one.guards && me.view == 'juego'; const speed = one.keeper ? 0 : VIEWS[me.view][4]; one.group.rotation.y = one.face = me.turn; one.pose({ speed, velocity: { x: Math.sin(me.turn) * speed, y: Math.cos(me.turn) * speed }, face: me.face }, dt, now); };
const frame = (w, h, view) => { const free = w > 600 ? 0 : 68; camera.setViewOffset(w, h - free, 0, -free, w, h); h -= free; floor.material = GROUND[+(view == 'juego')]; const [, y, , tall] = VIEWS[view], need = tall, wide = (view == 'cara' ? 3.1 : 4) / (w / h); const size = Math.max(need, wide), distance = 24; camera.aspect = w / h; camera.fov = (Math.atan(size / 2 / distance) * 360) / Math.PI; camera.updateProjectionMatrix(); aim.set(0, y, 0); camera.position.set(0, aim.y + (view == 'juego' ? 11 : 0.8), distance); camera.lookAt(aim); };
const gestures = document.querySelector('#gestos'), views = document.querySelector('#vistas'), crew = document.querySelector('#plantel');
GESTURES.forEach(([face, name]) => { const b = document.createElement('button'); b.value = face; b.innerHTML = `<i></i>${name}`; gestures.append(b); });
const stamps = () => {
  camera.clearViewOffset();  renderer.setPixelRatio(1); renderer.setSize(160, 160, false); camera.aspect = 1; camera.fov = 7.4; camera.position.set(0, 5.5, 24); camera.lookAt(0, 5.32, 0); camera.updateProjectionMatrix(); floor.material = GROUND[0]; one.keeper = false; one.group.rotation.y = one.face = 0;
  return GESTURES.map(([face]) => { for (let i = 0; i < 40; i++) one.pose({ speed: 0, face }, 1 / 60, 3.6 + i / 6000); renderer.render(scene, camera); return `url(${canvas.toDataURL('image/jpeg', 0.85)})`; });
};
const choose = (who) => {
  if (who == me.who) return; if (one) one.group.visible = false; me.who = who; const { look, kit, number, keeper } = CAST[who];
  if (!made[who]) { one = new Muneco(look, KITS[kit], number); one.guards = !!keeper; scene.add(one.group); made[who] = { one, faces: stamps() }; }
  one = made[who].one; one.group.visible = true; [...gestures.children].forEach((b, i) => (b.firstChild.style.backgroundImage = made[who].faces[i])); canvas.setAttribute('aria-label', `${CREW[who]} en 3D. Arrastrá o usá las flechas para girarlo`); press(crew, who); fit();
};
Object.entries(CREW).forEach(([who, name]) => { const b = document.createElement('button'); b.value = who; b.textContent = name; crew.append(b); });
crew.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) choose(b.value); });
Object.entries(VIEWS).forEach(([view, [name]]) => { const b = document.createElement('button'); b.value = view; b.textContent = name; views.append(b); });
gestures.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { me.face = b.value; press(gestures, me.face); } });
views.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { me.view = b.value; press(views, me.view); fit(); } });
let drag = null; canvas.addEventListener('pointerdown', (e) => { drag = [e.clientX, me.want]; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', (e) => { if (drag) me.want = drag[1] + (e.clientX - drag[0]) * 0.011; }); ['pointerup', 'pointercancel'].forEach((n) => canvas.addEventListener(n, () => (drag = null)));
canvas.addEventListener('keydown', (e) => { const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (way) { me.want += way * 0.26; e.preventDefault(); } });
const fit = () => { renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); frame(canvas.clientWidth, canvas.clientHeight, me.view); }; addEventListener('resize', fit); choose('arce'); press(gestures, me.face); press(views, me.view);
let last = performance.now(); renderer.setAnimationLoop((t) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; me.turn += (me.want - me.turn) * (calm ? 1 : 1 - Math.exp(-dt * 14)); act(dt, t / 1000); renderer.render(scene, camera); window.LISTO = true; });
