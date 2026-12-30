const canvas = document.querySelector('#lienzo'), ctx = canvas.getContext('2d'), ui = document.querySelector('#ui'), mute = document.querySelector('#sonido');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK = '#070a1c', SKY = '#19d0ff', RED = '#ff2f4d', TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const ease = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, out = (a, b, v) => 1 - (1 - clamp((v - a) / (b - a), 0, 1)) ** 3;
const icon = (name) => `<svg class="ic" viewBox="0 0 256 256" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
const noise = (seed) => { const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

let W = 0, H = 0, wide = false, now = 0, scene = null, clock = 0, shake = 0, flash = 0, invert = 0;
const tally = { goals: 0, shots: 0 };
const pics = {};

function fit() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight; wide = W > H;
  canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

const sound = {
  on: true, hub: null,
  wake() { if (!this.hub) { const Kind = window.AudioContext || window.webkitAudioContext; if (!Kind) return; this.hub = new Kind(); this.air = this.hub.createBuffer(1, this.hub.sampleRate * 2, this.hub.sampleRate); const data = this.air.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1; } if (this.hub.state == 'suspended') this.hub.resume(); },
  gain(level, attack, length) { const node = this.hub.createGain(), t = this.hub.currentTime; node.gain.setValueAtTime(0.0001, t); node.gain.exponentialRampToValueAtTime(level, t + attack); node.gain.exponentialRampToValueAtTime(0.0001, t + length); node.connect(this.hub.destination); return node; },
  wind(from, to, level, attack, length, q = 0.8) { if (!this.on || !this.hub) return; const source = this.hub.createBufferSource(), filter = this.hub.createBiquadFilter(), t = this.hub.currentTime; source.buffer = this.air; source.loop = true; filter.type = 'bandpass'; filter.Q.value = q; filter.frequency.setValueAtTime(from, t); filter.frequency.exponentialRampToValueAtTime(to, t + length); source.connect(filter).connect(this.gain(level, attack, length)); source.start(); source.stop(t + length); },
  tone(from, to, level, length, type = 'sine') { if (!this.on || !this.hub) return; const wave = this.hub.createOscillator(), t = this.hub.currentTime; wave.type = type; wave.frequency.setValueAtTime(from, t); wave.frequency.exponentialRampToValueAtTime(to, t + length); wave.connect(this.gain(level, 0.005, length)); wave.start(); wave.stop(t + length); },
  cut() { this.wind(500, 3200, 0.22, 0.02, 0.28); },
  step() { this.tone(110, 50, 0.16, 0.09); },
  hit() { this.tone(170, 38, 0.7, 0.32); this.wind(2400, 300, 0.5, 0.004, 0.2); },
  zap() { this.tone(1900, 160, 0.06, 0.3, 'sawtooth'); this.wind(5200, 1200, 0.16, 0.01, 0.4, 3); },
  post() { this.tone(860, 820, 0.3, 0.7, 'triangle'); this.tone(1720, 1650, 0.12, 0.5); },
  crowd(level, length) { this.wind(520, 880, level, 0.25, length, 0.5); this.wind(1100, 1500, level * 0.5, 0.3, length, 0.7); },
};
const drawMute = () => { mute.innerHTML = icon(sound.on ? 'soundOn' : 'soundOff'); mute.setAttribute('aria-pressed', sound.on); mute.setAttribute('aria-label', sound.on ? 'Apagar sonido' : 'Prender sonido'); };
const buzz = (ms) => { if (sound.on && navigator.vibrate) navigator.vibrate(ms); };
const kick = (power, light = 0, swap = 0) => { if (calm) return; shake = Math.max(shake, power); flash = Math.max(flash, light); invert = Math.max(invert, swap); };

function picture(name, { at = [0.5, 0.5], zoom = 1, box = [0, 0, W, H], turn = 0, alpha = 1 } = {}) {
  const image = (box[3] > box[2] && pics[`${name}P`]) || pics[name], [x, y, w, h] = box, scale = Math.max(w / image.width, h / image.height) * zoom, iw = image.width * scale, ih = image.height * scale;
  const left = clamp(x + w / 2 - at[0] * iw, x + w - iw, x), top = clamp(y + h / 2 - at[1] * ih, y + h - ih, y);
  ctx.save();
  ctx.globalAlpha = alpha;
  if (turn) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(turn); ctx.scale(1 + Math.abs(turn) * 1.6, 1 + Math.abs(turn) * 1.6); ctx.translate(-x - w / 2, -y - h / 2); }
  ctx.drawImage(image, left, top, iw, ih);
  ctx.restore();
}

function figure(name, x, y, height, { flip = false, turn = 0, squash = 0, alpha = 1, anchor = 1, shade = false, tint = null } = {}) {
  const image = pics[name], h = height, w = (image.width / image.height) * height;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale((flip ? -1 : 1) * (1 + squash * 0.5), 1 - squash);
  ctx.globalAlpha = alpha;
  if (tint) ctx.filter = tint;
  if (shade) { ctx.save(); ctx.globalAlpha = 0.4; ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.4, h * 0.05, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.drawImage(image, -w / 2, -h * anchor, w, h);
  ctx.restore();
}

function rays(x, y, { inner = 0.42, count = 90, color = '#ffffff', alpha = 0.9, thick = 1 } = {}) {
  const beat = calm ? 1 : Math.floor(now * 14), far = Math.hypot(W, H), near = Math.min(W, H) * inner;
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const a = ((i + noise(i * 3.1 + beat)) / count) * TAU, r = near * (1 + noise(i * 7.7 + beat * 1.3) * 0.9), half = 0.0025 + noise(i + beat * 2.7) * 0.012 * thick;
    ctx.moveTo(x + Math.cos(a) * r * (wide ? 1.5 : 1), y + Math.sin(a) * r * (wide ? 1 : 1.4));
    ctx.lineTo(x + Math.cos(a - half) * far, y + Math.sin(a - half) * far);
    ctx.lineTo(x + Math.cos(a + half) * far, y + Math.sin(a + half) * far);
  }
  ctx.fill();
  ctx.restore();
}

function streaks([x, y, w, h], dir, color, alpha = 0.8, count = 26) {
  const beat = calm ? 0 : now * 3.4 * dir;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const long = w * (0.3 + noise(i) * 0.7), at = ((((noise(i * 5.3) + beat * (0.6 + noise(i * 2.2) * 0.8)) % 1.6) + 1.6) % 1.6) - 0.3, thick = 1 + noise(i * 9.1) * h * 0.014;
    ctx.globalAlpha = alpha * (0.35 + noise(i * 4.4) * 0.65);
    ctx.fillRect(x + at * w - long / 2, y + noise(i * 1.7) * h, long, thick);
  }
  ctx.restore();
}

const panel = (points, draw) => { ctx.save(); ctx.beginPath(); points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.save(); ctx.clip(); draw(); ctx.restore(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore(); };

function bolt(points, width, color, seed) {
  const beat = calm ? 1 : Math.floor(now * 20);
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => { const far = i && i < points.length - 1 ? width * 3.2 : 0, a = noise(i * 3.7 + beat + seed) - 0.5, b = noise(i * 9.3 + beat + seed) - 0.5; if (i) ctx.lineTo(x + a * far, y + b * far); else ctx.moveTo(x, y); });
  ctx.stroke();
  ctx.restore();
}

const PHI = (1 + Math.sqrt(5)) / 2, unit = (v) => { const size = Math.hypot(...v); return v.map((n) => n / size); };
const PATCHES = [[0, 1, PHI], [0, 1, -PHI], [0, -1, PHI], [0, -1, -PHI], [1, PHI, 0], [1, -PHI, 0], [-1, PHI, 0], [-1, -PHI, 0], [PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1]].map(unit);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const BALL = PATCHES.map((middle) => {
  const near = PATCHES.filter((other) => other !== middle && dot(other, middle) > 0.4), up = near[0], side = unit([middle[1] * up[2] - middle[2] * up[1], middle[2] * up[0] - middle[0] * up[2], middle[0] * up[1] - middle[1] * up[0]]), over = [side[1] * middle[2] - side[2] * middle[1], side[2] * middle[0] - side[0] * middle[2], side[0] * middle[1] - side[1] * middle[0]];
  return near.map((other) => ({ a: Math.atan2(dot(other, side), dot(other, over)), corner: unit(middle.map((v, k) => v * 2 + other[k])), across: unit(middle.map((v, k) => v + other[k] * 2)) })).sort((one, two) => one.a - two.a);
});
function drawBall(x, y, r, spin = [0, 0], glow = 0) {
  const [ax, ay] = spin, ca = Math.cos(ax), sa = Math.sin(ax), cb = Math.cos(ay), sb = Math.sin(ay);
  const place = ([px, py, pz]) => { const y1 = py * ca - pz * sa, z1 = py * sa + pz * ca; return [px * cb + z1 * sb, y1, z1 * cb - px * sb]; };
  ctx.save();
  ctx.translate(x, y);
  if (glow) { const halo = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 2.4); halo.addColorStop(0, `rgba(90,210,255,${0.85 * glow})`); halo.addColorStop(1, 'rgba(25,120,255,0)'); ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, r * 2.4, 0, TAU); ctx.fill(); }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = '#27305c'; ctx.lineWidth = Math.max(0.8, r * 0.05);
  BALL.forEach((corners) => {
    const seen = corners.map(({ corner }) => place(corner)), depth = seen.reduce((sum, one) => sum + one[2], 0) / 5;
    corners.forEach(({ across }, i) => { const b = place(across); if (seen[i][2] > 0 && b[2] > 0) { ctx.beginPath(); ctx.moveTo(seen[i][0] * r, seen[i][1] * r); ctx.lineTo(b[0] * r, b[1] * r); ctx.stroke(); } });
    if (depth < -0.05) return;
    ctx.beginPath(); seen.forEach(([px, py, pz], i) => { const push = pz < 0 ? 1 / Math.hypot(px, py) : 1; if (i) ctx.lineTo(px * r * push, py * r * push); else ctx.moveTo(px * r * push, py * r * push); }); ctx.closePath(); ctx.fillStyle = '#16204f'; ctx.fill();
  });
  ctx.fillStyle = 'rgba(38,58,150,.42)'; ctx.beginPath(); ctx.arc(0, 0, r * 1.02, 0, TAU); ctx.arc(-r * 0.24, -r * 0.3, r * 1.02, 0, TAU, true); ctx.fill('evenodd');
  ctx.restore();
  ctx.lineWidth = Math.max(1.4, r * 0.09); ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.restore();
}

const GOAL = { half: 3.5, high: 3.1, deep: 1.7, r: 0.17 }, BACK = 3.2;
const SHOTS = {
  mano: { far: 12, size: 0.9, lane: 0.56, reach: 2.05, who: 'Arce', eyes: 'ojos-arce', art: 'tiro', path: [[0.2, 0.3], [0.36, 0.34]], title: 'Zurdazo eléctrico', sway: 1.35 },
  pase: { far: 14, size: 0.84, lane: 0.52, reach: 2.3, who: 'Sosa', eyes: 'ojos-sosa', art: 's-tiro', path: [[0.62, 0.55], [0.42, 0.4]], title: 'Luna azul', sway: 1.5 },
  lejos: { far: 22, size: 0.66, lane: 0.42, reach: 2.7, who: 'Arce', eyes: 'ojos-arce', art: 'tiro', path: [[0.2, 0.3], [0.36, 0.34]], title: 'Zurdazo eléctrico', sway: 1.2 },
};
let view = null;
function lens(shot) {
  const goal = Math.min(W * shot.size, H * (wide ? 1.05 : 9) * shot.size), f = (goal * (shot.far + BACK)) / (GOAL.half * 2), horizon = H * (wide ? 0.42 : 0.47), ground = H * (wide ? 0.86 : 0.79);
  view = { f, horizon, x: 0, y: ((ground - horizon) * BACK) / f, z: -shot.far - BACK, shot };
}
const project = (x, y, z) => { const depth = Math.max(z - view.z, 0.4), k = view.f / depth; return [W / 2 + (x - view.x) * k, view.horizon - (y - view.y) * k, k]; };
const mouthAt = (px, py) => { const k = view.f / -view.z; return [(px - W / 2) / k + view.x, (view.horizon - py) / k + view.y]; };
const quad = (points, color) => { ctx.fillStyle = color; ctx.beginPath(); points.forEach((p, i) => { const [x, y] = project(...p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); ctx.fill(); };

function pitch(slide = 0) {
  const [, line] = project(0, 0, 9), image = pics.fondo, w = Math.max(W * 1.1, (line + 24) * (image.width / image.height)), h = w * (image.height / image.width);
  ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(image, W / 2 - w / 2 - clamp(view.x * 8, W / 2 - w / 2, w / 2 - W / 2), line - h, w, h + 1);
  ctx.fillStyle = '#1d8f3f'; ctx.fillRect(0, line, W, H - line);
  for (let i = -1; i < 14; i++) { const z = 9 - i * 4 - (((slide % 8) + 8) % 8); if (z > view.z + 0.5) quad([[-60, 0, z], [60, 0, z], [60, 0, Math.max(z - 2, view.z + 0.45)], [-60, 0, Math.max(z - 2, view.z + 0.45)]], '#23a046'); }
  ctx.lineCap = 'round';
  ['#0f6b35', '#5fd66f'].forEach((color, tone) => {
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let i = tone; i < 260; i += 2) {
      const z = view.z + 1 + ((((noise(i) * 26 - slide - view.z) % 26) + 26) % 26), [x, y, k] = project((noise(i * 3.3) - 0.5) * 26 + view.x, 0, z), tall = k * 0.05;
      if (x < -20 || x > W + 20 || y > H + 20 || z > 8) continue;
      ctx.moveTo(x - tall * 0.8, y - tall * 0.7); ctx.lineTo(x, y); ctx.lineTo(x + tall * 0.5, y - tall);
    }
    ctx.stroke();
  });
  const dusk = ctx.createLinearGradient(0, line, 0, H); dusk.addColorStop(0, 'rgba(6,18,60,.34)'); dusk.addColorStop(0.3, 'rgba(6,18,60,.04)'); dusk.addColorStop(1, 'rgba(6,18,60,.5)'); ctx.fillStyle = dusk; ctx.fillRect(0, line, W, H - line);
}
function lines() {
  const w = 0.07, stripe = (x0, z0, x1, z1) => (x0 == x1 ? quad([[x0 - w, 0, z0], [x0 + w, 0, z0], [x1 + w, 0, z1], [x1 - w, 0, z1]], '#eafff0') : quad([[x0, 0, z0 + w * 1.6], [x1, 0, z0 + w * 1.6], [x1, 0, z0 - w * 1.6], [x0, 0, z0 - w * 1.6]], '#eafff0'));
  stripe(-40, 0, 40, 0);
  stripe(-7, 0, -7, -5.5); stripe(7, 0, 7, -5.5); stripe(-7, -5.5, 7, -5.5);
  stripe(-17, 0, -17, -16.5); stripe(17, 0, 17, -16.5);
  if (view.z < -17.5) { stripe(-17, -16.5, 17, -16.5); const arc = Array.from({ length: 13 }, (_, i) => { const a = lerp(-0.92, 0.92, i / 12); return [Math.sin(a) * 9.15, 0, -11 - Math.cos(a) * 9.15]; }); arc.slice(1).forEach((to, i) => { const from = arc[i]; if (to[2] > view.z + 1 && from[2] > view.z + 1) quad([from, to, [to[0], 0, to[2] - 0.2], [from[0], 0, from[2] - 0.2]], '#eafff0'); }); }
}
function net(hit) {
  const { half, high, deep } = GOAL, push = hit ? hit.power * Math.exp(-hit.t * 2.6) * (0.55 + 0.45 * Math.cos(hit.t * 13)) + 0.18 : 0;
  const bend = (x, y, z) => { if (!hit) return [x, y, z]; const d = Math.exp(-((x - hit.x) ** 2 + (y - hit.y) ** 2) / 1.5) * push; return [x + (x - hit.x) * d * 0.16, y + (y - hit.y) * d * 0.16 + d * 0.14, z + d * 2.6]; };
  const strand = (from, to, back) => { ctx.beginPath(); for (let i = 0; i <= 8; i++) { const k = i / 8, p = [0, 1, 2].map((a) => lerp(from[a], to[a], k)), [x, y] = project(...(back ? bend(...p) : p)); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); };
  ctx.fillStyle = 'rgba(6,12,44,.34)'; ctx.beginPath(); [[-half, 0], [-half, high], [half, high], [half, 0]].forEach(([x, y], i) => { const p = project(x, y, 0); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.fill();
  ctx.strokeStyle = 'rgba(226,240,255,.62)'; ctx.lineWidth = Math.max(0.8, W * 0.0011);
  const top = high * 0.9;
  for (let i = 0; i <= 20; i++) { const x = -half + (i / 20) * half * 2; strand([x, 0, deep], [x, top, deep], true); strand([x, high, 0], [x, top, deep]); }
  for (let i = 0; i <= 9; i++) { const y = (i / 9) * top; strand([-half, y, deep], [half, y, deep], true); [-half, half].forEach((x) => strand([x, (i / 9) * high, 0], [x, y, deep])); }
}
function posts(ring = 0) {
  const { half, high } = GOAL, path = [[-half, 0], [-half, high], [half, high], [half, 0]].map(([x, y]) => project(x, y, 0)), thick = Math.max(5, path[0][2] * 0.16), jolt = ring ? Math.sin(now * 90) * ring * 4 : 0;
  ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  [[thick + 5, INK, 0], [thick, '#ffffff', 0], [thick * 0.3, '#b7c8ee', thick * 0.3]].forEach(([width, color, off]) => { ctx.lineWidth = width; ctx.strokeStyle = color; ctx.beginPath(); path.forEach(([x, y], i) => (i ? ctx.lineTo(x + jolt + off, y + off) : ctx.moveTo(x + jolt + off, y + off))); ctx.stroke(); });
}

const SIZES = { 'm-vuela': 1.45, 'm-salta': 2.5 };
function leap(from, hand, pose, side, turn, k) {
  const image = pics[pose], [hx, hy] = LOOKS.hands[pose], size = SIZES[pose], mirror = pose == 'm-vuela' ? side * LOOKS.dive : side, dx = (hx - 0.5) * size * (image.width / image.height) * mirror, dy = (hy - 0.5) * size, c = Math.cos(turn), s = Math.sin(turn);
  return { x: lerp(from, hand[0] - (dx * c - dy * s), k), y: Math.max(0.35, lerp(0.95, hand[1] + (dx * s + dy * c), k)), pose, side, turn, size };
}
function keeper(state) {
  const { x, y = 0, pose = 'm-listo', side = 1, turn = 0, size = 2.05, squash = 0 } = state, [px, py, k] = project(x, y, -0.4);
  const shadow = project(x, 0, -0.4);
  ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(shadow[0], shadow[1], k * (pose == 'm-vuela' ? 1.1 : 0.75), k * 0.12, 0, 0, TAU); ctx.fill(); ctx.restore();
  figure(pose, px, py, k * size, { flip: pose == 'm-vuela' ? side * LOOKS.dive < 0 : side < 0, turn, squash, anchor: pose == 'm-listo' ? 1 : 0.5 });
}
const LOOKS = { dive: 1, slide: -1, hands: { 'm-vuela': [0.86, 0.7], 'm-salta': [0.93, 0.06] } };

const flight = (shot, s) => { const { from, to, bend, arc } = shot; return [lerp(from[0], to[0], s) + bend * Math.sin(Math.PI * s) * (1 - s * 0.35), lerp(from[1], to[1], s) + arc * 4 * s * (1 - s), lerp(from[2], 0, s)]; };
function trail(points, wideAt) {
  if (points.length < 3) return;
  const edge = (side) => points.map(([x, y], i) => { const [ax, ay] = points[Math.max(0, i - 1)], [bx, by] = points[Math.min(points.length - 1, i + 1)], size = Math.hypot(bx - ax, by - ay) || 1, half = wideAt(i) * side; return [x + ((ay - by) / size) * half, y + ((bx - ax) / size) * half]; });
  [[1, '#1553ff', 0.75], [0.62, SKY, 0.95], [0.26, '#ffffff', 1]].forEach(([k, color, alpha]) => { ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath(); [...edge(k), ...edge(-k).reverse()].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.fill(); ctx.restore(); });
  bolt(points.filter((_, i) => i % 3 == 0 || i == points.length - 1), Math.max(1.6, wideAt(points.length - 1) * 0.16), '#ffffff', 3);
  bolt(points.filter((_, i) => i % 4 == 0 || i == points.length - 1), Math.max(1.2, wideAt(points.length - 1) * 0.1), '#9fe9ff', 17);
}

const bar = () => `<div class="bar"><div class="a"><span>Bola Fútbol</span></div><em>${scene.after ? 2 : 1}</em><i><span>89'</span></i><em>1</em><div class="z"><span>Halcones</span></div></div>`;
const say = (title, note = '', kind = '', tone = '') => `<div class="say ${kind}" ${tone ? `style="--tone:${tone}"` : ''} role="status">${note ? `<span>${note}</span>` : ''}<b>${title}</b></div>`;
const show = (html) => { ui.innerHTML = html; };

function go(next, data = {}) {
  scene = { ...SCENES[next], name: next, ...data };
  clock = 0;
  if (scene.enter) scene.enter();
}
const chain = (list, end) => { const [first, ...rest] = list; if (!first) { end(); return; } go(first[0], { ...first[1], then: () => chain(rest, end) }); };

const SCENES = {
  inicio: {
    enter() { show(`<div class="brand"><b>Bola Fútbol</b><span>Minuto 89, van 1 a 1</span></div><button class="main" data-do="jugar">${icon('play')}<span>Jugar</span></button>`); },
    draw(t) {
      picture('v', { at: [0.55, 0.3 + (calm ? 0 : Math.sin(t * 0.5) * 0.01)], zoom: 1.04 + (calm ? 0 : Math.sin(t * 0.7) * 0.015) });
      const veil = ctx.createLinearGradient(0, H * 0.55, 0, H); veil.addColorStop(0, 'rgba(7,10,28,0)'); veil.addColorStop(1, INK); ctx.fillStyle = veil; ctx.fillRect(0, 0, W, H);
    },
    press(what) { if (what == 'jugar') { sound.wake(); sound.crowd(0.05, 3); go('carrera'); } },
    key(code) { if (code == 'Enter') this.press('jugar'); },
  },

  carrera: {
    enter() { lens(SHOTS.lejos); sound.cut(); this.beat = 0; show(bar() + say('Arce la lleva', 'Última jugada', 'small')); },
    draw(t) {
      const open = t > 1.5, slow = open ? 0.16 : 1;
      this.run = (this.run || 0) + this.dt * slow;
      const { run } = this, step = run * 3.1, bounce = calm ? 0 : Math.abs(Math.sin(step * Math.PI)), left = Math.floor(step) % 2;
      if (Math.floor(step) != this.beat) { this.beat = Math.floor(step); if (!open) sound.step(); }
      view.x = Math.sin(run * 1.2) * 0.4;
      pitch(-run * 13);
      rays(W / 2, H * 0.46, { inner: 0.5, count: 70, alpha: open ? 0.22 : 0.62 });
      const tall = Math.min(H * (wide ? 1.05 : 0.8), W * 1.5), enter = out(0, 0.35, t);
      const x = W * (wide ? (open ? lerp(0.5, 0.66, out(1.5, 1.9, t)) : 0.5) : 0.5) + (left ? 1 : -1) * W * 0.012 * (1 - bounce), y = H * (wide ? 1.1 : 1.05) - bounce * tall * 0.035 + (1 - enter) * H * 0.4;
      figure('a-corre', x, y, tall, { turn: (left ? 1 : -1) * 0.022 * (0.4 + bounce), squash: (1 - bounce) * 0.018 });
      if (t > 0.95 && t < 1.55) {
        const k = out(0.95, 1.12, t), away = ease(1.42, 1.55, t), high = H * (wide ? 0.42 : 0.24), top = H * 0.13, skew = W * 0.08, x0 = lerp(W, 0, k) - away * W * 1.2;
        panel([[x0 + skew - 20, top], [x0 + W + 40, top - 10], [x0 + W + 40, top + high], [x0 - 20, top + high + 14]], () => { ctx.fillStyle = '#3a0713'; ctx.fillRect(0, top - 20, W, high + 60); picture('r-cara', { box: [0, top - 12, W, high + 30], at: [0.5, 0.42], zoom: 1.02 }); streaks([0, top - 12, W, high + 30], -1, '#ff5a6e', 0.4, 14); });
        if (!this.warned) { this.warned = true; sound.cut(); kick(6); show(bar() + say('Te sale Cabrera', '', 'small', RED)); }
      }
      if (open && !this.asked) {
        this.asked = true;
        const option = (id, name, title, note) => `<button data-do="${id}">${icon(name)}<span><b>${title}</b><span>${note}</span></span></button>`;
        show(`${bar()}<div class="pick">${option('mano', 'run', 'Gambeta', 'Si lo pasás, quedás mano a mano')}${option('pase', 'pass', 'Pase a Sosa', 'Define Sosa, arco un poco más lejos')}${option('lejos', 'shot', 'Tiro de lejos', 'Nadie te marca, pero el arco es chico')}</div>`);
      }
    },
    press(what) {
      if (!this.asked || !SHOTS[what]) return;
      sound.cut(); buzz(10);
      if (what == 'mano') go('gambeta');
      else if (what == 'pase') go('pasa');
      else go('tiro', { shot: SHOTS.lejos });
    },
    key(code) { const pick = { Digit1: 'mano', Digit2: 'pase', Digit3: 'lejos' }[code]; if (pick) this.press(pick); },
  },

  gambeta: {
    enter() { lens(SHOTS.mano); this.side = Math.random() < 0.5 ? -1 : 1; this.when = 0.85 + Math.random() * 0.4; show(bar() + say('Esperá que se tire', 'Mano a mano con Cabrera', 'small', RED)); },
    draw(t) {
      const { side, when } = this, after = t - when, lunge = out(0, 0.5, after);
      if (after > 0 && !this.told) { this.told = true; sound.cut(); kick(5); show(bar() + say(side > 0 ? 'Deslizá a la izquierda' : 'Deslizá a la derecha', 'Se tiró para el otro lado', 'small', '#ffe14a')); }
      if (this.gone != null) { const past = t - this.gone; view.x = -side * out(0, 0.3, past) * 1.4; if (past > 0.3) { chain([['corte', { art: 'a-gambeta', path: [[0.7, 0.4], [0.45, 0.4]], long: 1.05, title: 'Lo dejó pagando' }]], () => go('tiro', { shot: SHOTS.mano })); return; } } else view.x = Math.sin(t * 3) * 0.08;
      pitch(-t * 5);
      rays(W / 2, H * 0.44, { inner: 0.62, count: 60, alpha: 0.35, color: '#ffffff' });
      const swept = this.gone != null ? out(0, 0.3, t - this.gone) : 0, tall = Math.min(H * 0.62, W * (wide ? 0.5 : 1.12)) * (1 + swept * 0.5);
      if (after < 0) figure('r-frena', W / 2 + Math.sin(t * 5.2) * W * 0.05, H * (wide ? 1.05 : 0.86), tall, { turn: Math.sin(t * 5.2) * 0.05 });
      else figure('r-marca', W / 2 + side * lunge * W * 0.2 + side * swept * W, H * (wide ? 0.96 : 0.8), tall * 0.72, { flip: side * LOOKS.slide < 0, turn: side * 0.05 });
      if (after > 0 && this.gone == null) {
        const x = W / 2 - side * W * 0.3, y = H * (wide ? 0.55 : 0.36), beat = calm ? 0 : Math.sin(t * 12) * 6, size = Math.min(W, H) * 0.1;
        ctx.save(); ctx.translate(x - side * beat, y); ctx.scale(-side, 1); ctx.lineJoin = 'round';
        [0, 1].forEach((i) => { ctx.beginPath(); ctx.moveTo(-size * 0.5 + i * size * 0.7, -size); ctx.lineTo(size * 0.4 + i * size * 0.7, 0); ctx.lineTo(-size * 0.5 + i * size * 0.7, size); ctx.lineWidth = size * 0.52; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = size * 0.3; ctx.strokeStyle = '#ffe14a'; ctx.stroke(); });
        ctx.restore();
      }
      if (after > 1.35 && this.gone == null) this.lose();
    },
    lose() { sound.hit(); kick(12, 0.5); go('final', { kind: 'robo' }); },
    dodge(dir) { if (this.gone != null) return; if (clock < this.when) return; if (dir == -this.side) { this.gone = clock; sound.cut(); buzz(20); kick(5); } else this.lose(); },
    down(x, y) { this.from = [x, y]; },
    move(x) { if (this.from && Math.abs(x - this.from[0]) > 36) { const dir = Math.sign(x - this.from[0]); if (clock < this.when) this.from[0] = x; else { this.from = null; this.dodge(dir); } } },
    up() { this.from = null; },
    key(code) { if (code == 'ArrowLeft') this.dodge(-1); if (code == 'ArrowRight') this.dodge(1); },
  },

  pasa: {
    enter() { lens(SHOTS.pase); sound.hit(); kick(5); show(bar() + say('Sosa', 'Arce la toca para', 'small')); },
    draw(t) {
      pitch(-t * 8);
      const mid = H * 0.5, high = H * (wide ? 0.52 : 0.3), slip = out(0.18, 0.42, t), skew = H * 0.06;
      panel([[-20, mid - high - skew], [W + 20, mid - high + skew], [W + 20, mid - 4 + skew * 0.6], [-20, mid - 4 - skew * 0.6]], () => { ctx.fillStyle = '#0c2a86'; ctx.fillRect(0, 0, W, H); streaks([0, mid - high - skew, W, high + skew * 2], 1, '#7fc4ff', 0.6); figure('a-corre', W * 0.32, mid + high * 0.4, high * 1.4, {}); });
      if (slip > 0) panel([[W * (1 - slip) - 20, mid - skew * 0.6 + 4], [W * (2 - slip) + 20, mid + skew * 0.6 + 4], [W * (2 - slip) + 20, mid + high + skew], [W * (1 - slip) - 20, mid + high - skew]], () => picture('ojos-sosa', { box: [0, mid - skew, W, high + skew * 2], at: [0.5, 0.5], zoom: 1.05 }));
      const k = ease(0.1, 0.75, t), x = lerp(W * 0.3, W * 0.72, k), y = lerp(mid - high * 0.25, mid + high * 0.5, k);
      trail(Array.from({ length: 16 }, (_, i) => { const u = Math.max(0, k - (15 - i) * 0.03); return [lerp(W * 0.3, W * 0.72, u), lerp(mid - high * 0.25, mid + high * 0.5, u)]; }), (i) => i * 0.9);
      drawBall(x, y, Math.min(W, H) * 0.06, [t * 14, t * 5], 0.6);
      if (t > 1) go('tiro', { shot: SHOTS.pase });
    },
  },

  tiro: {
    enter() {
      lens(this.shot); this.aim = [0, 1.2]; this.path = []; this.keep = 0; this.read = 0; sound.crowd(0.04, 4);
      show(bar() + say('Dibujá el tiro', `${this.shot.who}, desde la pelota hasta el arco`, 'small top'));
    },
    keeperNow(t) { return Math.sin(t * 1.15 + 0.6) * this.shot.sway; },
    draw(t) {
      const drawn = this.plan(); this.read = drawn ? (this.keys ? 0.25 : Math.min(0.8, this.read + this.dt * 0.6)) : Math.max(0, this.read - this.dt * 2);
      const x = (this.keep = lerp(this.keeperNow(t), drawn ? clamp(drawn.to[0], -3, 3) : 0, this.read)), lean = Math.cos(t * 1.15 + 0.6);
      pitch(); lines(); net(); posts();
      keeper({ x, side: lean > 0 ? 1 : -1, turn: lean * 0.04, squash: calm ? 0 : Math.abs(Math.sin(t * 5)) * 0.03 });
      const start = project(0, GOAL.r, -this.shot.far), plan = drawn;
      if (plan) {
        const dots = Array.from({ length: 26 }, (_, i) => project(...flight(plan, i / 25)));
        trail(dots.map(([a, b]) => [a, b]), (i) => lerp(start[2] * 0.09, 3, i / 25));
        const [ax, ay] = project(plan.to[0], plan.to[1], 0), good = Math.abs(plan.to[0]) < GOAL.half && plan.to[1] < GOAL.high, size = 17 + (calm ? 0 : Math.sin(t * 9) * 2);
        [[9, INK], [4.5, good ? '#ffe14a' : RED]].forEach(([width, color]) => { ctx.lineWidth = width; ctx.strokeStyle = color; ctx.beginPath(); ctx.arc(ax, ay, size, 0, TAU); ctx.moveTo(ax - size * 1.7, ay); ctx.lineTo(ax - size * 0.5, ay); ctx.moveTo(ax + size * 0.5, ay); ctx.lineTo(ax + size * 1.7, ay); ctx.moveTo(ax, ay - size * 1.7); ctx.lineTo(ax, ay - size * 0.5); ctx.moveTo(ax, ay + size * 0.5); ctx.lineTo(ax, ay + size * 1.7); ctx.stroke(); });
      } else if (!this.path.length && !calm) {
        const k = (t % 1.7) / 1.1; if (k < 1) { const [gx, gy] = project(2.3, 2.2, 0); trail(Array.from({ length: 24 }, (_, i) => { const u = ease(0, 1, (k * i) / 23); return [lerp(start[0], gx, u) + Math.sin(u * Math.PI) * W * 0.07, lerp(start[1], gy, u)]; }), (i) => 1 + i * 0.28); }
      }
      const shadow = project(0, 0, -this.shot.far);
      ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(shadow[0], shadow[1], shadow[2] * GOAL.r * 1.15, shadow[2] * GOAL.r * 0.3, 0, 0, TAU); ctx.fill(); ctx.restore();
      drawBall(start[0], start[1], start[2] * GOAL.r, [0.4, 0.3], plan ? 1 : 0.35 + (calm ? 0 : Math.sin(t * 5) * 0.2));
    },
    plan() {
      if (this.keys) return this.make(this.aim, 0);
      if (this.path.length < 3) return null;
      const [ax, ay] = this.path[0], [bx, by] = this.path[this.path.length - 1], long = Math.hypot(bx - ax, by - ay), floor = project(0, 0, 0)[1];
      if (ay - by < Math.max(60, H * 0.08) || by > floor + 26) return null;
      let far = 0; this.path.forEach(([x, y]) => { const off = ((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / long; if (Math.abs(off) > Math.abs(far)) far = off; });
      const bend = Math.abs(far) < long * 0.05 ? 0 : clamp((-far / long) * 8, -2.2, 2.2) * (by < ay ? 1 : -1), [x, y] = mouthAt(bx, by);
      return this.make([clamp(x, -5.6, 5.6), clamp(y, GOAL.r, 5)], -bend);
    },
    make(to, bend) { return { from: [0, GOAL.r, -this.shot.far], to: [...to], bend, arc: 0.35 + this.shot.far * 0.02 }; },
    down(x, y) { this.keys = false; this.path = y > project(0, 0, 0)[1] + 30 ? [[x, y]] : []; },
    move(x, y) { if (!this.path.length) return; const [lx, ly] = this.path[this.path.length - 1]; if (Math.hypot(x - lx, y - ly) > 4) this.path.push([x, y]); },
    up() { const plan = this.plan(); this.path = []; if (plan) this.fire(plan); },
    cancel() { this.path = []; },
    key(code) {
      const step = { ArrowLeft: [-0.35, 0], ArrowRight: [0.35, 0], ArrowUp: [0, 0.3], ArrowDown: [0, -0.3] }[code];
      if (step) { this.keys = true; this.aim = [clamp(this.aim[0] + step[0], -4, 4), clamp(this.aim[1] + step[1], 0.3, 3.6)]; }
      if ((code == 'Enter' || code == 'Space') && this.keys) this.fire(this.plan());
    },
    fire(plan) {
      const { shot, keep, read } = this, [x, y] = plan.to, { half, high } = GOAL, side = Math.sign(x - keep) || 1, gap = Math.abs(x - keep) + Math.max(0, y - 1.9) * 0.55, post = (Math.abs(Math.abs(x) - half) < 0.15 && y < high + 0.15) || (Math.abs(y - high) < 0.15 && Math.abs(x) < half + 0.15);
      const kind = post ? 'palo' : Math.abs(x) > half || y > high ? 'afuera' : gap < shot.reach - Math.abs(plan.bend) * 0.12 ? 'ataja' : 'gol';
      tally.shots++;
      const { who, eyes, art, path, title } = shot;
      sound.zap(); buzz(15);
      chain([['ojos', { mine: eyes, who }], ['corte', { art, path, long: 1.25, title, note: 'Tiro especial', strike: true }]], () => go('vuelo', { shot, plan, keep, side, kind, read }));
    },
  },

  ojos: {
    enter() { sound.cut(); show(''); },
    draw(t) {
      const one = out(0, 0.16, t), two = out(0.34, 0.5, t), skew = H * 0.05, cut = H * 0.5;
      ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); streaks([0, 0, W, cut], 1, '#1c3f9e', 0.6, 22); if (t > 0.34) streaks([0, cut, W, H - cut], -1, '#8c1730', 0.6, 22);
      const strip = (name, top, high, slide, tint, dir) => panel([[slide - 20, top - skew], [slide + W + 20, top + skew], [slide + W + 20, top + high + skew], [slide - 20, top + high - skew]], () => { picture(name, { box: [slide, top - skew, W, high + skew * 2], at: [0.5 + dir * (t * 0.03), 0.5], zoom: 1.08 + t * 0.06 }); streaks([0, top - skew, W, high + skew * 2], dir, tint, 0.45, 16); });
      const high = H * (wide ? 0.4 : 0.3);
      strip(this.mine, cut - high - 6, high, (1 - one) * -W, '#8fdcff', 1);
      if (t > 0.34) { strip('ojos-muro', cut + 6, high, (1 - two) * W, '#ff8a98', -1); if (!this.second) { this.second = true; sound.cut(); kick(4); } }
      if (t > 0.98) this.then();
    },
    tap() { this.then(); },
  },

  corte: {
    enter() { sound.cut(); kick(this.strike ? 4 : 6, 0.35); show(say(this.title, this.note || '')); },
    draw(t) {
      const { art, path: [from, to], long, strike } = this, k = out(0, long * 0.9, t), at = [lerp(from[0], to[0], k), lerp(from[1], to[1], k)];
      picture(art, { at, zoom: lerp(1.22, 1.04, k) + (strike ? ease(long * 0.8, long, t) * 0.25 : 0), turn: lerp(0.035, 0, k) });
      rays(W * 0.5, H * 0.42, { inner: 0.7, count: 60, alpha: 0.5 });
      if (strike && t > long * 0.84 && !this.hit) { this.hit = true; sound.hit(); buzz(40); kick(20, 0.6, 0.09); }
      if (t > long) this.then();
    },
    tap() { if (clock > 0.35) clock = Math.max(clock, this.long * (this.strike ? 0.84 : 1)); },
  },

  vuelo: {
    enter() { this.s = 0; this.past = []; lens(this.shot); this.eye = view.y; this.sky = view.horizon; show(bar()); sound.zap(); },
    draw(t) {
      const { plan, keep, side, kind, shot } = this, { s } = this, slow = s > 0.66 && s < 0.97 ? 0.24 : 1;
      if (!this.ended) this.s = Math.min(1, s + (this.dt / 0.62) * slow);
      const [x, y, z] = flight(plan, this.s);
      const chase = ease(0.12, 0.92, this.s), base = -shot.far - BACK;
      view.z = lerp(base, wide ? Math.max(base, -12) : -8.4, chase); const room = (W / 2 / view.f) * (z - view.z), look = x - side * Math.min(room * 0.62, kind == 'gol' ? 1.7 : 0.9); view.x = lerp(0, look, chase); view.y = lerp(this.eye, 1.7, chase); view.horizon = lerp(this.sky, H * 0.5, chase);
      const spot = project(x, y, z);
      if (!this.ended) { this.past.push([x, y, z]); if (this.past.length > 34) this.past.shift(); }
      pitch(); lines();
      const after = this.ended ? t - this.ended : 0;
      net(this.ended && kind == 'gol' ? { x: plan.to[0], y: plan.to[1], t: after, power: 0.85 } : null);
      const goalBall = this.ended && kind == 'gol' ? [plan.to[0], Math.max(GOAL.r, plan.to[1] - after * after * 6), lerp(0.2, GOAL.deep + 0.35, out(0, 0.14, after))] : null;
      if (goalBall) { const [bx, by, k] = project(...goalBall); drawBall(bx, by, k * GOAL.r * 1.15, [after * 5, 1], 0.6 * Math.exp(-after * 3)); }
      posts(this.ended && kind == 'palo' ? Math.exp(-after * 7) : 0);
      const dive = ease(0.34, 0.98, this.s), gap = Math.abs(plan.to[0] - keep), high = plan.to[1] > 2.05 && gap < 1.5, pose = high ? 'm-salta' : 'm-vuela', turn = high ? side * 0.14 : side * clamp(0.75 - plan.to[1] * 0.42, -0.6, 0.45);
      const short = kind == 'ataja' ? [plan.to[0], plan.to[1]] : [keep + side * Math.max(0.6, Math.min(gap - 1.05, shot.reach + 0.5)), Math.max(0.3, Math.min(plan.to[1], 2.7) - (high ? 0.5 : 0.25))];
      if (this.ended) short[1] -= Math.min(after * 1.5, Math.max(0, short[1] - 0.5));
      if (dive < 0.04) keeper({ x: keep, side }); else keeper(leap(keep, short, pose, side, turn, dive));
      if (!this.ended || kind != 'gol') {
        const points = this.past.map((p) => project(...p));
        if (!this.ended) trail(points.map(([a, b]) => [a, b]), (i) => (points[i][2] * GOAL.r * 0.85 * i) / points.length);
        let at = spot;
        if (this.ended) at = kind == 'ataja' ? project(short[0], short[1], -0.5) : kind == 'palo' ? project(plan.to[0] * (1 - after * 0.5), Math.max(GOAL.r, plan.to[1] + after * 1.5 - after * after * 5), -after * 7) : project(plan.to[0] * (1 + after * 0.4), plan.to[1] + after * 1.5, after * 9);
        if (this.past.length || this.ended) drawBall(at[0], at[1], Math.max(at[2] * GOAL.r * 1.1, 6), [t * 17, t * 6], this.ended ? 0 : 1);
      }
      if (!this.ended && slow < 1) rays(spot[0], spot[1], { inner: 0.36, count: 80, alpha: 0.55 });
      if (this.s >= 1 && !this.ended) {
        this.ended = t;
        if (kind == 'gol') { sound.hit(); sound.crowd(0.34, 3.4); kick(16, 0.75); buzz([40, 40, 90]); tally.goals++; } else if (kind == 'palo') { sound.post(); kick(12, 0.4); } else if (kind == 'ataja') { sound.hit(); kick(14, 0.5); } else sound.crowd(0.12, 1.4);
      }
      if (this.ended && after > (kind == 'gol' ? 0.7 : 0.6)) go('final', { kind, read: this.read, who: shot.who, after: kind == 'gol' });
    },
  },

  final: {
    enter() {
      const how = { gol: ['a-gol', [[0.5, 0.25], [0.5, 0.42]], '¡Goool!', `Gol de ${this.who}, 2 a 1`], ataja: ['m-ataja', [[0.5, 0.35], [0.5, 0.45]], '¡La atajó!', this.read > 0.4 ? 'Te leyó el tiro: dibujalo más rápido' : 'Buscá el palo que deja libre'], palo: ['a-pena', [[0.5, 0.3], [0.5, 0.42]], '¡Al palo!', 'Era un dedo más adentro'], afuera: ['a-pena', [[0.5, 0.3], [0.5, 0.42]], 'Afuera', 'Terminá el trazo adentro del arco'], robo: ['r-robo', [[0.5, 0.3], [0.5, 0.45]], 'Te la sacó', 'Esperá que se tire y salí para el otro lado'] }[this.kind];
      [this.art, this.path, this.title, this.note] = how;
      if (this.kind != 'gol') sound.crowd(0.08, 1.6);
      kick(5, 0.4); buzz(20);
      const count = tally.shots > 1 ? ` · ${tally.goals} de ${tally.shots} tiros` : '';
      show(`${bar()}<div class="end" role="status"><b>${this.title}</b><span>${this.note}${count}</span></div><button class="main" data-do="otra">${icon('again')}<span>Otra vez</span></button>`);
      this.paper = Array.from({ length: 70 }, (_, i) => [noise(i), noise(i * 3.3), noise(i * 7.1), noise(i * 1.9)]);
    },
    draw(t) {
      const k = out(0, 1.6, t), [from, to] = this.path;
      picture(this.art, { at: [lerp(from[0], to[0], k), lerp(from[1], to[1], k)], zoom: lerp(1.25, 1.05, k), turn: lerp(-0.03, 0, k) });
      if (this.kind == 'gol') {
        rays(W / 2, H * 0.36, { inner: 0.66, count: 60, alpha: 0.5 * (1 - ease(0.6, 2, t)) });
        this.paper.forEach(([a, b, c, d]) => { const y = ((b + t * (0.12 + c * 0.2)) % 1.1) * H, x = a * W + Math.sin(t * 2 + d * 9) * 18, w = 5 + c * 7; ctx.save(); ctx.translate(x, y); ctx.rotate(d * 6 + t * (c - 0.5) * 6); ctx.fillStyle = ['#ffffff', SKY, '#ffe14a', '#2b63ff'][Math.floor(d * 4)]; ctx.fillRect(-w / 2, -w * 0.3, w, w * 0.6 * Math.abs(Math.cos(t * 4 + a * 9))); ctx.restore(); });
      }
      const veil = ctx.createLinearGradient(0, H * 0.5, 0, H); veil.addColorStop(0, 'rgba(7,10,28,0)'); veil.addColorStop(1, 'rgba(7,10,28,.92)'); ctx.fillStyle = veil; ctx.fillRect(0, 0, W, H);
    },
    press(what) { if (what == 'otra') { sound.cut(); go('carrera'); } },
    key(code) { if (code == 'Enter') this.press('otra'); },
  },
};

function tick(dt) {
  now += dt; clock += dt; scene.dt = dt;
  ctx.save();
  if (shake > 0.3) { const a = noise(now * 60) - 0.5, b = noise(now * 71 + 5) - 0.5; ctx.translate(W / 2, H / 2); ctx.scale(1 + shake / 500, 1 + shake / 500); ctx.translate(-W / 2 + a * shake, -H / 2 + b * shake); }
  scene.draw(clock);
  ctx.restore();
  if (invert > 0) { ctx.save(); ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (flash > 0.02) { ctx.fillStyle = `rgba(255,255,255,${Math.min(flash, 0.85)})`; ctx.fillRect(0, 0, W, H); }
  shake *= Math.exp(-dt * 9); flash *= Math.exp(-dt * 11); invert -= dt;
}

let last = 0, held = false;
function loop(time) { if (!held) tick(clamp((time - last) / 1000, 0, 0.05)); last = time; requestAnimationFrame(loop); }

let finger = null;
canvas.addEventListener('pointerdown', (e) => { if (finger != null) return; finger = e.pointerId; canvas.setPointerCapture(finger); sound.wake(); if (scene.down) scene.down(e.clientX, e.clientY); else if (scene.tap) scene.tap(); });
canvas.addEventListener('pointermove', (e) => { if (e.pointerId == finger && scene.move) (e.getCoalescedEvents ? [...e.getCoalescedEvents(), e] : [e]).forEach((one) => scene.move && scene.move(one.clientX, one.clientY)); });
canvas.addEventListener('pointerup', (e) => { if (e.pointerId != finger) return; finger = null; if (scene.up) scene.up(); });
canvas.addEventListener('pointercancel', (e) => { if (e.pointerId != finger) return; finger = null; if (scene.cancel) scene.cancel(); else if (scene.up) scene.up(); });
ui.addEventListener('click', (e) => { const button = e.target.closest('[data-do]'); if (button && scene.press) scene.press(button.dataset.do); });
mute.addEventListener('click', () => { sound.on = !sound.on; drawMute(); });
addEventListener('keydown', (e) => { if (e.repeat && !/^Arrow/.test(e.code) || (e.target.closest && e.target.closest('button') && /Enter|Space/.test(e.code))) return; if (scene.key) scene.key(e.code); if (/^Arrow|Space/.test(e.code)) e.preventDefault(); });
addEventListener('resize', () => { fit(); if (view && scene.shot) lens(scene.shot); else if (view) lens(view.shot); });

Object.assign(LOOKS, ARTE.looks);
fit(); drawMute();
Promise.all(Object.entries(ARTE.files).map(async ([name, src]) => { const image = new Image(); image.src = src; await image.decode(); pics[name] = image; })).then(() => {
  go('inicio');
  window.JUGADA = { go, tick, tally, SHOTS, project: (...at) => project(...at), scene: () => scene, clock: () => clock, hold: (on) => { held = on; } };
  requestAnimationFrame((time) => { last = time; loop(time); });
});
