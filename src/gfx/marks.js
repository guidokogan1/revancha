import * as T from 'three';
import { H, G0, G1, BAR, W } from './core.js';

const flat = (material, geometry) => {
  const mesh = new T.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.frustumCulled = false;
  return mesh;
};

const ARROW_FRAGMENT = `varying vec2 vAt; uniform vec3 tint; uniform float len, thick, dash, shift, alpha;
  void main(){
    float head = thick * 4.6, x = vAt.x, y = abs(vAt.y), body = len - head * 0.85, a = 0.0;
    if (x < body && y < thick) { a = 1.0; if (dash > 0.0 && fract((x - shift) / dash) > 0.62) a = 0.0; }
    if (x >= len - head && y < (len - x) * 0.62) a = 1.0;
    if (a < 0.5) discard;
    gl_FragColor = vec4(tint, alpha);
    #include <colorspace_fragment>
  }`;

const framed = (wide, tall, band) => {
  const shape = new T.Shape(), out = wide / 2 + band * 0.6, inside = wide / 2 - band * 0.4;
  [[-out, 0], [-out, tall + band * 0.6], [out, tall + band * 0.6], [out, 0], [inside, 0], [inside, tall - band * 0.4], [-inside, tall - band * 0.4], [-inside, 0]].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  return new T.ShapeGeometry(shape);
};

export class Marks {
  constructor() {
    this.scene = new T.Scene();
    this.pools = { base: [], ring: [], arrow: [] };
    this.used = {};
    this.mouth = new T.Mesh(framed(G1 - G0, BAR, 0.8), new T.MeshBasicMaterial({ color: '#ffd23f', transparent: true, side: T.DoubleSide, depthWrite: false }));
    this.mouth.rotation.y = Math.PI / 2;
    this.mouth.position.set(W - 0.35, 0, H / 2);
    this.scene.add(this.mouth);
  }

  begin(over) {
    this.over = over;
    Object.keys(this.pools).forEach((kind) => { this.used[kind] = 0; });
    this.mouth.visible = false;
  }

  take(kind, make) {
    const pool = this.pools[kind], at = this.used[kind]++;
    if (!pool[at]) {
      pool[at] = make();
      this.scene.add(pool[at]);
    }
    const mesh = pool[at];
    mesh.visible = true;
    mesh.material.depthTest = !this.over || kind != 'arrow';
    mesh.renderOrder = this.over && kind == 'arrow' ? 3 + this.used[kind] : 0;
    mesh.layers.set(this.over && kind == 'arrow' ? 2 : 0);
    return mesh;
  }

  ring(x, z, r, color, wide = 0.16, alpha = 1) {
    const mesh = this.take('ring', () => flat(new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { tint: { value: new T.Color() }, thick: { value: 0.1 }, alpha: { value: 1 } },
      vertexShader: 'varying vec2 vAt; void main(){ vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vAt; uniform vec3 tint; uniform float thick, alpha; void main(){ float d = length(vAt), e = fwidth(d); float a = smoothstep(1.0, 1.0 - e, d) * smoothstep(1.0 - thick - e, 1.0 - thick, d); a += (1.0 - step(1.0 - thick, d)) * 0.14; if (a < 0.01) discard; gl_FragColor = vec4(tint, a * alpha);
        #include <colorspace_fragment>
        }`,
    }), new T.PlaneGeometry(2.1, 2.1)));
    mesh.position.set(x, 0.07, z);
    mesh.scale.setScalar(r);
    mesh.material.uniforms.tint.value.set(color);
    mesh.material.uniforms.thick.value = wide / r;
    mesh.material.uniforms.alpha.value = alpha;
  }

  base(x, z, r, color, alpha = 1) {
    const mesh = this.take('base', () => flat(new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { tint: { value: new T.Color() }, alpha: { value: 1 } },
      vertexShader: 'varying vec2 vAt; void main(){ vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vAt; uniform vec3 tint; uniform float alpha; void main(){ float d = length(vAt), e = fwidth(d), a = 1.0 - smoothstep(1.0 - e, 1.0, d); if (a < 0.01) discard; float edge = smoothstep(0.8 - e, 0.8, d); gl_FragColor = vec4(tint, a * alpha * mix(0.42, 1.0, edge));
        #include <colorspace_fragment>
        }`,
    }), new T.PlaneGeometry(2.1, 2.1)));
    mesh.position.set(x, 0.05, z);
    mesh.scale.setScalar(r);
    mesh.renderOrder = -1;
    mesh.material.uniforms.tint.value.set(color);
    mesh.material.uniforms.alpha.value = alpha;
  }

  arrow(x0, z0, x1, z1, color, { thick = 0.2, dash = 0, shift = 0, alpha = 1 } = {}) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.4) return;
    const mesh = this.take('arrow', () => flat(new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide,
      uniforms: { tint: { value: new T.Color() }, len: { value: 1 }, thick: { value: 0.2 }, dash: { value: 0 }, shift: { value: 0 }, alpha: { value: 1 } },
      vertexShader: 'uniform float len; varying vec2 vAt; void main(){ vAt = vec2((position.x + 0.5) * len, position.y * 3.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(vAt.x, vAt.y, 0.0, 1.0); }',
      fragmentShader: ARROW_FRAGMENT,
    }), new T.PlaneGeometry(1, 1)));
    mesh.position.set(x0, 0.09, z0);
    mesh.rotation.z = -Math.atan2(z1 - z0, x1 - x0);
    const { uniforms } = mesh.material;
    uniforms.tint.value.set(color);
    uniforms.len.value = len;
    uniforms.thick.value = thick;
    uniforms.dash.value = dash;
    uniforms.shift.value = shift;
    uniforms.alpha.value = alpha;
  }

  goal(alpha) {
    this.mouth.visible = true;
    this.mouth.material.opacity = Math.min(1, 0.45 + alpha);
    this.mouth.material.depthTest = true;
  }

  end() {
    Object.entries(this.pools).forEach(([kind, pool]) => pool.forEach((mesh, i) => { if (i >= this.used[kind]) mesh.visible = false; }));
  }
}
