import { POSTER } from './style.js';
import * as T from 'three';
import { W, H, clay, canvasTexture, seeded, clamp, lerp, calm, underSky } from './core.js';
import { PLACES } from './places.js';
import { KIND } from './matter.js';
import { TURF, LAND, turfUniforms } from './turf.js';

export const EDGE = 9;
const WIDE = W + EDGE * 2, DEEP = H + EDGE * 2;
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
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

function pitchTexture(id, grass, scale) {
  const place = PLACES[id], width = Math.round(WIDE * scale), height = Math.round(DEEP * scale);
  return canvasTexture(width, height, (ctx) => {
    const image = ctx.createImageData(width, height), pixels = image.data;
    const [g1, g2, d1] = [place.grass[0], place.grass[1], place.dirt].map(rgb), wear = clamp(1.08 - grass, 0.02, 1);
    const tidy = !['potrero', 'barrio'].includes(id);
    for (let py = 0; py < height; py++) {
      const y = py / scale - EDGE;
      for (let px = 0; px < width; px++) {
        const x = px / scale - EDGE;
        const big = valueNoise(x * 0.09 + 5, y * 0.09 + 9), mid = valueNoise(x * 0.34, y * 0.34), fine = valueNoise(x * 2.6, y * 2.6), grain = valueNoise(x * 7, y * 9);
        const mouth = Math.max(0, 1 - Math.hypot((Math.min(x, W - x) - 2) / 13, (y - 32) / 10)), middle = Math.max(0, 1 - Math.hypot((x - 50) / 15, (y - 32) / 11));
        const bare = big * 0.62 + mid * 0.25 + fine * 0.2 + (mouth * 0.6 + middle * 0.3) * (0.35 + wear * 0.6), cut = lerp(1.28, 0.6, wear), earth = clamp((bare + (grain - 0.5) * 0.12 - cut) * 4.2, 0, 1);
        const stripe = Math.floor((x + 100) / 10) % 2, cross = tidy && id != 'municipal' ? Math.floor((y + 96) / 8) % 2 : 0, mow = (stripe ? 0.55 : -0.55) + (cross ? 0.45 : -0.45) * (tidy && id != 'municipal' ? 1 : 0);
        const dry = clamp((valueNoise(x * 0.16 + 40, y * 0.16) - 0.55) * 2.4, 0, 1) * wear, light = 0.92 + mid * 0.12 + (grain - 0.5) * 0.1 + (fine - 0.5) * 0.1, crumb = 0.82 + mid * 0.2 + (grain - 0.5) * 0.16 + (fine - 0.5) * 0.14;
        const i = (py * width + px) * 4, blend = 0.5 + mow * 0.5;
        for (let k = 0; k < 3; k++) {
          const green = lerp(lerp(g2[k], g1[k], blend) * light, [168, 158, 84][k], dry * (tidy ? 0.1 : 0.4));
          pixels[i + k] = lerp(green, d1[k] * crumb, earth) * (1 - 0.16 * Math.sin(Math.PI * Math.min(1, earth * 1.6)));
        }
        pixels[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  });
}

const FOOT = 48;
export class Ground {
  constructor(renderer, thick) {
    this.renderer = renderer;
    this.map = new T.WebGLRenderTarget(thick ? 1888 : 1180, thick ? 1312 : 820, { depthBuffer: false, format: T.RGBAFormat });
    const shape = new T.PlaneGeometry(1, 1);
    this.prints = new T.InstancedMesh(shape, new T.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 vUv; void main(){ float d = length(vUv); gl_FragColor = vec4(smoothstep(1.0, 0.45, d), 0.0, 0.0, 1.0); }',
    }), FOOT);
    this.prints.frustumCulled = false;
    this.prints.count = 0;
    this.scene = new T.Scene();
    this.scene.add(this.prints);
    this.eye = new T.OrthographicCamera(-WIDE / 2, WIDE / 2, DEEP / 2, -DEEP / 2, 0, 10);
    this.eye.position.z = 5;
    const wipe = new T.Mesh(new T.PlaneGeometry(WIDE, DEEP), new T.MeshBasicMaterial({ color: '#010101', transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendEquation: T.ReverseSubtractEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor }));
    this.fade = new T.Scene();
    this.fade.add(wipe);
    this.queue = [];
    this.faded = 0;
    this.stamp = { value: this.map.texture };
    this.wipe();
  }

  wipe() {
    const color = this.renderer.getClearColor(new T.Color()), alpha = this.renderer.getClearAlpha();
    this.renderer.setRenderTarget(this.map);
    this.renderer.setClearColor('#000000', 1);
    this.renderer.clear();
    this.renderer.setRenderTarget(null);
    this.renderer.setClearColor(color, alpha);
  }

  print(x, z, wide, long, turn) { if (this.queue.length < FOOT) this.queue.push([x, z, wide, long, turn]); }

  update(dt) {
    this.faded += dt;
    if (!this.queue.length && this.faded < 0.4) return;
    const matrix = new T.Matrix4(), at = new T.Vector3(), turned = new T.Quaternion(), size = new T.Vector3(), up = new T.Vector3(0, 0, 1);
    this.renderer.setRenderTarget(this.map);
    if (this.faded >= 0.4) { this.faded = 0; this.renderer.render(this.fade, this.eye); }
    if (this.queue.length) {
      this.queue.forEach(([x, z, wide, long, turn], i) => this.prints.setMatrixAt(i, matrix.compose(at.set(x - 50, 32 - z, 0), turned.setFromAxisAngle(up, turn), size.set(wide, long, 1))));
      this.prints.count = this.queue.length;
      this.prints.instanceMatrix.needsUpdate = true;
      this.renderer.render(this.scene, this.eye);
      this.queue = [];
    }
    this.renderer.setRenderTarget(null);
  }
}

const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
blank.needsUpdate = true;
const SPAN = `vec2(${WIDE.toFixed(1)}, ${DEEP.toFixed(1)})`;

export function pitch(id, grass, scale, stamp = { value: blank }) {
  const material = clay({ map: pitchTexture(id, grass, scale), glow: 0, rough: 0.95 }), base = material.onBeforeCompile;
  material.onBeforeCompile = (shader) => {
    base(shader);
    Object.assign(shader.uniforms, turfUniforms(id), { uStamp: stamp });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlot = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vPlot; uniform sampler2D uStamp;
${TURF}
${LAND}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 spot = vPlot * ${SPAN}; float tread = texture2D(uStamp, vPlot).r;
        vec2 m = vec2(spot.x - ${EDGE}.0, ${DEEP}.0 - spot.y - ${EDGE}.0); float grain = fwidth(m.x) + fwidth(m.y), close = 1.0 - smoothstep(0.04, 0.3, grain), clump = 1.0 - smoothstep(0.12, 0.8, grain);
        float green = clamp((diffuseColor.g - diffuseColor.r) * 9.0, 0.0, 1.0), blade = speck(spot * vec2(9.0, 4.0)) * 0.5 + speck(spot * vec2(21.0, 9.0)) * 0.5;
        vec2 toward = m + uSunWay * 0.2; float tuft = speck(m * 1.5) * 0.45 + speck(m * 4.3) * 0.55, shield = speck(toward * 1.5) * 0.45 + speck(toward * 4.3) * 0.55, broad = speck(m * 0.11 + 6.0) * 0.6 + speck(m * 0.37 + 1.0) * 0.4;
        vec3 lush = diffuseColor.rgb * mix(vec3(1.08, 1.0, 0.86), vec3(0.88, 1.0, 0.94), smoothstep(0.25, 0.75, broad));
        diffuseColor.rgb = mix(diffuseColor.rgb, lush, green);
        diffuseColor.rgb *= 1.0 + clump * clamp((tuft - shield) * 0.55, -0.16, 0.16) * mix(1.0, 0.8, green);
        diffuseColor.rgb *= mix(1.0, mix(0.66, 1.2, blade), close * 0.9);
        float row = m.x / 10.0 + 10.0, side = abs(fract(row * 0.5) - 0.5) * 20.0 - 5.0, rows = smoothstep(-0.12, 0.12, side + (speck(m * 2.0) - 0.5) * 0.3) * 2.0 - 1.0;
        diffuseColor.rgb *= 1.0 + rows * uMow * green;
        vec3 sod = vec3(0.0, 0.0, 0.9), soilPelt = sod, soilTone = vec3(1.0), sodTone = vec3(1.0);
        if (green > 0.001) { sod = peltAt(${KIND.lawn}, m / 5.0); sodTone = worn(${KIND.lawn}, m, 5.0); }
        if (green < 0.999) { soilPelt = peltAt(${KIND.dirt}, m / 6.0); soilTone = worn(${KIND.dirt}, m, 6.0); }
        diffuseColor.rgb *= mix(soilTone, sodTone, green);
        float mud = (1.0 - green) * uDamp * smoothstep(0.3, 0.62, speck(m * 0.31 + 12.0) * 0.7 + speck(m * 1.7) * 0.3); diffuseColor.rgb *= 1.0 - 0.42 * mud;
        float lawn = lawnAt(m); landMatt = 1.0; landPool = 0.0; landDent = vec3(0.0); vec3 outer = vec3(0.0); if (lawn < 0.999) outer = landAt(m, close); diffuseColor.rgb = mix(outer, diffuseColor.rgb, lawn); float wetness = landPool * (1.0 - lawn);
        float matt = mix(landMatt, mix(mix(soilPelt.z, 0.34, mud), 0.86, green), lawn); vec3 bed = mix(landDent, mix(vec3(soilPelt.x, 0.0, soilPelt.y) * (1.0 - 0.5 * mud), vec3(sod.x, 0.0, sod.y), green), lawn);
        float powder = speck(m * 2.3) * 0.5 + speck(m * 7.0) * 0.5, rough = uKind < 0.5 ? 1.0 : uKind < 1.5 ? 0.45 : 0.12, thick = 0.16 + (powder - 0.5) * 0.12 * rough, soft = max(grain * 0.5, 0.012);
        float chalk = 1.0 - smoothstep(thick - soft, thick + soft, chalkAt(m)); chalk *= mix(1.0, smoothstep(0.16, 0.5, speck(m * 0.5 + 20.0) * 0.55 + powder * 0.45), rough) * mix(1.0, 0.72 + 0.45 * blade, close);
        diffuseColor.rgb = mix(diffuseColor.rgb, uInk.rgb * uInk.rgb, chalk * uInk.a);
        diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.56, 0.5, 0.46), vec3(0.62, 0.7, 0.5), green), tread * 0.32);
        ${POSTER ? 'diffuseColor.rgb = mix(uLand, mix(vec3(0.021, 0.2, 0.125), vec3(0.028, 0.255, 0.155), rows * 0.5 + 0.5), smoothstep(-0.02, 0.02, 4.0 - outsideAt(m))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.86, 0.68), 1.0 - smoothstep(0.17 - soft, 0.17 + soft, chalkAt(m)));' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 one = vec2(0.09) / ${SPAN}; float px = texture2D(uStamp, vPlot + vec2(one.x, 0.0)).r - texture2D(uStamp, vPlot - vec2(one.x, 0.0)).r, pz = texture2D(uStamp, vPlot + vec2(0.0, one.y)).r - texture2D(uStamp, vPlot - vec2(0.0, one.y)).r;
        vec3 dent = vec3(px * 0.18 + (blade - 0.5) * 0.5 * close, 1.0, -pz * 0.18 + (speck(spot * 13.0) - 0.5) * 0.5 * close);
        dent = mix(dent + bed * 0.9, vec3(0.0, 1.0, 0.0), ${POSTER ? '1.0' : 'wetness'}); normal = normalize((viewMatrix * vec4(normalize(dent), 0.0)).xyz);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = matt;')
      .replace('#include <opaque_fragment>', 'outgoingLight -= max(reflectedLight.directSpecular - 0.35, vec3(0.0)) * 0.85;\n#include <opaque_fragment>\ngl_FragColor.a = 1.0 - wetness;');
  };
  material.customProgramCacheKey = () => 'pitch2';
  const mesh = new T.Mesh(new T.PlaneGeometry(WIDE, DEEP), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(50, 0, 32);
  mesh.receiveShadow = true;
  const small = document.createElement('canvas');
  small.width = 118;
  small.height = 82;
  const pen = small.getContext('2d');
  pen.drawImage(material.map.image, 0, 0, 118, 82);
  mesh.soil = pen.getImageData(0, 0, 118, 82).data;
  return mesh;
}

export function turfBlades(id, map, stamp, count, tall, stems = 7) {
  const thick = stems > 4 ? 0.021 : 0.03, spread = [84, 58], random = seeded(3), position = [], bend = [], index = [], geometry = new T.InstancedBufferGeometry();
  for (let i = 0; i < stems; i++) {
    const a = i * 1.7 + 0.4, off = 0.05 + (i % 3) * 0.055, ox = Math.cos(i * 2.4) * off, oz = Math.sin(i * 2.4) * off, c = Math.cos(a) * thick, s = Math.sin(a) * thick;
    position.push(ox - c, 0, oz - s, ox + c, 0, oz + s, ox + Math.cos(a + 1.5) * 0.09, 0.62 + (i % 4) * 0.13, oz + Math.sin(a + 1.5) * 0.09);
    bend.push(0, 0, 1);
    index.push(i * 3, i * 3 + 1, i * 3 + 2);
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(position.map((_, i) => (i % 3 == 1 ? 1 : 0)), 3));
  geometry.setAttribute('bend', new T.Float32BufferAttribute(bend, 1));
  geometry.setIndex(index);
  const spots = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) spots.set([random() * spread[0], random() * spread[1], random(), random()], i * 4);
  geometry.setAttribute('aSpot', new T.InstancedBufferAttribute(spots, 4));
  geometry.instanceCount = count;
  const uniforms = { uPlot: { value: map }, uStamp: stamp, uAt: { value: new T.Vector2(50, 32) }, uTime: { value: 0 }, uTall: { value: tall }, ...turfUniforms(id) };
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide });
  material.onBeforeCompile = (shader) => {
    underSky(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aSpot; attribute float bend; uniform sampler2D uPlot, uStamp; uniform vec2 uAt; uniform float uTime, uTall; centroid varying vec3 vTone;\n' + TURF)
      .replace('#include <begin_vertex>', `
        vec2 span = vec2(${spread[0]}.0, ${spread[1]}.0), root = mod(aSpot.xy - uAt + span * 0.5, span) + uAt - span * 0.5;
        vec2 plot = vec2((root.x + ${EDGE}.0) / ${WIDE}.0, 1.0 - (root.y + ${EDGE}.0) / ${DEEP}.0);
        vec3 ground = texture2D(uPlot, plot).rgb; float tread = texture2D(uStamp, plot).r;
        float green = smoothstep(0.1, 0.2, (ground.g - ground.r) / max(ground.g, 0.01)) * step(0.004, min(min(plot.x, plot.y), min(1.0 - plot.x, 1.0 - plot.y))) * smoothstep(0.35, 0.75, lawnAt(root)); float broad = speck(root * 0.11 + 6.0) * 0.6 + speck(root * 0.37 + 1.0) * 0.4, rows = step(0.0, abs(fract((root.x / 10.0 + 10.0) * 0.5) - 0.5) * 20.0 - 5.0) * 2.0 - 1.0; ground *= mix(vec3(1.08, 1.0, 0.86), vec3(0.88, 1.0, 0.94), smoothstep(0.25, 0.75, broad)) * (1.0 + rows * uMow);
        vec2 rim = abs(root - uAt) / (span * 0.5); float show = 1.0 - smoothstep(0.86, 1.0, max(rim.x, rim.y));
        float size = green * show * uTall * (0.55 + aSpot.z * 0.75) * (1.0 - tread * 0.78), a = aSpot.w * 6.28;
        vec3 transformed = position; transformed.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * transformed.xz * (0.8 + aSpot.z * 0.5) * step(0.01, size);
        transformed.y *= size;
        float gust = sin(uTime * 1.7 + root.x * 0.16 + root.y * 0.1) * 0.5 + sin(uTime * 3.1 + root.x * 0.6 + aSpot.w * 5.0) * 0.25;
        transformed.x += bend * size * (0.28 * gust + 0.12 + tread * 0.6);
        transformed += vec3(root.x, 0.0, root.y);
        vTone = mix(vec3(dot(ground, vec3(0.3, 0.6, 0.1))), ground, 0.86) * mix(0.66, 1.1 + aSpot.w * 0.26, bend) * mix(vec3(1.0), vec3(1.14, 1.02, 0.7), aSpot.z * aSpot.z * 0.6 * bend); vTone = mix(vTone, uInk.rgb * uInk.rgb * mix(0.55, 1.0, bend), (1.0 - smoothstep(0.1, 0.2, chalkAt(root))) * uInk.a * (uKind < 0.5 ? 0.7 : 0.92));`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\ncentroid varying vec3 vTone;').replace('#include <color_fragment>', 'diffuseColor.rgb = vTone;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); vec3 nonPerturbedNormal = normal;');
  };
  material.customProgramCacheKey = () => 'blades2';
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.move = (x, z, now) => { uniforms.uAt.value.set(x, z); uniforms.uTime.value = calm ? 0 : now; };
  return mesh;
}
