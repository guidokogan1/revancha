import { POSTER, RETRO, NIGHT } from './style.js';
import * as T from 'three';

const quad = new T.PlaneGeometry(2, 2), eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const pass = (fragmentShader, uniforms, extra = {}) => {
  const mesh = new T.Mesh(quad, new T.ShaderMaterial({ uniforms, fragmentShader, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', ...extra }));
  mesh.frustumCulled = false;
  const scene = new T.Scene();
  scene.add(mesh);
  scene.uniforms = uniforms;
  return scene;
};
const target = (options) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...options });

const SOUND = `bool broken(vec4 v){ uvec4 bits = floatBitsToUint(v) & 0x7f800000u; return any(equal(bits, uvec4(0x7f800000u))) || min(v.r, min(v.g, v.b)) < -0.01; }
  vec4 sound(sampler2D from, vec2 uv){ vec4 v = texture2D(from, uv); return broken(v) ? vec4(0.0) : v; }
  vec4 healed(sampler2D from, vec2 uv){
    vec4 v = texture2D(from, uv); if (!broken(v)) return v;
    ivec2 size = textureSize(from, 0), here = ivec2(uv * vec2(size)); vec4 sum = vec4(0.0); float all = 0.0;
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec4 near = texelFetch(from, clamp(here + ivec2(x, y), ivec2(0), size - 1), 0); if (!broken(near)) { sum += near; all += 1.0; } }
    return sum / max(all, 1.0);
  }`;

const DEPTH = `uniform sampler2D depthMap; uniform float nearZ, farZ, focus, span, reach, fall; uniform vec4 wall;
  float distanceAt(vec2 uv){ float z = texture2D(depthMap, uv).x * 2.0 - 1.0; return 2.0 * nearZ * farZ / (farZ + nearZ - z * (farZ - nearZ)); }
  float blurAt(vec2 uv){ float far = distanceAt(uv); if (wall.x > 0.0) { vec2 q = uv * 2.0 - 1.0; float way = wall.y + wall.z * q.x + wall.w * q.y; return way < 0.02 ? 0.0 : reach * smoothstep(0.0, fall, far - wall.x / way); } return reach * smoothstep(0.0, 1.0, (abs(far - focus) - span) / fall); }
  float softness(vec2 uv){ vec2 t = 0.75 / vec2(textureSize(depthMap, 0)); return 0.25 * (blurAt(uv + t) + blurAt(uv - t) + blurAt(uv + vec2(t.x, -t.y)) + blurAt(uv - vec2(t.x, -t.y))); }`;

export class Cinema {
  constructor(renderer) {
    this.renderer = renderer;
    this.rich = true;
    const depth = new T.DepthTexture(4, 4, T.UnsignedIntType);
    this.main = target({ samples: 4, depthBuffer: true, depthTexture: depth });
    this.small = [0, 1, 2].map(() => [target(), target()]);
    this.soft = [target(), target()];
    this.plain = target({ type: T.UnsignedByteType });
    const lens = { depthMap: { value: depth }, nearZ: { value: 1 }, farZ: { value: 900 }, focus: { value: 60 }, span: { value: 20 }, reach: { value: 0 }, fall: { value: 40 }, wall: { value: new T.Vector4() } };
    this.lens = lens;
    this.even = pass(`varying vec2 vUv; uniform sampler2D map; uniform vec2 texel;
      float light(vec2 uv){ return dot(texture2D(map, uv).rgb, vec3(0.3, 0.59, 0.11)); }
      void main(){
        vec4 here = texture2D(map, vUv);
        float nw = light(vUv - texel), ne = light(vUv + vec2(texel.x, -texel.y)), sw = light(vUv + vec2(-texel.x, texel.y)), se = light(vUv + texel), mid = dot(here.rgb, vec3(0.3, 0.59, 0.11));
        float low = min(mid, min(min(nw, ne), min(sw, se))), high = max(mid, max(max(nw, ne), max(sw, se)));
        if (high - low < max(0.05, high * 0.12)) { gl_FragColor = here; return; }
        vec2 along = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
        along = clamp(along / (min(abs(along.x), abs(along.y)) + max((nw + ne + sw + se) * 0.03125, 0.0078)), -8.0, 8.0) * texel;
        vec3 one = 0.5 * (texture2D(map, vUv - along / 6.0).rgb + texture2D(map, vUv + along / 6.0).rgb);
        vec3 two = one * 0.5 + 0.25 * (texture2D(map, vUv - along * 0.5).rgb + texture2D(map, vUv + along * 0.5).rgb);
        float level = dot(two, vec3(0.3, 0.59, 0.11));
        gl_FragColor = vec4(level < low || level > high ? one : two, here.a);
      }`, { map: { value: null }, texel: { value: new T.Vector2() } });
    this.touch = [target({ type: T.UnsignedByteType }), target({ type: T.UnsignedByteType })];
    this.nook = pass(`varying vec2 vUv; uniform sampler2D depthMap; uniform mat4 back, forth; uniform vec2 texel; uniform float wide;
      vec3 at(vec2 uv){ vec4 p = back * vec4(vec3(uv, texture2D(depthMap, uv).x) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
      vec3 slope(vec3 mid, vec2 way){ vec3 a = at(vUv + way) - mid, b = mid - at(vUv - way); return abs(a.z) < abs(b.z) ? a : b; }
      void main(){
        vec3 here = at(vUv);
        if (-here.z > 150.0) { gl_FragColor = vec4(1.0); return; }
        vec3 normal = normalize(cross(slope(here, vec2(texel.x, 0.0)), slope(here, vec2(0.0, texel.y))));
        float reach = min(wide * forth[1][1] * 0.5 / -here.z, 0.16), ratio = texel.x / texel.y, start = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, sum = 0.0;
        for (int i = 0; i < 16; i++) {
          float k = (float(i) + 0.5) / 16.0, turn = start + float(i) * 2.39996;
          vec3 v = at(vUv + vec2(cos(turn) * ratio, sin(turn)) * reach * k) - here;
          float far = dot(v, v);
          sum += max(0.0, dot(v, normal) - 0.012 - 0.0006 * -here.z) / (far + 0.02) * smoothstep(wide * wide * 1.6, wide * wide * 0.4, far);
        }
        gl_FragColor = vec4(vec3(clamp(1.0 - sum * wide * 0.16, 0.0, 1.0)), 1.0);
      }`, { depthMap: { value: depth }, back: { value: new T.Matrix4() }, forth: { value: new T.Matrix4() }, texel: { value: new T.Vector2() }, wide: { value: 0.5 } });
    this.calmly = pass(`varying vec2 vUv; uniform sampler2D map; uniform vec2 step1; ${DEPTH}
      void main(){ float mid = distanceAt(vUv), sum = 0.0, all = 0.0; for (int i = -3; i <= 3; i++) { vec2 uv = vUv + step1 * float(i); float w = exp(-float(i * i) * 0.14) * max(0.0, 1.0 - abs(distanceAt(uv) - mid) * 3.0) + 0.0001; sum += texture2D(map, uv).r * w; all += w; } gl_FragColor = vec4(vec3(sum / all), 1.0); }`, { map: { value: null }, step1: { value: new T.Vector2() }, ...lens });
    this.mirror = target();
    this.gleam = pass(`varying vec2 vUv; uniform sampler2D map, depthMap; uniform mat4 back, forth; uniform vec3 up; uniform float far; ${SOUND}
      vec3 at(vec2 uv){ vec4 p = back * vec4(vec3(uv, texture2D(depthMap, uv).x) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
      void main(){
        vec4 base = texture2D(map, vUv); gl_FragColor = vec4(0.0); if (broken(base) || base.a > 0.97) return;
        vec3 here = at(vUv), way = normalize(here), bounce = normalize(reflect(way, up)); float reach = 0.35, last = 0.0, jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        for (int i = 0; i < 34; i++) {
          vec3 p = here + bounce * reach * (0.85 + 0.3 * jitter); vec4 q = forth * vec4(p, 1.0); vec2 uv = q.xy / q.w * 0.5 + 0.5;
          if (q.w <= 0.0 || uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return;
          float gap = at(uv).z - p.z;
          if (gap > 0.02 && gap < 0.6 + (reach - last) * 1.6) { vec2 rim = smoothstep(vec2(0.0), vec2(0.1), uv) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - uv); gl_FragColor = vec4(min(healed(map, uv).rgb, vec3(8.0)), 1.0) * rim.x * rim.y * (0.25 + 0.75 * pow(1.0 - max(dot(-way, up), 0.0), 2.0)); return; }
          last = reach; reach *= 1.17;
        }
      }`, { map: { value: null }, depthMap: { value: depth }, back: { value: new T.Matrix4() }, forth: { value: new T.Matrix4() }, up: { value: new T.Vector3() }, far: { value: 1 } });
    this.bright = pass(SOUND + 'varying vec2 vUv; uniform sampler2D map; uniform vec2 texel; void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) c += min(sound(map, vUv + texel * (vec2(i & 1, i >> 1) * 2.0 - 1.0)).rgb, vec3(12.0)); c *= 0.25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.25, 2.8, l), 1.0); }', { map: { value: null }, texel: { value: new T.Vector2() } });
    this.gather = pass(`varying vec2 vUv; uniform sampler2D map; ${SOUND} ${DEPTH} void main(){ float s = softness(vUv); gl_FragColor = vec4(min(healed(map, vUv).rgb, vec3(6.0)) * (s + 0.002), s + 0.002); }`, { map: { value: null }, ...lens });
    this.blur = pass(`varying vec2 vUv; uniform sampler2D map; uniform vec2 step1; void main(){ vec4 c = texture2D(map, vUv) * 0.2041; c += (texture2D(map, vUv + step1 * 1.4) + texture2D(map, vUv - step1 * 1.4)) * 0.3041 * 0.93; c += (texture2D(map, vUv + step1 * 3.3) + texture2D(map, vUv - step1 * 3.3)) * 0.1246; gl_FragColor = c; }`, { map: { value: null }, step1: { value: new T.Vector2() } });
    this.copy = pass('varying vec2 vUv; uniform sampler2D map; void main(){ gl_FragColor = texture2D(map, vUv); }', { map: { value: null } });
    this.finish = pass(`varying vec2 vUv; uniform sampler2D map, glow1, glow2, glow3, softMap, nookMap, mirrorMap; uniform float nooks, wet, bloom, blurred, edge, flash, grain, cut, ratio, lift, vivid; uniform vec3 tint; ${SOUND} ${DEPTH}
      vec3 film(vec3 c){ float x = min(c.r, min(c.g, c.b)), o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < 0.72) return c; float d = 0.28, n = 1.0 - d * d / (p + d - 0.72); c *= n / p; return mix(c, vec3(n), 1.0 - 1.0 / (0.15 * (p - n) + 1.0)); }
      void main(){
        vec4 base = healed(map, vUv); vec3 c = base.rgb;
        if (cut > 0.5) c /= max(base.a, 0.001);
        else if (wet > 0.5 && base.a < 0.97) { vec4 m = texture2D(mirrorMap, vUv); c = mix(c, m.rgb / max(m.a, 0.001), clamp(m.a * (1.0 - base.a), 0.0, 0.9)); }
        if (nooks > 0.0) { float dark = mix(1.0, texture2D(nookMap, vUv).r, nooks); c *= pow(vec3(dark), vec3(0.8, 1.12, 1.2)); }
        if (blurred > 0.5) { vec4 s = texture2D(softMap, vUv); c = mix(c, s.rgb / max(s.a, 0.001), smoothstep(0.02, 0.4, softness(vUv))); }
        if (bloom > 0.0) c += (texture2D(glow1, vUv).rgb * 0.5 + texture2D(glow2, vUv).rgb * 0.6 + texture2D(glow3, vUv).rgb * 0.8) * bloom;
        vec2 q = (vUv - 0.5) * vec2(mix(1.0, ratio, 0.35), 1.0);
        c *= 1.0 - edge * smoothstep(0.3, 0.95, length(q));
        c = mix(c, vec3(1.6), flash);
        ${POSTER || RETRO ? `
        c = clamp(c, 0.0, 1.0); c = mix(c * 12.92, 1.055 * pow(max(c, 0.0031308), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        ${POSTER ? 'if (cut < 0.5) { float fleck = fract(sin(dot(floor(gl_FragCoord.xy / 2.0), vec2(12.9898, 78.233))) * 43758.5); c += (fleck - 0.5) * 0.035; c = mix(c, vec3(0.97, 0.94, 0.86), step(0.985, fleck) * 0.18); }' : 'ivec2 cell = ivec2(gl_FragCoord.xy) & 3; float bayer[16] = float[](0.0,8.0,2.0,10.0,12.0,4.0,14.0,6.0,3.0,11.0,1.0,9.0,15.0,7.0,13.0,5.0); c = floor(c * 23.0 + bayer[cell.y * 4 + cell.x] / 16.0) / 23.0;'}
        gl_FragColor = vec4(c, cut > 0.5 ? base.a : 1.0); return;` : ''}
        ${NIGHT ? 'if (cut < 0.5) { float g = dot(c, vec3(0.21, 0.72, 0.07)); c = mix(c, vec3(g) * vec3(0.72, 0.95, 1.2), 0.45 * (1.0 - smoothstep(0.05, 0.6, g))); }' : ''}
        c = film(max(c * tint * lift, 0.0));
        float l = dot(c, vec3(0.21, 0.72, 0.07)); c = mix(vec3(l), c, vivid);
        l = dot(c, vec3(0.21, 0.72, 0.07)); c += vec3(0.002, 0.0, 0.016) * pow(clamp(1.0 - l, 0.0, 1.0), 4.0) * step(cut, 0.5) + vec3(0.03, 0.012, -0.022) * smoothstep(0.35, 0.9, l) * step(cut, 0.5);
        c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);
        c = mix(c * 12.92, 1.055 * pow(max(c, 0.0031308), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) - 0.5) * grain;
        gl_FragColor = vec4(c, cut > 0.5 ? base.a : 1.0);
      }`, { map: { value: null }, glow1: { value: null }, glow2: { value: null }, glow3: { value: null }, softMap: { value: null }, nookMap: { value: null }, mirrorMap: { value: null }, wet: { value: 0 }, nooks: { value: 0 }, bloom: { value: 0 }, blurred: { value: 0 }, edge: { value: 0.3 }, flash: { value: 0 }, grain: { value: 0.012 }, cut: { value: 0 }, ratio: { value: 1 }, lift: { value: 1 }, vivid: { value: 1.1 }, tint: { value: new T.Color('#ffffff') }, ...lens });
  }

  resize(width, height) {
    if (this.size === `${width}x${height}`) return;
    this.size = `${width}x${height}`;
    this.main.setSize(width, height);
    this.plain.setSize(width, height);
    this.mirror.setSize(Math.round(width * 0.6), Math.round(height * 0.6));
    const half = Math.min(1, 900 / height);
    this.touch.forEach((one) => one.setSize(Math.round(width * half), Math.round(height * half)));
    this.even.uniforms.texel.value.set(1 / width, 1 / height);
    this.small.forEach((pair, i) => pair.forEach((one) => one.setSize(Math.max(2, width >> (i + 2)), Math.max(2, height >> (i + 2)))));
    const scale = Math.min(0.5, 440 / height);
    this.soft.forEach((one) => one.setSize(Math.max(2, Math.round(width * scale)), Math.max(2, Math.round(height * scale))));
  }

  draw(scene, uniforms, to) {
    Object.entries(uniforms).forEach(([name, value]) => { scene.uniforms[name].value = value; });
    this.renderer.setRenderTarget(to);
    this.renderer.render(scene, eye);
  }

  smear(pair, from, wide = 1) {
    const [one, two] = pair, step = this.blur.uniforms.step1.value;
    step.set(wide / one.width, 0);
    this.draw(this.blur, { map: from.texture }, two);
    step.set(0, wide / one.height);
    this.draw(this.blur, { map: two.texture }, one);
  }

  begin() {
    this.renderer.setRenderTarget(this.main);
    this.renderer.clear();
  }

  end(camera, look, to = null) {
    if (POSTER || RETRO) look = { ...look, bloom: 0, blur: 0, nooks: 0, wet: 0, edge: 0 };
    if (NIGHT) look = { ...look, bloom: look.cut ? 0 : 0.85, vivid: 1.02 };
    const { main, small, soft, lens, finish } = this, bloom = this.rich ? look.bloom ?? 0.5 : 0, reach = this.rich ? look.blur ?? 0 : 0;
    lens.nearZ.value = camera.near;
    lens.farZ.value = camera.far;
    lens.focus.value = look.focus ?? 60;
    lens.span.value = look.span ?? 20;
    lens.reach.value = reach;
    if (look.wall) lens.wall.value.copy(look.wall); else lens.wall.value.set(0, 0, 0, 0);
    lens.fall.value = look.fall ?? lens.span.value * 2.2;
    const nooks = this.rich ? look.nooks ?? 0 : 0;
    if (nooks) {
      const [one, two] = this.touch, step = this.calmly.uniforms.step1.value, { nook } = this;
      nook.uniforms.back.value.copy(camera.projectionMatrixInverse);
      nook.uniforms.forth.value.copy(camera.projectionMatrix);
      nook.uniforms.texel.value.set(1 / main.width, 1 / main.height);
      this.draw(nook, {}, one);
      step.set(1.3 / one.width, 0);
      this.draw(this.calmly, { map: one.texture }, two);
      step.set(0, 1.3 / one.height);
      this.draw(this.calmly, { map: two.texture }, one);
    }
    const wet = this.rich && !look.cut && look.wet;
    if (wet) {
      const { gleam } = this;
      gleam.uniforms.back.value.copy(camera.projectionMatrixInverse);
      gleam.uniforms.forth.value.copy(camera.projectionMatrix);
      gleam.uniforms.up.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
      this.draw(gleam, { map: main.texture }, this.mirror);
    }
    if (bloom) {
      this.bright.uniforms.texel.value.set(1 / main.width, 1 / main.height);
      this.draw(this.bright, { map: main.texture }, small[0][0]);
      this.smear(small[0], small[0][0]);
      this.smear(small[1], small[0][0]);
      this.smear(small[2], small[1][0], 1.6);
    }
    if (reach) {
      this.draw(this.gather, { map: main.texture }, soft[0]);
      const wide = soft[0].height / 450;
      this.smear(soft, soft[0], 1.1 * wide);
      this.smear(soft, soft[0], 2.1 * wide);
    }
    finish.uniforms.ratio.value = main.width / main.height;
    this.draw(finish, { map: main.texture, glow1: small[0][0].texture, glow2: small[1][0].texture, glow3: small[2][0].texture, softMap: soft[0].texture, nookMap: this.touch[0].texture, mirrorMap: this.mirror.texture, wet: wet ? 1 : 0, nooks, bloom, blurred: reach ? 1 : 0, edge: look.edge ?? 0.3, lift: look.lift ?? 1, vivid: look.vivid ?? 1.1, flash: look.flash ?? 0, grain: look.cut ? 0 : 0.014, cut: look.cut ? 1 : 0 }, look.cut ? to : this.plain);
    if (!look.cut) this.draw(RETRO ? this.copy : this.even, { map: this.plain.texture }, to);
    this.renderer.setRenderTarget(null);
  }
}
