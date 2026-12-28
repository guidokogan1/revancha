import * as T from 'three';

const TRAIL = 14;
export const TONES = {
  fire: { kind: 0, deep: '#1c0410', mid: '#a5160c', hot: '#ff7a14', core: '#ffe27a' },
  wind: { kind: 1, deep: '#04142e', mid: '#0b5f8f', hot: '#22e0c8', core: '#eafff6' },
  bolt: { kind: 2, deep: '#0d0630', mid: '#4a1cb8', hot: '#b44dff', core: '#fff36b' },
};

export const zoneUniforms = () => ({
  zone: { value: 0 }, crack: { value: 0 }, era: { value: 0 }, kind: { value: 0 }, surge: { value: 0 }, wave: { value: 0 }, trailOn: { value: 0 },
  deep: { value: new T.Color() }, midTone: { value: new T.Color() }, hot: { value: new T.Color() }, core: { value: new T.Color() },
  heart: { value: new T.Vector3() }, from: { value: new T.Vector3() }, unview: { value: new T.Matrix4() },
  path: { value: Array.from({ length: TRAIL }, () => new T.Vector4(0, 0, -1, 0)) },
});

export const ZONE = `uniform float zone, crack, era, kind, surge, wave, trailOn; uniform vec3 deep, midTone, hot, core, heart, from; uniform mat4 unview; uniform vec4 path[${TRAIL}];
  float zh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float zn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(zh(i), zh(i + vec2(1.0, 0.0)), f.x), mix(zh(i + vec2(0.0, 1.0)), zh(i + 1.0), f.x), f.y); }
  float zf(vec2 p){ return zn(p) * 0.55 + zn(p * 2.1 + 7.3) * 0.28 + zn(p * 4.3 + 3.1) * 0.17; }
  float zbox(vec2 p, vec2 at, vec2 size){ vec2 q = abs(p - at) - size; return abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)); }
  float zseg(vec3 p, vec3 a, vec3 b){ vec3 v = b - a; return length(p - a - v * clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0)); }
  float zlines(vec2 m){
    vec2 s = vec2(min(m.x, 100.0 - m.x), m.y); float d = zbox(m, vec2(50.0, 32.0), vec2(50.0, 32.0)), inside = step(-0.2, min(s.x, min(m.y, 64.0 - m.y)));
    d = min(d, mix(9.0, min(abs(m.x - 50.0), abs(length(m - vec2(50.0, 32.0)) - 8.5)), inside));
    d = min(d, mix(9.0, min(zbox(s, vec2(8.0, 32.0), vec2(8.0, 18.0)), zbox(s, vec2(3.0, 32.0), vec2(3.0, 9.0))), inside));
    return min(d, s.x > 16.0 ? abs(length(s - vec2(11.0, 32.0)) - 8.5) : 9.0);
  }
  vec3 ztone(float v){ vec3 c = mix(deep, midTone, smoothstep(0.0, 0.4, v)); c = mix(c, hot, smoothstep(0.35, 0.72, v)); return mix(c, core, smoothstep(0.76, 1.0, v)); }
  vec3 zworld(vec3 way){
    vec3 goal = vec3(118.0, 5.0, 32.0) - from; float reach = goal.x / max(way.x, 0.04); vec2 q = (vec2(way.z, way.y) * reach - goal.zy) / 13.0; float r = length(q), a = atan(q.y, q.x), b = atan(q.x, q.y), v;
    if (kind < 0.5) {
      float rise = zf(vec2(b * 2.5, r * 1.3 - era * 1.9)) * 0.6 + zf(vec2(q.x * 1.8, q.y * 1.1 - era * 2.4)) * 0.6;
      v = rise * 0.95 - 0.3 + 0.5 * exp(-abs(r - 1.25 - rise * 0.35) * 2.4) - 0.3 * (1.0 - smoothstep(0.3, 1.0, r)) + 0.12 * smoothstep(1.2, 3.6, r) * rise;
      v = floor(v * 7.0) / 7.0 * 0.75 + v * 0.25;
    } else if (kind < 1.5) {
      float arm = a * 3.0 + log(r + 0.12) * 5.5 - era * 4.5, band = 0.5 + 0.5 * sin(arm + zf(q * 1.6) * 2.6);
      v = 0.14 + pow(band, 2.6) * (0.78 - 0.13 * min(r, 3.4)) + 0.34 * exp(-r * 1.6);
      v = floor(v * 7.0) / 7.0 * 0.7 + v * 0.3;
    } else {
      float cloud = zf(q * 1.5 + vec2(era * 0.5, -era * 0.3) + zn(q * 0.9 - era * 0.4) * 1.6); v = 0.02 + 0.5 * cloud * smoothstep(0.5, 1.8, r) + 0.42 * exp(-abs(r - 1.15 - (zn(vec2(b * 4.0, floor(era * 11.0))) - 0.5) * 0.35) * 5.0); v = floor(v * 7.0) / 7.0 * 0.7 + v * 0.3;
      float beat = floor(era * 11.0);
      for (int i = 0; i < 9; i++) { float n = float(i), turn = n * 0.698 + zh(vec2(n, floor(beat / 3.0))) * 0.9, off = abs(mod(a - turn + (zn(vec2(r * 3.2 + n * 9.0, beat)) - 0.5) * 0.75 + (zn(vec2(r * 9.0, beat + n)) - 0.5) * 0.22 + 3.14159, 6.28318) - 3.14159) * r; float on = step(0.3, zh(vec2(n, beat))) * smoothstep(0.7, 1.1, r); v += on * (0.075 / (off + 0.05)) * 0.62; }
    }
    vec2 g = q * 3.4 - vec2(0.0, era * 1.7), gc = floor(g); float s = zh(gc), spark = step(0.86, s) * (1.0 - smoothstep(0.05, 0.09, length(fract(g) - 0.5 - (vec2(zh(gc + 2.0), zh(gc + 4.0)) - 0.5) * 0.7)));
    return ztone(clamp(v, 0.0, 1.0)) + core * spark * 0.7;
  }
  vec3 zoned(vec3 c, vec2 uv){
    float z = texture2D(depthMap, uv).x; vec4 p = unview * vec4(vec3(uv, z) * 2.0 - 1.0, 1.0); vec3 at = p.xyz / p.w, way = normalize(at - from); if (z > 0.99999 && way.y < -0.02 || at.y < -0.3) { at = from - way * from.y / way.y; z = 0.5; }
    float gray = dot(c, vec3(0.3, 0.59, 0.11)), far = z > 0.99999 ? 150.0 : length(at.xz - heart.xz) + max(at.y, 0.0) * 0.6, edge = wave - far + (zn(at.xz * 0.6 + era) - 0.5) * 3.0;
    if (edge < 0.0 && wave < 390.0) return c + hot * 1.4 * smoothstep(-1.6, 0.0, edge);
    float inside = step(-3.5, at.x) * step(at.x, 100.8 + 3.6 * step(abs(at.z - 32.0), 9.6) * step(at.y, 7.2)) * step(-1.6, at.z) * step(at.z, 65.6) * step(at.y, 9.0), leafy = smoothstep(0.0, 0.05, c.g - max(c.r, c.b)), low = 1.0 - smoothstep(0.05 + leafy * 0.2, 0.12 + leafy * 0.3, at.y); low = max(low, leafy * max(step(100.4, at.x), max(step(at.z, -0.4), step(64.4, at.z))) * step(at.y, 1.6));
    vec3 beyond = zworld(way); float hazy = smoothstep(0.02, 0.35, gray); beyond = mix(beyond * 0.62 + deep * 0.3, beyond, smoothstep(0.02, 0.3, way.y)) + midTone * hazy * 0.05;
    float line = zlines(at.xz), soft = length(at - from) * 0.0011, neon = 1.0 - smoothstep(0.17, 0.2 + soft * 2.0, line), halo = exp(-line * 1.7);
    vec2 toGoal = vec2(100.0, 32.0) - heart.xz, dir = normalize(toGoal); float along = dot(at.xz - heart.xz, dir), side = abs(dot(at.xz - heart.xz, vec2(-dir.y, dir.x)));
    float lane = smoothstep(0.0, 3.0, along) * (1.0 - smoothstep(0.86, 1.0, along / length(toGoal))) * exp(-side * side * 0.22) * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(along * 0.9 - era * 13.0), 3.0));
    float ring = exp(-abs(length(at.xz - heart.xz) - mod(era * 9.0, 14.0)) * 1.8) * (1.0 - mod(era * 9.0, 14.0) / 14.0);
    vec2 seam = abs(fract(at.xz / 4.0) - 0.5); float grid = smoothstep(0.485 - soft, 0.5, max(seam.x, seam.y));
    vec3 floorTone = deep * 0.9 + midTone * (0.05 + 0.14 * gray + 0.2 * grid) + hot * (halo * 0.5 + lane * 0.42 + ring * 0.5) + mix(hot, core, 0.6) * neon * 1.25 + midTone * 0.55 * exp(-max(100.0 - at.x, 0.0) * 0.09);
    vec3 live = c * mix(vec3(1.0), 0.75 + hot * 0.5, 0.42) * 1.06 + midTone * 0.05;
    float frame = min(zseg(at, vec3(100.0, 0.0, 23.0), vec3(100.0, 6.4, 23.0)), min(zseg(at, vec3(100.0, 0.0, 41.0), vec3(100.0, 6.4, 41.0)), zseg(at, vec3(100.0, 6.4, 23.0), vec3(100.0, 6.4, 41.0))));
    live = mix(live, mix(hot, core, 0.72) * 1.35, (1.0 - smoothstep(0.42, 0.5, frame)) * step(at.x, 100.6));
    vec3 field = mix(live, floorTone, low), done = mix(beyond, field, inside);
    done += hot * exp(-frame * 1.5) * 0.4 * inside;
    return mix(done, c, 0.0) + hot * 1.2 * exp(-edge * 0.6) * step(wave, 390.0);
  }
  vec3 zstreak(vec3 c, vec2 uv, float ratio){
    vec2 k = vec2(ratio, 1.0); float glow = 0.0, hard = 0.0;
    for (int i = 0; i < ${TRAIL - 1}; i++) {
      vec4 a = path[i], b = path[i + 1]; if (a.z < 0.0 || b.z < 0.0) break;
      vec2 v = (b.xy - a.xy) * k, w = (uv - a.xy) * k; float t = clamp(dot(w, v) / max(dot(v, v), 1e-7), 0.0, 1.0), u = mix(a.w, b.w, t), size = mix(a.z, b.z, t) * (1.0 - u * 0.82);
      vec2 n = w - v * t; float d = length(n) + (zn(vec2(u * 16.0 - era * 14.0, sign(n.x * v.y - n.y * v.x) * 3.0 + kind * 5.0)) - 0.5) * size * (0.35 + u * 1.5);
      hard = max(hard, 1.0 - smoothstep(size * 0.72, size * 0.86, d)); glow = max(glow, (1.0 - u) * exp(-max(d, 0.0) / (size * 1.1)));
      glow = max(glow, (1.0 - smoothstep(size * 0.34, size * 0.46, d)) * 1.9 * (1.0 - u * 0.5));
    }
    vec2 ball = (uv - path[0].xy) * k; float r = length(ball) / max(path[0].z, 1e-4), keep = path[0].z > 0.0 ? smoothstep(0.42, 0.5, r) : 1.0;
    vec3 fire = mix(hot, core, smoothstep(0.9, 1.7, glow));
    return mix(c, mix(c + hot * min(glow, 1.0) * 0.7, fire * 1.15, hard), trailOn * keep);
  }
  vec3 zbreak(vec2 uv, float ratio, vec3 plain){
    vec2 k = vec2(ratio, 1.0) * 7.0, q = uv * k, cell = floor(q), best = vec2(0.0), next = vec2(0.0); float near = 9.0, second = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = cell + vec2(x, y), s = g + 0.5 + (vec2(zh(g), zh(g + 9.7)) - 0.5) * 0.92; float d = length(q - s); if (d < near) { second = near; next = best; near = d; best = s; } else if (d < second) { second = d; next = s; } }
    float rim = dot(q - (best + next) * 0.5, normalize(best - next)), wait = length((best / k - path[0].xy) * vec2(ratio, 1.0)) * 0.2 + zh(best) * 0.08, t = clamp((crack - wait) / 0.36, 0.0, 1.0), gone = t * t;
    if (t >= 1.0 || rim < gone * 0.75) return plain + core * 0.9 * (1.0 - smoothstep(0.0, 0.035, abs(rim - gone * 0.75))) * (1.0 - t);
    vec2 slip = (zh(best + 3.1) - 0.5) * vec2(0.05, 0.0) * t + vec2(0.0, gone * 0.12); vec2 look = clamp(uv + slip + (uv - best / k) * t * 0.35, 0.001, 0.999);
    vec3 c = zoned(max(texture2D(map, look).rgb, 0.0), look);
    return c * (1.0 + (zh(best + 5.0) - 0.4) * 0.5 * smoothstep(0.0, 0.08, crack)) + core * (1.0 - smoothstep(0.0, 0.025, rim - gone * 0.75)) * 0.8;
  }`;

export class Zone {
  constructor() { this.shown = null; this.open = 0; this.crack = 0; this.clock = 0; this.points = []; this.glow = 0; }

  follow(special, dt, still, calm) {
    if (special && !special.broke && !special.gone) {
      if (!this.shown || this.crack || this.shown.k !== special.k) Object.assign(this, { shown: { k: special.k }, open: 0, crack: 0, clock: 0, points: [] });
      this.open = calm ? 1 : Math.min(1, this.open + dt / 0.6);
    } else if (this.shown) {
      if (calm) this.shown = null;
      else if (special && special.broke) { this.crack += dt; if (this.crack > 1.15) this.shown = null; }
      else { this.open -= dt / 0.4; if (this.open <= 0) this.shown = null; }
    }
    this.clock += calm ? 0 : dt;
    return !!this.shown;
  }

  feed(uniforms, { camera, seat, heart, flying, ball, dt }) {
    const u = uniforms, on = !!this.shown;
    u.zone.value = on ? 1 : 0;
    if (!on) { u.trailOn.value = 0; return; }
    const tone = TONES[this.shown.k];
    u.kind.value = tone.kind;
    u.deep.value.set(tone.deep); u.midTone.value.set(tone.mid); u.hot.value.set(tone.hot); u.core.value.set(tone.core);
    u.era.value = this.clock;
    u.crack.value = this.crack;
    u.wave.value = this.open >= 1 ? 400 : 1 + this.open ** 2 * 388;
    u.heart.value.copy(heart);
    u.from.value.setFromMatrixPosition(camera.matrixWorld);
    u.unview.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    this.glow += ((flying || this.crack ? 1 : 0) - this.glow) * Math.min(1, dt * 16);
    u.trailOn.value = this.glow * Math.max(0, Math.min(1, (0.6 - this.crack) / 0.35));
    if (flying && (!this.points.length || this.points[0].distanceTo(ball) > 0.8)) this.points.unshift(ball.clone());
    this.points.length = Math.min(this.points.length, 40);
    const list = [seat, ...this.points], up = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), a = new T.Vector3(), b = new T.Vector3();
    const steps = Math.max(1, Math.min(u.path.value.length - 1, Math.floor((list.length + 1) / 2) - 1));
    u.path.value.forEach((slot, i) => {
      const point = list[Math.min(list.length - 1, i * 2)];
      if (!point || i && i * 2 >= list.length + 1) { slot.set(0, 0, -1, 0); return; }
      a.copy(point).project(camera); b.copy(point).addScaledVector(up, 1.15).project(camera);
      if (a.z > 1) { slot.set(0, 0, -1, 0); return; }
      slot.set(a.x / 2 + 0.5, a.y / 2 + 0.5, Math.hypot(b.x - a.x, b.y - a.y) / 2, Math.min(1, i / steps));
    });
  }
}
