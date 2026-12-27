import * as T from 'three';
import { W, H, G0, G1, BAR, Builder, KIND, clay, canvasTexture, seeded, clamp, lerp, slices, sectorOf } from './core.js';
import { PLACES } from './places.js';
import { supporter } from './figure.js';
import { pitch } from './pitch.js';
import { land } from './turf.js';
import { WALLS, Blocks, sign, tree, bush, grove, house, flats, cars, traffic, road, parking, garage, church, crane, lamp, birds } from './town.js';
import { skies } from './matter.js';

const SIGNS = ['MATE COSIDO', 'FERRETERÍA TITO', 'PIZZA LA QUINTA', 'RADIO POTRERO', 'YERBA EL ABUELO', 'GASEOSA FÚLBO', 'KIOSCO 24', 'BOTINES PATADÓN'];
const STONE = ['#d8b79a', '#c9a58c', '#e2d3bd', '#b7a6a0', '#c4b7c9', '#dcc6a2'];

export const sky = (place, id) => {
  const real = skies[id], shot = real || { map: { value: null }, ready: { value: 0 }, sun: 0, cover: 1 };
  const material = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { shot: shot.map, ready: shot.ready, frame: { value: new T.Vector3(shot.sun, shot.cover, place.sun ? Math.atan2(place.sun[2][2], place.sun[2][0]) : 0) }, top: { value: new T.Color(place.sky[0]) }, low: { value: new T.Color(place.sky[1]) }, glow: { value: new T.Color(place.sky[2]) }, sun: { value: new T.Vector3(...(place.sun ? [place.sun[2][0] * 1.6, 0.3, place.sun[2][2]] : [-0.72, 0.16, -0.68])).normalize() }, stars: { value: place.stars }, land: { value: new T.Color(place.land) } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vDir; uniform vec3 top, low, glow, sun; uniform vec3 land, frame; uniform float stars, ready; uniform sampler2D shot;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      void main(){
        vec3 d = normalize(vDir); float h = clamp(d.y, 0.0, 1.0);
        vec3 c = mix(low, top, smoothstep(0.0, 0.55, h));
        float s = max(dot(d, sun), 0.0);
        c = mix(c, glow, smoothstep(0.86, 1.0, s) * 0.55);
        if (stars < 0.3) c += glow * (smoothstep(0.996, 0.9985, s) * 3.0 + pow(s, 60.0) * 0.35);
        vec2 q = d.xz / (d.y + 0.18) * 2.4;
        float cloud = noise(q) * 0.6 + noise(q * 2.3) * 0.3 + noise(q * 5.0) * 0.1;
        float thick = smoothstep(0.5, 0.72, cloud), side = noise(q * 2.3 + sun.xz * 0.5) * 0.3 + noise(q + sun.xz * 0.35) * 0.6;
        vec3 puff = mix(glow * 1.08, mix(low, top, 0.35), clamp((side - cloud) * 2.2 + 0.5 + thick * 0.25, 0.0, 1.0));
        c = mix(c, puff, thick * 0.82 * smoothstep(0.02, 0.2, h) * (1.0 - stars * 0.8));
        vec2 g = floor(d.xz / (d.y + 0.3) * 90.0);
        c += step(0.9972, hash(g)) * stars * smoothstep(0.1, 0.4, h) * 0.8;
        if (ready > 0.5) { float high = asin(h) / 1.5708 * 0.85; vec3 t = texture2D(shot, vec2((atan(d.z, d.x) - frame.z) / 6.28318 + frame.x, 1.0 - clamp((1.0 - high - (1.0 - frame.y)) / frame.y, 0.002, 0.996))).rgb; t = pow(t, vec3(2.2)); c = t / (1.0 - min(t, vec3(0.97))); }
        if (d.y < 0.0) c = mix(c, land, smoothstep(0.0, -0.05, d.y));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(new T.SphereGeometry(420, 32, 18), material);
  mesh.renderOrder = -10;
  return mesh;
};

export function goal(side) {
  const group = new T.Group(), post = Object.assign(new Builder(), { as: KIND.paint }), out = side ? 1 : -1, x = side ? W : 0, deep = 3.7, roof = 1.3, r = 0.2;
  [G0, G1].forEach((z) => {
    post.tube(x, BAR / 2, z, r, r, BAR, '#ffffff', 16);
    post.add(new T.CylinderGeometry(0.08, 0.08, roof, 8), x + (out * roof) / 2, BAR, z, '#e4e7ec', 0, 0, Math.PI / 2);
    post.add(new T.CylinderGeometry(0.08, 0.08, Math.hypot(deep - roof, BAR), 8), x + out * (deep + roof) / 2, BAR / 2, z, '#e4e7ec', 0, 0, out * Math.atan2(deep - roof, BAR));
    post.add(new T.CylinderGeometry(0.08, 0.08, deep, 8), x + (out * deep) / 2, 0.08, z, '#e4e7ec', 0, 0, Math.PI / 2);
  });
  post.add(new T.CylinderGeometry(r, r, G1 - G0 + r * 2, 16), x, BAR, 32, '#ffffff', 0, Math.PI / 2);
  post.add(new T.CylinderGeometry(0.08, 0.08, G1 - G0, 8), x + out * deep, 0.08, 32, '#e4e7ec', 0, Math.PI / 2);
  const frame = post.mesh({ rough: 0.35 }), points = [], uv = [], index = [];
  const sheet = (columns, rows, at) => {
    const start = points.length / 3;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) { const [p, q] = at(i / columns, j / rows); points.push(...p); uv.push(...q); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) { const a = start + j * (columns + 1) + i, b = a + columns + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  };
  const long = Math.hypot(deep - roof, BAR);
  sheet(20, 12, (u, v) => [[x + out * lerp(roof, deep, v), BAR * (1 - v), lerp(G0, G1, u)], [u * (G1 - G0), v * long]]);
  sheet(20, 3, (u, v) => [[x + out * roof * v, BAR, lerp(G0, G1, u)], [u * (G1 - G0), v * roof]]);
  [G0, G1].forEach((z) => sheet(6, 10, (u, v) => { const back = lerp(roof, deep, v); return [[x + out * back * u, BAR * (1 - v), z], [back * u, v * BAR]]; }));
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const wave = { hit: { value: new T.Vector3(0, 0, 0) }, power: { value: 0 }, beat: { value: 0 } };
  const net = new T.Mesh(geometry, new T.ShaderMaterial({
    transparent: true, uniforms: wave, side: T.DoubleSide,
    vertexShader: `uniform vec3 hit; uniform float power, beat; varying vec2 vUv; varying float vPush; void main(){ vUv = uv; vec3 p = position; float d = distance(p.yz, hit.yz); float free = smoothstep(0.0, 1.3, abs(p.x - ${x.toFixed(1)})) * smoothstep(0.0, 0.8, p.y); float ripple = exp(-d * d * 0.2) + 0.22 * sin(d * 3.0 - beat * 13.0) * exp(-d * 0.42); vPush = power * ripple * free; p.x += ${out.toFixed(1)} * vPush; p.y += power * 0.18 * ripple * free - free * 0.12 * sin(uv.x * 1.4); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec2 vUv; varying float vPush; void main(){ vec2 g = vUv * 2.4, w = max(fwidth(g), 0.0001), q = abs(fract(g - 0.5) - 0.5); float thick = 0.045; vec2 line = smoothstep(vec2(thick) + w, vec2(thick), q) * min(vec2(1.0), (thick * 2.0 + 0.1) / w); float a = max(line.x, line.y); if (a < 0.02) discard; gl_FragColor = vec4(vec3(1.0), clamp(a, 0.0, 1.0) * 0.8);
      #include <colorspace_fragment>
      }`,
  }));
  net.frustumCulled = false;
  group.add(frame, net);
  frame.layers.enable(1);
  net.layers.enable(1);
  Object.assign(group, { wave, net, frame, solid: frame.material });
  return group;
}

function floodlight(build, glows, beams, x, z, h, lookX, lookZ) {
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => build.add(new T.CylinderGeometry(0.14, 0.22, h, 6), x + a * 0.9, h / 2, z + b * 0.9, '#8d93a5'));
  for (let y = 3; y < h; y += 4) build.slab(x, y, z - 0.9, 1.9, 0.16, 0.16, '#8d93a5').slab(x, y + 2, z + 0.9, 1.9, 0.16, 0.16, '#8d93a5').slab(x - 0.9, y + 1, z, 0.16, 0.16, 1.9, '#8d93a5');
  const turn = Math.atan2(lookX - x, lookZ - z);
  build.box(x, h + 2, z, 8.4, 5.2, 0.7, '#3d4256', turn, 0.3);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const off = (i - 1.5) * 1.9;
    glows.push([x + Math.cos(turn) * off + Math.sin(turn) * 0.8, h + 0.9 + j * 2.1, z - Math.sin(turn) * off + Math.cos(turn) * 0.8]);
  }
  beams.push([x, h + 2, z, lookX, lookZ]);
}

function shafts(beams, tone) {
  const group = new T.Group();
  beams.forEach(([x, y, z, lx, lz]) => {
    const from = new T.Vector3(x, y, z), to = new T.Vector3(lx, 0, lz), long = from.distanceTo(to), geometry = new T.CylinderGeometry(3.2, 21, long, 28, 1, true);
    geometry.translate(0, -long / 2, 0);
    const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { tone: { value: new T.Color(tone) } },
      vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 v = modelViewMatrix * vec4(position, 1.0); vV = normalize(-v.xyz); gl_Position = projectionMatrix * v; }',
      fragmentShader: 'varying vec2 vUv; varying vec3 vN, vV; uniform vec3 tone; void main(){ float soft = pow(clamp(abs(dot(normalize(vN), normalize(vV))), 0.0001, 1.0), 2.2); gl_FragColor = vec4(tone * soft * pow(clamp(vUv.y, 0.0001, 1.0), 1.6) * 0.16, 1.0); }',
    }));
    mesh.position.copy(from);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), to.sub(from).normalize());
    group.add(mesh);
  });
  return group;
}

function cables(points) {
  const list = [];
  for (let i = 0; i < points.length - 1; i++) for (let line = 0; line < 3; line++) for (let k = 0; k < 14; k++) {
    [k / 14, (k + 1) / 14].forEach((t) => { const [a, b] = [points[i], points[i + 1]]; list.push(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - line * 0.5 - Math.sin(Math.PI * t) * 1.5, lerp(a[2], b[2], t) + line * 0.25); });
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(list, 3));
  return new T.LineSegments(geometry, new T.LineBasicMaterial({ color: '#3a3038' }));
}

const glowMap = () => canvasTexture(64, 64, (ctx) => {
  const light = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  light.addColorStop(0, 'rgba(255,255,255,1)');
  light.addColorStop(0.18, 'rgba(255,250,230,.75)');
  light.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 64, 64);
});

const FAN_VERTEX = `const vec2 SHOULDER = vec2(0.315, 1.86); attribute vec3 aShirt, aTrim, aSkin, aHair; attribute float aSeed, part, limb, dark; uniform float time, hype, night;
  varying vec3 vShirt, vTrim, vSkin, vHair, vAt, vN, vSee, vEye; varying float vPart, vSeed, vJoy, vDeep, vDark; varying vec3 vRay;
  void main(){
    vRay = normal; vDark = dark; vec3 p = position, bent = normal; float beat = time * (4.6 + aSeed * 1.6) + aSeed * 40.0, kind = fract(aSeed * 13.0), wide = 0.92 + fract(aSeed * 31.0) * 0.26;
    float keen = step(aSeed, 0.25 + hype * 0.8), leap = sin(beat), jump = max(leap, 0.0) * (0.06 + hype * 0.95) * keen, press = max(-leap, 0.0) * hype * keen * 0.12;
    if (limb >= 0.0) {
      float raise = clamp(keen * (0.2 + hype * 1.1), 0.0, 1.0), side = sign(p.x), a = (-2.7 * raise - 0.3 * (1.0 - raise) + sin(beat * 1.4 + aSeed * 9.0 + side * 0.6) * 0.3 * raise) * limb; mat2 m = mat2(cos(a), -sin(a), sin(a), cos(a));
      vec3 hinge = vec3(side * SHOULDER.x, SHOULDER.y, 0.01), q = p - hinge; q.yz = m * q.yz; bent.yz = m * bent.yz; q.x += side * 0.3 * raise * max(q.y, 0.0) * limb; p = q + hinge;
      p.xz *= mix(wide, 1.0, smoothstep(1.95, 2.1, position.y) * (1.0 - limb));
    } else if ((part > 2.5 && part < 3.5) || (part > 6.5 && part < 7.5)) {
      float raise = clamp(keen * (0.2 + hype * 1.1), 0.0, 1.0), a = -2.75 * raise - 0.35 * (1.0 - raise) + sin(beat * 1.4 + aSeed * 9.0) * 0.3 * raise, open = sign(p.x) * 0.34 * raise; mat2 m = mat2(cos(a), -sin(a), sin(a), cos(a));
      vec3 q = p - vec3(sign(p.x) * 0.4, 1.74, 0.0); q.yz = m * q.yz; bent.yz = m * bent.yz; q.x += open * max(q.y, 0.0); p = q + vec3(sign(p.x) * 0.4 * wide, 1.74, 0.0);
    } else if (part < 0.5) p.xz *= wide;
    if (p.y > 1.9) { float nod = sin(beat * 0.5 + aSeed * 6.0) * 0.09; p.x += nod * (p.y - 1.9); }
    p.y *= 1.0 - press; p.xz *= 1.0 + press * 0.6;
    p.x += sin(beat * 0.5) * 0.05 * max(p.y - 0.3, 0.0); p.y += jump;
    vShirt = aShirt; vTrim = aTrim; vSkin = aSkin; vHair = aHair; vAt = position; vPart = part; vSeed = aSeed; vJoy = clamp(hype * 1.4 * keen, 0.0, 1.0);
    vDeep = mix(1.0, mix(1.3, 0.34, smoothstep(0.0, 26.0, instanceMatrix[3].y)), night);
    vN = normalize(mat3(instanceMatrix) * bent);
    vec4 world = instanceMatrix * vec4(p, 1.0); vEye = cameraPosition - (modelMatrix * world).xyz;
    vec4 view = modelViewMatrix * world; vSee = view.xyz;
    gl_Position = projectionMatrix * view;
  }`;
const FAN_FRAGMENT = `varying vec3 vShirt, vTrim, vSkin, vHair, vAt, vN, vSee, vEye; varying float vPart, vSeed, vJoy, vDeep, vDark; varying vec3 vRay; uniform vec3 tone, haze, back, mouth; uniform float night, clear;
  float oval(vec2 p, vec2 at, vec2 size){ return length((p - at) / size); }
  void main(){
    vec3 c = vSkin, n = normalize(vN); float shut = 1.0, part = floor(vPart + 0.5), kind = fract(vSeed * 13.0), near = 1.0 - smoothstep(0.02, 0.09, fwidth(vAt.y));
    if (part < 0.5 || part == 3.0) {
      float style = fract(vSeed * 3.0);
      c = style < 0.5 ? mix(vShirt, vTrim, smoothstep(-0.12, 0.12, sin(vAt.x * 21.0))) : style < 0.62 ? mix(vShirt, vTrim, smoothstep(0.02, 0.0, abs(vAt.y - 1.5) - 0.13)) : vShirt;
      if (part == 3.0) c = mix(c, vSkin, smoothstep(1.5, 1.46, vAt.y));
      else if (vDark > 0.0) shut = 0.3 + 0.7 * vDark;
      else { shut = mix(0.5, 1.0, smoothstep(0.7, 1.5, vAt.y)) * mix(0.62, 1.0, smoothstep(1.98, 1.78, vAt.y)); c = mix(c, vTrim, smoothstep(1.86, 1.88, vAt.y)); }
    } else if (part == 1.0) {
      vec2 h = (vAt.xy - vec2(0.0, 2.38)) / vec2(0.41, 0.45); float mirror = abs(h.x), front = step(0.05, vAt.z);
      shut = mix(0.55, 1.0, smoothstep(-1.0, -0.35, h.y));
      c = mix(c, c * vec3(1.12, 0.66, 0.56), front * 0.5 * smoothstep(1.0, 0.2, oval(vec2(mirror, h.y), vec2(0.52, -0.2), vec2(0.24, 0.18))));
      c = mix(c, c * vec3(0.92, 0.6, 0.5), front * 0.7 * smoothstep(1.0, 0.7, oval(h, vec2(0.0, -0.1), vec2(0.1, 0.09))));
      float eye = oval(vec2(mirror, h.y), vec2(0.34, 0.1), vec2(0.15, mix(0.21, 0.13, vJoy))), pupil = oval(vec2(mirror, h.y), vec2(0.33, 0.09), vec2(0.105, 0.16));
      c = mix(c, vec3(0.94, 0.93, 0.9), front * smoothstep(1.06, 0.94, eye)); c = mix(c, vec3(0.06, 0.035, 0.03), front * smoothstep(1.08, 0.92, pupil) * smoothstep(1.06, 0.94, eye));
      c = mix(c, vec3(1.0), front * smoothstep(1.1, 0.8, oval(h, vec2(h.x > 0.0 ? 0.37 : -0.29, 0.16), vec2(0.035, 0.045))));
      c = mix(c, vHair * 0.8, front * smoothstep(1.05, 0.9, oval(vec2(mirror, h.y - vJoy * 0.06 + mirror * mirror * 0.4), vec2(0.35, 0.41), vec2(0.19, 0.045))));
      float smile = h.y + 0.46 - h.x * h.x * 0.75, open = 0.03 + vJoy * 0.2;
      c = mix(c, vec3(0.34, 0.07, 0.07), front * smoothstep(0.32, 0.29, mirror) * smoothstep(-open - 0.02, -open, smile * step(smile, 0.0)) * smoothstep(0.035, 0.015, smile));
      c = mix(c, vec3(0.97), front * vJoy * smoothstep(0.26, 0.23, mirror) * smoothstep(-0.075, -0.06, smile) * smoothstep(0.02, 0.0, smile));
    } else if (part > 9.5) {
      shut = 0.35 + 0.65 * vDark;
      if (part == 12.0) c = vHair * (0.8 + 0.4 * max(n.y, 0.0));
      else if (part == 13.0) c = vec3(0.86, 0.84, 0.8);
      else if (part == 14.0) { float far = length(vRay.xy - vec2(0.0, 0.02)); c = mix(vec3(0.05, 0.03, 0.025), vec3(0.9, 0.88, 0.86), smoothstep(0.5, 0.58, far)); c = mix(c, vec3(1.0), smoothstep(0.17, 0.12, distance(vRay.xy, vec2(0.2, 0.24)))); shut = 0.95; }
      else if (part == 15.0) c = vec3(0.3, 0.06, 0.06);
      if (part == 10.0) {
        vec2 h = vAt.xy - mouth.xy; float front = step(mouth.z - 0.12, vAt.z), smile = h.y - h.x * h.x * 5.0 + 0.012, open = 0.012 + vJoy * 0.07;
        c = mix(c, c * vec3(1.1, 0.68, 0.6), front * 0.55 * smoothstep(1.0, 0.6, oval(h, vec2(0.0, 0.004), vec2(0.13, 0.045 + vJoy * 0.04))));
        c = mix(c, vec3(0.3, 0.06, 0.06), front * smoothstep(0.115, 0.105, abs(h.x)) * smoothstep(-open - 0.006, -open, smile) * smoothstep(0.012, 0.004, smile));
        c = mix(c, vec3(0.96), front * vJoy * smoothstep(0.1, 0.09, abs(h.x)) * smoothstep(-0.03, -0.024, smile) * smoothstep(0.006, 0.0, smile));
      }
    } else if (part == 2.0) c = vHair * (0.85 + 0.35 * near * sin(atan(vAt.x, vAt.z + 0.1) * 26.0) * sin(vAt.y * 9.0 + vSeed * 20.0) * 0.6 + 0.2 * n.y);
    else if (part == 4.0) { c = mix(vec3(0.05, 0.08, 0.17), vec3(0.3, 0.24, 0.17), step(0.55, fract(vSeed * 7.0))); shut = 0.55; }
    else if (part == 5.0) c = vec3(0.6);
    if (kind >= 0.74 && part == 2.0) c = vShirt * 0.95;
    float sun = dot(n, normalize(vec3(-0.5, 0.75, 0.5))), key = smoothstep(-0.3, 0.95, sun), edge = pow(clamp(1.0 - dot(n, normalize(vEye)), 0.0001, 1.0), 3.0);
    vec3 light = mix(back * 0.62, vec3(0.34), 0.35) + vec3(1.0, 0.95, 0.86) * key * 0.72 + vec3(0.18) * max(n.y, 0.0);
    c = c * light * shut * vDeep + (part == 1.0 || part == 7.0 || part == 10.0 || part == 11.0 ? c * vec3(0.2, 0.05, 0.02) * (1.0 - key) : vec3(0.0)) + back * edge * 0.42 * shut * smoothstep(-0.3, 0.6, n.y);
    vec3 lit = mix(tone, vec3(1.0, 0.93, 0.84), night * smoothstep(0.5, 1.2, vDeep) * 0.8);
    gl_FragColor = vec4(mix(c * lit, haze, smoothstep(26.0, 300.0, length(vSee) - clear) * 0.45), 1.0);
    #include <colorspace_fragment>
  }`;

const fanShapes = {};
function fanGeometry() {
  if (fanShapes.far) return fanShapes.far;
  const out = { position: [], normal: [], part: [], index: [] };
  const put = (geometry, x, y, z, part) => {
    const start = out.position.length / 3, { position, normal } = geometry.attributes;
    for (let i = 0; i < position.count; i++) { out.position.push(position.getX(i) + x, position.getY(i) + y, position.getZ(i) + z); out.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i)); out.part.push(part); }
    for (let i = 0; i < geometry.index.count; i++) out.index.push(start + geometry.index.getX(i));
  };
  put(new T.LatheGeometry([[0.36, 0.72], [0.4, 0.95], [0.385, 1.3], [0.41, 1.6], [0.36, 1.8], [0.2, 1.93], [0.12, 2.02]].map(([r, y]) => new T.Vector2(r, y)), 7).scale(1.08, 1, 0.78), 0, 0, 0, 0);
  put(new T.SphereGeometry(0.41, 8, 6).scale(1, 1.1, 0.95), 0, 2.38, 0.02, 1);
  put(new T.SphereGeometry(0.455, 8, 3, 0, Math.PI * 2, 0, 1.42).scale(1, 1.1, 1).rotateX(-0.44), 0, 2.43, -0.03, 2);
  [-1, 1].forEach((side) => {
    put(new T.CylinderGeometry(0.11, 0.09, 0.72, 5, 1, true), side * 0.47, 1.42, 0, 3);
    put(new T.SphereGeometry(0.13, 4, 3), side * 0.47, 1.03, 0, 7);
    put(new T.CylinderGeometry(0.17, 0.12, 0.8, 4, 1, true), side * 0.18, 0.42, 0, 4);
  });
  out.limb = out.part.map(() => -1);
  out.dark = out.part.map(() => 0);
  fanShapes.far = out;
  return out;
}

const PEOPLE = [[0, 'curls'], [3, 'crop'], [2, 'long'], [4, 'quiff']], TALL = 0.72;
const personGeometry = (i) => fanShapes[`p${i}`] ||= supporter(...PEOPLE[i], TALL);

const SECTORS = 9;
const apart = ([x, y, z]) => Math.hypot(Math.max(0, -x, x - W), Math.max(0, -z, z - H)) + y * 1.4;
function crowd(spots, share, kit, night, random, place, faces) {
  const ranked = [...spots].sort((a, b) => apart(a) - apart(b)), full = Math.round(ranked.length * share * 0.55), rest = (share * 0.45) / Math.max(1 - share * 0.55, 0.01);
  const seats = ranked.filter((_, i) => random() < (i < full ? 0.94 : rest)), sectors = Array.from({ length: SECTORS }, () => []), stand = new T.Group();
  seats.forEach((seat) => sectors[sectorOf(seat[0], seat[2], SECTORS)].push(seat));
  stand.uniforms = { time: { value: 0 }, clear: { value: 0 }, hype: { value: 0 }, night: { value: night ? 1 : 0 }, tone: { value: new T.Color(night ? (place.stars >= 1 ? '#857bb4' : '#aaa4d6') : '#fff1dc') }, haze: { value: new T.Color(place.fog) }, back: { value: new T.Color(place.rim) } };
  const front = new Set([...seats].sort((a, b) => apart(a) - apart(b)).slice(0, faces)), close = (seat) => front.has(seat);
  sectors.forEach((list) => {
    const near = list.filter(close), far = list.filter((seat) => !close(seat));
    PEOPLE.forEach((_, i) => { const some = near.filter((_, k) => k % PEOPLE.length == i); if (some.length) stand.add(sector(some, stand.uniforms, kit, random, personGeometry(i))); });
    if (far.length) stand.add(sector(far, stand.uniforms, kit, random, fanGeometry()));
  });
  return stand;
}

function sector(seats, uniforms, kit, random, shape) {
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(shape.position, 3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(shape.normal, 3));
  geometry.setAttribute('part', new T.Float32BufferAttribute(shape.part, 1));
  geometry.setAttribute('limb', new T.Float32BufferAttribute(shape.limb, 1));
  geometry.setAttribute('dark', new T.Float32BufferAttribute(shape.dark, 1));
  geometry.setIndex(shape.index);
  const shirt = new Float32Array(seats.length * 3), trim = new Float32Array(seats.length * 3), skin = new Float32Array(seats.length * 3), hair = new Float32Array(seats.length * 3), seed = new Float32Array(seats.length);
  const mesh = new T.InstancedMesh(geometry, new T.ShaderMaterial({ uniforms: { ...uniforms, mouth: { value: new T.Vector3(...(shape.mouth || [0, -9, 0])) } }, vertexShader: FAN_VERTEX, fragmentShader: FAN_FRAGMENT }), seats.length);
  const colors = [kit.c1, kit.c1, kit.c1, kit.c1, kit.c2, kit.c2, '#2b2a38', '#f3e6cf', '#5d7fb8'].map((hex) => new T.Color(hex));
  const tones = ['#f0c49c', '#d89a6a', '#b9784a', '#8a5433', '#f5d3b5'].map((hex) => new T.Color(hex));
  const manes = ['#241a18', '#3b271d', '#5d3b24', '#17131a', '#8c8a90', '#a2713a'].map((hex) => new T.Color(hex));
  const matrix = new T.Matrix4(), place = new T.Vector3(), turn = new T.Quaternion(), size = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  seats.forEach(([x, y, z, look], i) => {
    const s = (shape.mouth ? 1.05 : 0.86) + random() * (shape.mouth ? 0.25 : 0.16);
    matrix.compose(place.set(x + (random() - 0.5) * 0.35, y, z + (random() - 0.5) * 0.25), turn.setFromAxisAngle(up, look + (random() - 0.5) * 0.4), size.set(s, s, s));
    mesh.setMatrixAt(i, matrix);
    const worn = (random() * colors.length) | 0, [one, two] = [colors[0], colors[4]];
    colors[worn].toArray(shirt, i * 3);
    (worn < 4 ? two : worn < 6 ? one : colors[7]).toArray(trim, i * 3);
    tones[(random() * tones.length) | 0].toArray(skin, i * 3);
    manes[(random() * manes.length) | 0].toArray(hair, i * 3);
    seed[i] = random();
  });
  geometry.setAttribute('aShirt', new T.InstancedBufferAttribute(shirt, 3));
  geometry.setAttribute('aTrim', new T.InstancedBufferAttribute(trim, 3));
  geometry.setAttribute('aSkin', new T.InstancedBufferAttribute(skin, 3));
  geometry.setAttribute('aHair', new T.InstancedBufferAttribute(hair, 3));
  geometry.setAttribute('aSeed', new T.InstancedBufferAttribute(seed, 1));
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius += 1.5;
  mesh.computeBoundingSphere();
  return mesh;
}

function flag(x, y, z, kit, size, turn) {
  const uniforms = { time: { value: 0 }, map: { value: canvasTexture(256, 160, (ctx) => {
    ctx.fillStyle = kit.c1;
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = kit.c2;
    ctx.fillRect(0, 54, 256, 52);
    ctx.fillStyle = kit.c1;
    ctx.font = '900 48px "Archivo", "Arial Narrow", sans-serif';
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

export function stadium(st, grass, fans, kit, quality, stamp) {
  const id = st.id, place = PLACES[id], random = seeded(id.length * 977 + 13), root = new T.Group(), near = new T.Group();
  const night = place.stars > 0.3, field = pitch(id, grass, quality ? 17 : 12, stamp), flock = night ? null : birds();
  root.add(sky(place, id), field, near);
  if (flock) root.add(flock);
  root.add(land(id));
  const back = new Builder(), front = new Builder(), blocks = new Blocks(night), lamps = [], glows = [], beams = [], far = [], close = [], flags = [], parked = [], movers = [];
  const plain = (hex) => hex, wall = () => WALLS[(random() * WALLS.length) | 0], stone = () => STONE[(random() * STONE.length) | 0], lit = night ? 0.8 : id == 'potrero' ? 0.35 : 0.1;

  const steps = (target, x, y, z, w, d, tone, turn = 0) => target.slab(x, y / 2, z, w, y, d, tone, turn);
  const terrace = (z0, dir, x0, x1, rows, rise, deep, colors, start = 0.4) => {
    const target = dir < 0 ? back : front, spots = dir < 0 ? far : close, aisles = Math.max(1, Math.round((x1 - x0) / 19));
    for (let r = 0; r < rows; r++) {
      const y = start + r * rise, z = z0 + dir * (r + 0.5) * deep;
      steps(target, (x0 + x1) / 2, y, z, x1 - x0, deep, plain(colors[r % colors.length]));
      for (let x = x0 + 0.7; x < x1 - 0.4; x += 1.25) if (Math.abs((((x - x0) / (x1 - x0)) * aisles) % 1 - 0.5) > 0.045) spots.push([x, y, z, dir < 0 ? 0 : Math.PI]);
    }
    for (let i = 0; i < aisles; i++) for (let r = 0; r < rows; r++) target.slab(lerp(x0, x1, (i + 0.5) / aisles), start + r * rise + 0.12, z0 + dir * (r + 0.5) * deep, 1.5, 0.26, deep * 0.55, '#e8e2d6');
    target.slab((x0 + x1) / 2, start + 0.75, z0 + dir * 0.12, x1 - x0, 0.09, 0.09, '#f2f2f2').slab((x0 + x1) / 2, start + 0.35, z0 + dir * 0.12, x1 - x0, 0.06, 0.06, '#f2f2f2');
    const top = start + rows * rise, edge = z0 + dir * (rows * deep + 0.3);
    if (rows > 5) { target.slab((x0 + x1) / 2, top / 2 + 0.6, edge, x1 - x0, top + 1.2, 0.6, '#cfc6c0'); for (let x = x0; x <= x1; x += 8) target.slab(x, top / 2, edge + dir * 0.9, 1, top, 1.6, '#a59a9c'); }
  };
  const flank = (x0, dir, z0, z1, rows, rise, deep, colors, start = 0.4) => {
    for (let r = 0; r < rows; r++) {
      const y = start + r * rise, x = x0 + dir * (r + 0.5) * deep;
      steps(back, x, y, (z0 + z1) / 2, deep, z1 - z0, plain(colors[r % colors.length]));
      for (let z = z0 + 0.7; z < z1 - 0.4; z += 1.25) if (Math.abs((((z - z0) / (z1 - z0)) * 4) % 1 - 0.5) > 0.05) far.push([x, y, z, (-dir * Math.PI) / 2]);
    }
    const top = start + rows * rise, edge = x0 + dir * (rows * deep + 0.3);
    back.slab(edge, top / 2 + 0.6, (z0 + z1) / 2, 0.6, top + 1.2, z1 - z0, '#cfc6c0');
    for (let z = z0; z <= z1; z += 8) back.slab(edge + dir * 0.9, top / 2, z, 1.6, top, 1, '#a59a9c');
  };
  const boards = (z, turn, target) => {
    for (let i = 0; i < 8; i++) {
      const on = i % 2 == 0, board = sign(i == 3 ? (st.name || '').toUpperCase() : SIGNS[(i + id.length) % SIGNS.length], on ? kit.c1 : '#17141f', on ? (kit.c1.toLowerCase() == '#ffffff' ? '#17141f' : '#ffffff') : '#ffd23f', 12.2, 1.9, { lit: night ? 0.5 : 0 });
      board.position.set(7 + i * 12.4, 1.05, z);
      board.rotation.y = turn;
      target.add(board);
      back.slab(7 + i * 12.4, 1.05, z - 0.12, 12.3, 2.05, 0.16, '#2a2730');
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
        steps(isNear ? front : back, x, y, z, wide, deep + 0.4, i % 6 == 0 ? '#e8e2d6' : plain(colors[r % colors.length]), -tangent);
        if (i % 6 == 0) continue;
        const seats = Math.floor(wide / 1.3), inward = Math.atan2(50 - x, 32 - z);
        for (let k = 0; k < seats; k++) { const off = (k - (seats - 1) / 2) * 1.3; (isNear ? close : far).push([x + Math.cos(tangent) * off, y, z + Math.sin(tangent) * off, inward]); }
      }
    }
  };
  const suburb = (x0, x1, z0, z1, high, dense = 1) => {
    for (let x = x0; x < x1; x += 15) for (let z = z0; z < z1; z += 17) {
      if (random() > dense) { tree(back, x + 6, z + 6, 3 + random() * 1.4, '#5f9a45', random); continue; }
      const w = 9 + random() * 4, h = high[0] + random() ** 2 * (high[1] - high[0]);
      if (h > 11) flats(blocks, back, x + 6, z + 6, w, h, 10, stone(), random); else blocks.tower(x + 6, z + 6, w, h, 10, wall());
    }
  };

  if (id == 'potrero') {
    const green = '#6f9c43';
    let x = -58;
    for (let i = 0; x < 158; i++) {
      const w = 9 + random() * 6, h = random() < 0.35 ? 8.6 + random() * 2 : 5.2 + random() * 1.2;
      if (x > 64 && !movers.shop) { movers.shop = true; parked.push(...garage(back, root, x + 8, -24.5)); x += 17; continue; }
      house(back, x + w / 2, -26 - random(), w - 0.5, h, 9, WALLS[i % WALLS.length], random, 0, lit);
      x += w;
    }
    for (let i = 0; i < 44; i++) blocks.tower(-90 + (i % 22) * 13 + random() * 5, -46 - Math.floor(i / 22) * 16 - random() * 9, 8 + random() * 3, 5 + random() * 8, 9, wall());
    church(back, 22, -58);
    const gap = (hx, hz) => hx > -62 && hx < 162 && hz > -90 && hz < 96;
    for (let ring = 0; ring < 5; ring++) for (let i = 0; i < 46 + ring * 8; i++) {
      const a = ((i + random() * 0.6) / (46 + ring * 8)) * Math.PI * 2, r = 112 + ring * 24 + random() * 12, hx = 50 + Math.cos(a) * r * 1.12, hz = 10 + Math.sin(a) * r;
      if (gap(hx, hz)) continue;
      if (random() < 0.3) tree(back, hx, hz, 3.4 + random() * 2.2, green, random); else blocks.tower(hx, hz, 9 + random() * 6, 5 + random() ** 2 * (8 + ring * 5), 9 + random() * 3, wall(), -a + Math.PI / 2 + (random() - 0.5) * 0.3);
    }
    for (let i = 0; i < 26; i++) tree(back, -60 + random() * 230, -33 - random() * 16, 3 + random() * 1.4, green, random);
    [[-34, -6], [-34, 14], [-34, 36], [-34, 58], [134, -6], [134, 14], [134, 36], [134, 58]].forEach(([hx, hz]) => house(back, hx, hz, 13 + random() * 4, 5.5 + random() * 3.4, 10, wall(), random, hx < 0 ? Math.PI / 2 : -Math.PI / 2, lit));
    road(back, 50, -15.4, 230, 7);
    movers.push(traffic(-70, 170, -15.4, 3));
    parked.push([-20, -12.9, 0], [12, -12.9, 0], [84, -12.9, 0], [106, -12.9, Math.PI], [118, 20, 1.5], [-20, 44, 1.6]);
    [[-15, -8.6, 3.5], [25, -9, 3.2], [73, -9, 3.4], [112, -6, 3.8], [-18, 56, 4.2], [118, 62, 4]].forEach(([tx, tz, s], i) => tree(back, tx, tz, s, i % 3 == 1 ? '#9a78c9' : green, random));
    const posts = [];
    for (let i = 0; i < 7; i++) { const px = -46 + i * 32; back.tube(px, 6, -10.6, 0.16, 0.26, 12, '#7a5a44', 8).slab(px, 11.2, -10.6, 0.2, 0.2, 2.6, '#5c4334'); posts.push([px, 11.4, -10.6]); if (i % 2) lamp(back, lamps, px + 6, -10.4, 0); }
    root.add(cables(posts));
    back.box(50, 1.6, -7.4, 118, 3.2, 0.6, '#ead9bb').box(50, 3.35, -7.4, 118.8, 0.34, 1, '#b8553f');
    for (let i = 0; i < 13; i++) back.box(-8.5 + i * 9.75, 1.75, -7.4, 0.9, 3.5, 0.9, '#d9c39c');
    [['ACÁ NACIÓ TODO', 14.7, 16, kit.c1, '#ffffff'], [(kit.name || 'REVANCHA FC').toUpperCase(), 44.8, 26, '#ffffff', kit.c1], ['EL BARRIO NO SE RINDE', 84, 26, '#2a6fb8', '#ffd23f']].forEach(([text, sx, w, bg, ink]) => {
      const mural = sign(text, bg, ink, w, 2.6, { worn: true, shadow: 'rgba(20,14,24,.35)', sharp: 1024 });
      mural.position.set(sx, 1.68, -6.88);
      root.add(mural);
    });
    [[104.5, 8], [105.6, 9.6], [-5, 52], [-6, 54]].forEach(([tx, tz], i) => back.add(new T.TorusGeometry(0.95, 0.36, 10, 20), tx, 0.36 + (i % 2) * 0.1, tz, '#2a2830', 0, Math.PI / 2));
    [[-6, 14], [-7.4, 17.2], [106, 50], [107.6, 53]].forEach(([cx, cz], i) => { const tone = ['#f2f2f2', '#e8604c', '#3f6fae', '#f2f2f2'][i]; back.slab(cx, 0.95, cz, 1.4, 0.14, 1.3, tone, i).slab(cx - Math.sin(i) * 0.6, 1.7, cz - Math.cos(i) * 0.6, 1.4, 1.3, 0.14, tone, i); [-1, 1].forEach((a) => [-1, 1].forEach((b) => back.slab(cx + a * 0.55, 0.45, cz + b * 0.5, 0.12, 0.9, 0.12, tone))); });
    for (let i = 0; i < 90; i++) { const a = random() * 6.28, sx = 50 + Math.cos(a) * (60 + random() * 12), sz = 32 + Math.sin(a) * (41 + random() * 10); if (sz > -5 && sz < 84) bush(back, sx, sz, 1 + random() * 1.5, random); }
    for (let i = 0; i < 40; i++) far.push([4 + random() * 92, 0, -4.6 - random() * 1.4, 0]);
    for (let i = 0; i < 18; i++) close.push([4 + random() * 92, 0, 69 + random() * 3, Math.PI]);
    for (let i = 0; i < 12; i++) far.push([i % 2 ? 106 + random() * 5 : -6 - random() * 5, 0, 8 + random() * 48, i % 2 ? -Math.PI / 2 : Math.PI / 2]);
  }
  if (id == 'barrio') {
    terrace(-4.6, -1, 14, 86, 5, 0.95, 1.35, ['#c98f58', '#b57e4b'], 0.8);
    terrace(69, 1, 24, 76, 2, 0.9, 1.3, ['#c98f58', '#b57e4b'], 0.6);
    for (let i = 0; i <= 34; i++) back.tube(-6 + i * 3.3, 1.6, -3.7, 0.06, 0.06, 3.2, '#dfe3ea', 6);
    [3.1, 1.6, 0.3].forEach((y) => back.slab(50, y, -3.7, 113, 0.07, 0.07, '#dfe3ea'));
    back.box(-3, 2.6, -8.5, 12, 5.2, 6, '#f3e3c3').box(-3, 5.5, -8, 13, 0.5, 8, kit.c1).box(-3, 1.6, -5.4, 8, 0.24, 1, '#8c5a3a').box(-3, 2.9, -5.48, 8, 2.2, 0.2, '#3a2a2e');
    for (let i = 0; i < 9; i++) back.slab(-7 + i, 4.1, -4.9, 1, 0.12, 1.6, i % 2 ? '#fbf4e6' : kit.c1, 0, 0.35);
    const bar = sign('BUFFET', '#17141f', '#ffd23f', 8, 1.3);
    bar.position.set(-3, 5.55, -3.95);
    root.add(bar);
    flank(107, 1, 3, 61, 5, 0.95, 1.35, ['#c98f58', '#b57e4b'], 0.8);
    boards(-3.2, 0, root);
    road(back, 50, -20, 260, 8);
    movers.push(traffic(-80, 180, -20, 4));
    let x = -72;
    for (let i = 0; x < 172; i++) { const w = 13 + random() * 5; if (i == 4) { parked.push(...garage(back, root, x + 8, -32)); x += 17; continue; } flats(blocks, back, x + w / 2, -34, w - 0.8, 14 + ((i * 7) % 5) * 5 + random() * 3, 12, STONE[i % STONE.length], random); x += w; }
    suburb(-110, 200, -98, -52, [16, 46], 0.94);
    parked.push(...parking(back, -30, 16, 7, 3, random), ...parking(back, 137, 24, 7, 4, random));
    [[-30, 48], [-30, 66], [131, 56], [131, 72]].forEach(([hx, hz]) => flats(blocks, back, hx, hz, 16, 15 + random() * 10, 12, stone(), random, hx < 0 ? Math.PI / 2 : -Math.PI / 2));
    [-58, 160].forEach((hx) => [-6, 14, 34, 54, 74].forEach((hz) => flats(blocks, back, hx, hz, 17, 16 + random() * 16, 13, stone(), random, hx < 0 ? Math.PI / 2 : -Math.PI / 2)));
    [[-13, -1, 3.6], [-15, 34, 4], [113, 2, 3.8], [114, 48, 4.2], [96, -13, 3.6], [8, -14, 3.4]].forEach(([tx, tz, s], i) => tree(back, tx, tz, s, i % 2 ? '#9a78c9' : '#5c9c48', random));
    for (let i = 0; i < 7; i++) lamp(back, lamps, -40 + i * 30, -14.6, Math.PI);
    parked.push([20, -17.2, 0], [30, -17.2, 0], [62, -17.2, 0], [74, -17.2, Math.PI], [104, -17.2, 0]);
  }
  if (id == 'municipal' || id == 'caja') {
    const big = id == 'caja', tones = big ? [kit.c1, kit.c1, '#e9e6f2'] : ['#a3a3b4', '#9595a8'], rows = big ? 18 : 11, rise = big ? 1.25 : 1, start = 1.6, sides = big ? 16 : 8;
    terrace(-6, -1, -6, 106, rows, rise, 1.4, tones, start);
    terrace(71, 1, -6, 106, rows - 3, rise, 1.4, tones, start);
    flank(-8, -1, 0, 64, sides, rise, 1.4, tones, start);
    flank(108, 1, 0, 64, big ? 16 : 6, rise, 1.4, tones, start);
    boards(-4.4, 0, root);
    const top = start + rows * rise;
    if (big) {
      back.box(50, top + 9, -25, 146, 1, 30, '#39426b', 0, 0.06).box(-24, top + 7, 32, 26, 1, 84, '#39426b').box(124, top + 7, 32, 26, 1, 84, '#39426b');
      for (let i = 0; i < 9; i++) { back.box(-14 + i * 16, top + 3, -31, 1, 14, 1, '#6a74a4').slab(-14 + i * 16, top + 8, -24, 0.5, 1.2, 28, '#59628c'); glows.push([-14 + i * 16, top + 7.6, -11]); if (i % 2 == 0) beams.push([-14 + i * 16, top + 7.6, -11, 14 + i * 9, 32]); }
      for (let i = 0; i < 16; i++) house(back, -76 + i * 16.5, -48, 14, 6.5 + random() * 4, 10, ['#f2c230', '#2f7bd0', '#e2483a', '#3c9a78', '#ec8b42', '#e593b1'][i % 6], random, 0, lit);
      [[-60, -84, '#e8a23a'], [6, -90, '#c5412f'], [92, -86, '#e8a23a'], [160, -84, '#2f6fb8']].forEach(([cx, cz, tone]) => crane(back, cx, cz, tone));
      for (let i = 0; i < 60; i++) back.box(-80 + (i % 20) * 13, 1.5 + Math.floor(i / 20) * 3, -70, 12, 2.9, 5, ['#c5412f', '#2f6fb8', '#3c9a78', '#e8a23a', '#7a4a8a'][(random() * 5) | 0]);
    } else {
      [[-19, -16], [119, -16]].forEach(([lx, lz]) => floodlight(back, glows, beams, lx, lz, 30, 50, 32));
      back.box(50, top + 6, -14, 70, 0.7, 17, kit.c1, 0, -0.1);
      for (let i = 0; i < 8; i++) back.slab(16 + i * 9.7, top + 1, -21, 0.6, 11, 0.6, '#e8e2d6');
      road(back, 50, -36, 260, 9);
      movers.push(traffic(-80, 180, -36, 5));
      suburb(-110, 200, -110, -44, [6, 34], 0.92);
    }
    parked.push(...parking(back, -52, -2, 12, 4, random, 0.85), ...parking(back, 152, -2, 12, 4, random, 0.85), ...parking(back, -52, 50, 12, 4, random, 0.8), ...parking(back, 152, 50, 12, 4, random, 0.8));
    [-32, 132].forEach((bx) => { back.box(bx, 2, -14, 4, 4, 4, kit.c1).box(bx, 4.3, -14, 5, 0.5, 5, '#f6ecd8').box(bx, 2.4, -11.9, 2.6, 1.6, 0.2, '#ffd98a'); });
    for (let i = 0; i < 8; i++) { lamp(back, lamps, i < 4 ? -34 : 134, -10 + (i % 4) * 22, i < 4 ? -1.57 : 1.57); tree(back, i < 4 ? -31 : 131, -20 + (i % 4) * 26, 3.4, '#4f8a48', random); }
  }
  if (id == 'tambor' || id == 'coloso') {
    const giant = id == 'coloso', rows = giant ? 27 : 21, deep = giant ? 1.3 : 1.35, ring = 76 + rows * deep, ringZ = 51 + rows * deep;
    if (giant) bowl(76, 51, rows, 1.35, deep, [kit.c1, kit.c1, kit.c2, kit.c1], 2, 12); else bowl(76, 51, rows, 1.45, deep, ['#7fb0b2', '#6c9da2'], 2, 10);
    const ribs = giant ? 40 : 36, tall = giant ? 48 : 38;
    for (let i = 0; i < ribs; i++) {
      const a = (i / ribs) * Math.PI * 2, target = Math.sin(a) > 0.42 ? front : back, cx = Math.cos(a), cz = Math.sin(a);
      target.box(50 + cx * (ring + 2), tall / 2, 32 + cz * (ringZ + 2), 1.4, tall, 2.4, giant ? '#8478b8' : '#d6e8e4', -a);
      target.slab(50 + cx * (ring + 0.6), tall * 0.42, 32 + cz * (ringZ + 0.6), 0.6, tall * 0.8, ((Math.PI * 2) / ribs) * ring, giant ? '#4c4078' : '#5f9296', -a);
      if (giant) target.box(50 + cx * (ring - 6), 47, 32 + cz * (ringZ - 6), 15.6, 0.7, 16, '#43396c', -a + Math.PI / 2, 0.1);
      if (cz < 0.42 && (giant || i % 3 == 0)) glows.push([50 + cx * (giant ? ring - 14 : ring), giant ? 45 : 37, 32 + cz * (giant ? ringZ - 14 : ringZ)]);
      if (cz < 0.3 && i % 5 == 0) beams.push([50 + cx * (ring - 12), giant ? 45 : 37, 32 + cz * (ringZ - 12), 50 + cx * 16, 32 + cz * 10]);
    }
    const apron = new T.Mesh(new T.CircleGeometry(1, 72), new T.MeshStandardMaterial({ color: giant ? '#3d3157' : '#8d5648', roughness: 0.95 }));
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(50, -0.05, 32);
    apron.scale.set(77, 52, 1);
    apron.receiveShadow = true;
    root.add(apron);
    boards(-4.6, 0, root);
    if (giant) {
      const screen = sign('EL COLOSO', '#17141f', '#ffd23f', 30, 9, { lit: 1.3 });
      screen.position.set(50, 33, -37);
      root.add(screen);
      back.box(50, 33, -37.6, 31.4, 10.4, 0.8, '#2a2440');
    } else [[-64, -70], [-46, -76], [150, -72]].forEach(([cx, cz]) => { back.tube(cx, 26, cz, 2.4, 3.6, 52, '#b5553a', 18).tube(cx, 47, cz, 2.6, 2.7, 5, '#f3e3c8', 18); });
    road(back, 50, -96, 340, 14);
    movers.push(traffic(-120, 220, -96, 6));
    suburb(-160, 260, -170, -106, giant ? [26, 70] : [10, 40], 0.95);
    parked.push(...parking(back, -92, -40, 14, 4, random, 0.9), ...parking(back, 192, -40, 14, 4, random, 0.9), ...parking(back, -96, 100, 14, 5, random, 0.9), ...parking(back, 196, 100, 14, 5, random, 0.9));
    for (let i = 0; i < 12; i++) tree(back, -110 + i * 29, -84, 4.4, i % 3 ? '#3f7a52' : '#7a5fa8', random);
    [[-34, -64], [134, -64]].forEach(([bx, bz]) => back.box(bx, 3, bz, 9, 6, 6, kit.c1).box(bx, 6.4, bz, 10, 0.8, 7, '#f6ecd8'));
  }

  const trees = grove([...back.grove, ...front.grove], night ? [0.2, 0.24, 0.36] : id == 'municipal' ? [1.3, 0.95, 0.85] : [2.3, 2.02, 1.5]);
  root.add(trees);
  root.add(slices(back.mesh()), ...blocks.meshes(), cars(parked));
  movers.forEach((lane) => root.add(lane));
  if (front.index.length) near.add(front.mesh());
  const limit = quality ? 4200 : 2300, share = clamp(0.12 + fans * 0.86, 0.1, 1);
  const crowds = [[far, root], [close, near]].filter(([spots]) => spots.length).map(([spots, parent]) => {
    const total = far.length + close.length, mesh = crowd(spots, Math.min(share, limit / total), kit, night, random, place, Math.round((quality ? 760 : 260) * spots.length / total));
    parent.add(mesh);
    return mesh;
  });
  const poles = id == 'potrero' ? [[30, -5.4], [70, -5.2]] : id == 'barrio' ? [[20, -11.6], [50, -11.6], [80, -11.6]] : [[12, -12], [34, -16], [58, -13], [84, -16]];
  poles.forEach(([fx, fz], i) => { const cloth = flag(fx, id == 'potrero' ? 0 : id == 'barrio' ? 4 : 6.5, fz, kit, id == 'potrero' ? 2.6 : 3.4, i % 2 ? 0.2 : -0.15); flags.push(cloth); root.add(cloth); });
  const corners = new Builder();
  [[0, 0], [W, 0], [0, H], [W, H]].forEach(([cx, cz]) => { corners.tube(cx, 1.3, cz, 0.06, 0.06, 2.6, '#fff6df', 8); corners.slab(cx + 0.45, 2.25, cz, 0.9, 0.65, 0.06, kit.c1); });
  root.add(corners.mesh());
  if (beams.length) root.add(shafts(beams, place.sun[0]));
  [[glows, 11, '#fff6dc'], [lamps, night ? 6 : 2.6, night ? '#ffd9a0' : '#ffcf8a']].forEach(([list, size, color]) => {
    if (!list.length) return;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(list.flat(), 3));
    root.add(new T.Points(geometry, new T.PointsMaterial({ map: glowMap(), size, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color })));
  });
  const goals = [goal(0), goal(1)];
  root.add(...goals);
  return { root, near, crowds, flags, goals, place, night, field, movers, flock, trees };
}
