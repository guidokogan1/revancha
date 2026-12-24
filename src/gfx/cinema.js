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

const DEPTH = `uniform sampler2D depthMap; uniform float nearZ, farZ, focus, span, reach;
  float distanceAt(vec2 uv){ float z = texture2D(depthMap, uv).x * 2.0 - 1.0; return 2.0 * nearZ * farZ / (farZ + nearZ - z * (farZ - nearZ)); }
  float softness(vec2 uv){ float far = distanceAt(uv); return reach * smoothstep(0.0, 1.0, (abs(far - focus) - span) / (span * 2.2)); }`;

export class Cinema {
  constructor(renderer) {
    this.renderer = renderer;
    this.rich = true;
    const depth = new T.DepthTexture(4, 4, T.UnsignedIntType);
    this.main = target({ samples: 4, depthBuffer: true, depthTexture: depth });
    this.small = [0, 1, 2].map(() => [target(), target()]);
    this.soft = [target(), target()];
    const lens = { depthMap: { value: depth }, nearZ: { value: 1 }, farZ: { value: 900 }, focus: { value: 60 }, span: { value: 20 }, reach: { value: 0 } };
    this.lens = lens;
    this.bright = pass('varying vec2 vUv; uniform sampler2D map; uniform vec2 texel; void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) c += min(texture2D(map, vUv + texel * (vec2(i & 1, i >> 1) * 2.0 - 1.0)).rgb, vec3(12.0)); c *= 0.25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.85, 1.7, l), 1.0); }', { map: { value: null }, texel: { value: new T.Vector2() } });
    this.gather = pass(`varying vec2 vUv; uniform sampler2D map; ${DEPTH} void main(){ float s = softness(vUv); gl_FragColor = vec4(min(texture2D(map, vUv).rgb, vec3(6.0)) * (s + 0.002), s + 0.002); }`, { map: { value: null }, ...lens });
    this.blur = pass(`varying vec2 vUv; uniform sampler2D map; uniform vec2 step1; void main(){ vec4 c = texture2D(map, vUv) * 0.2041; c += (texture2D(map, vUv + step1 * 1.4) + texture2D(map, vUv - step1 * 1.4)) * 0.3041 * 0.93; c += (texture2D(map, vUv + step1 * 3.3) + texture2D(map, vUv - step1 * 3.3)) * 0.1246; gl_FragColor = c; }`, { map: { value: null }, step1: { value: new T.Vector2() } });
    this.finish = pass(`varying vec2 vUv; uniform sampler2D map, glow1, glow2, glow3, softMap; uniform float bloom, blurred, edge, flash, grain, cut, ratio; uniform vec3 tint; ${DEPTH}
      vec3 film(vec3 c){ float x = min(c.r, min(c.g, c.b)), o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < 0.72) return c; float d = 0.28, n = 1.0 - d * d / (p + d - 0.72); c *= n / p; return mix(c, vec3(n), 1.0 - 1.0 / (0.15 * (p - n) + 1.0)); }
      void main(){
        vec4 base = texture2D(map, vUv); vec3 c = base.rgb;
        if (cut > 0.5) c /= max(base.a, 0.001);
        if (blurred > 0.5) { vec4 s = texture2D(softMap, vUv); c = mix(c, s.rgb / max(s.a, 0.001), clamp(max(softness(vUv), 0.0) * 1.6, 0.0, 1.0)); }
        if (bloom > 0.0) c += (texture2D(glow1, vUv).rgb * 0.5 + texture2D(glow2, vUv).rgb * 0.6 + texture2D(glow3, vUv).rgb * 0.8) * bloom;
        vec2 q = (vUv - 0.5) * vec2(mix(1.0, ratio, 0.35), 1.0);
        c *= 1.0 - edge * smoothstep(0.3, 0.95, length(q));
        c = mix(c, vec3(1.6), flash);
        c = film(max(c * tint, 0.0));
        float l = dot(c, vec3(0.21, 0.72, 0.07)); c = mix(vec3(l), c, 1.1);
        c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), 0.16);
        c = mix(c * 12.92, 1.055 * pow(max(c, 0.0031308), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) - 0.5) * grain;
        gl_FragColor = vec4(c, cut > 0.5 ? base.a : 1.0);
      }`, { map: { value: null }, glow1: { value: null }, glow2: { value: null }, glow3: { value: null }, softMap: { value: null }, bloom: { value: 0 }, blurred: { value: 0 }, edge: { value: 0.3 }, flash: { value: 0 }, grain: { value: 0.012 }, cut: { value: 0 }, ratio: { value: 1 }, tint: { value: new T.Color('#ffffff') }, ...lens });
  }

  resize(width, height) {
    if (this.size === `${width}x${height}`) return;
    this.size = `${width}x${height}`;
    this.main.setSize(width, height);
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
    const { main, small, soft, lens, finish } = this, bloom = this.rich ? look.bloom ?? 0.5 : 0, reach = this.rich ? look.blur ?? 0 : 0;
    lens.nearZ.value = camera.near;
    lens.farZ.value = camera.far;
    lens.focus.value = look.focus ?? 60;
    lens.span.value = look.span ?? 20;
    lens.reach.value = reach;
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
    this.draw(finish, { map: main.texture, glow1: small[0][0].texture, glow2: small[1][0].texture, glow3: small[2][0].texture, softMap: soft[0].texture, bloom, blurred: reach ? 1 : 0, edge: look.edge ?? 0.3, flash: look.flash ?? 0, grain: look.cut ? 0 : 0.014, cut: look.cut ? 1 : 0 }, to);
    this.renderer.setRenderTarget(null);
  }
}
