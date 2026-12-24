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

export class Marks {
  constructor() {
    this.scene = new T.Scene();
    this.pools = { ring: [], arrow: [], cone: [] };
    this.used = {};
    this.mouth = new T.Mesh(new T.PlaneGeometry(G1 - G0, BAR), new T.MeshBasicMaterial({ color: '#ffd23f', transparent: true, side: T.DoubleSide, depthWrite: false }));
    this.mouth.rotation.y = Math.PI / 2;
    this.mouth.position.set(W, BAR / 2, H / 2);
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
    mesh.material.depthTest = !this.over;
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

  cone(x, z, ax, az, bx, bz, color) {
    const mesh = this.take('cone', () => {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(9), 3));
      const made = new T.Mesh(geometry, new T.MeshBasicMaterial({ transparent: true, opacity: 0.34, side: T.DoubleSide, depthWrite: false }));
      made.frustumCulled = false;
      return made;
    });
    mesh.geometry.attributes.position.array.set([x, 0.08, z, ax, 0.08, az, bx, 0.08, bz]);
    mesh.geometry.attributes.position.needsUpdate = true;
    mesh.material.color.set(color);
  }

  goal(alpha) {
    this.mouth.visible = true;
    this.mouth.material.opacity = alpha;
    this.mouth.material.depthTest = !this.over;
  }

  end() {
    Object.entries(this.pools).forEach(([kind, pool]) => pool.forEach((mesh, i) => { if (i >= this.used[kind]) mesh.visible = false; }));
  }
}
