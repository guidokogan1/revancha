import * as T from 'three';
import { seeded, calm, LIFT } from './core.js';

export class Confetti {
  constructor(count) {
    const quad = new T.PlaneGeometry(0.62, 0.34), geometry = new T.InstancedBufferGeometry(), random = seeded(91);
    geometry.index = quad.index;
    geometry.setAttribute('position', quad.attributes.position);
    const seed = new Float32Array(count * 4), tint = new Float32Array(count);
    for (let i = 0; i < count; i++) { for (let k = 0; k < 4; k++) seed[i * 4 + k] = random(); tint[i] = random(); }
    geometry.setAttribute('aSeed', new T.InstancedBufferAttribute(seed, 4));
    geometry.setAttribute('aTint', new T.InstancedBufferAttribute(tint, 1));
    geometry.instanceCount = count;
    this.uniforms = { age: { value: 99 }, center: { value: new T.Vector3(50, 0, 32) }, one: { value: new T.Color('#fff') }, two: { value: new T.Color('#e8322b') } };
    this.mesh = new T.Mesh(geometry, new T.ShaderMaterial({
      side: T.DoubleSide, uniforms: this.uniforms,
      vertexShader: `attribute vec4 aSeed; attribute float aTint; uniform float age; uniform vec3 center; varying float vTint; varying float vShade;
        void main(){
          float t = max(age - aSeed.w * 1.4, 0.0), up = 1.0 - exp(-t * 2.4);
          vec3 at = center + vec3((aSeed.x - 0.5) * 78.0, 3.0 + up * (13.0 + aSeed.z * 13.0) - t * (2.6 + aSeed.y * 2.2), (aSeed.y - 0.5) * 60.0 - 6.0);
          at.x += sin(t * 2.0 + aSeed.x * 30.0) * 1.3; at.z += cos(t * 1.7 + aSeed.z * 30.0) * 1.0;
          float a = t * (5.0 + aSeed.x * 6.0) + aSeed.z * 6.0, b = t * 3.0 + aSeed.y * 6.0;
          if (at.y < 0.12) { at.y = 0.12; a = 1.57; }
          vec3 p = position; p.yz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.yz; p.xz = mat2(cos(b), -sin(b), sin(b), cos(b)) * p.xz;
          float show = step(0.001, t) * (1.0 - smoothstep(7.0, 9.0, age));
          vTint = aTint; vShade = 0.78 + 0.22 * abs(sin(a));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(at + p * show, 1.0);
        }`,
      fragmentShader: `uniform vec3 one, two; varying float vTint, vShade; void main(){ vec3 c = vTint < 0.55 ? one : vTint < 0.9 ? two : vec3(1.0, 0.65, 0.05); gl_FragColor = vec4(c * vShade, 1.0);
        #include <colorspace_fragment>
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  burst(x, z, one, two) {
    this.uniforms.age.value = 0;
    this.uniforms.center.value.set(x, 0, z);
    this.uniforms.one.value.set(one);
    this.uniforms.two.value.set(two);
  }

  update(dt) {
    this.uniforms.age.value += dt;
    this.mesh.visible = this.uniforms.age.value < 9;
  }
}

export class Smoke {
  constructor() {
    const count = 54, quad = new T.PlaneGeometry(1, 1), geometry = new T.InstancedBufferGeometry(), random = seeded(37), seed = new Float32Array(count * 4);
    geometry.index = quad.index;
    geometry.setAttribute('position', quad.attributes.position);
    for (let i = 0; i < seed.length; i++) seed[i] = random();
    geometry.setAttribute('aSeed', new T.InstancedBufferAttribute(seed, 4));
    geometry.instanceCount = count;
    this.uniforms = { time: { value: 0 }, power: { value: 0 }, tint: { value: new T.Color() } };
    this.mesh = new T.Mesh(geometry, new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.uniforms,
      vertexShader: `attribute vec4 aSeed; uniform float time, power; varying vec2 vUv; varying float vLife;
        void main(){
          vUv = position.xy * 2.0; float t = fract(time * (0.09 + aSeed.w * 0.05) + aSeed.x); vLife = t;
          float lane = floor(aSeed.y * 6.0);
          vec3 at = vec3(-2.0 + lane * 21.0 + (aSeed.z - 0.5) * 5.0 + t * 9.0, 9.0 + t * 20.0, -15.0 - aSeed.z * 5.0);
          vec4 view = modelViewMatrix * vec4(at, 1.0); view.xy += position.xy * (4.0 + t * 15.0) * step(aSeed.x * 0.9, power);
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: `uniform vec3 tint; varying vec2 vUv; varying float vLife; void main(){ float d = length(vUv + vec2(0.1 * sin(vUv.y * 6.0), 0.08 * sin(vUv.x * 7.0))); if (d > 0.94) discard; float a = (1.0 - vLife) * smoothstep(0.0, 0.08, vLife) * 0.34; vec3 c = mix(tint, vec3(1.0), step(0.25, vUv.y - vUv.x * 0.4) * 0.22); gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
        }`,
    }));
    this.mesh.frustumCulled = false;
  }

  update(dt, power, color) {
    this.uniforms.time.value += calm ? 0 : dt;
    this.uniforms.power.value += (power - this.uniforms.power.value) * Math.min(1, dt * 1.6);
    this.uniforms.tint.value.set(color);
    this.mesh.visible = this.uniforms.power.value > 0.02;
  }
}

export class Dust {
  constructor(count = 140) {
    this.mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, opacity: 0.8 }), count);
    this.mesh.frustumCulled = false;
    this.mesh.setColorAt(0, new T.Color('#fff'));
    this.matrix = new T.Matrix4();
    this.count = count;
  }

  update(parts, color) {
    this.mesh.material.color.set(color);
    let used = 0;
    parts.forEach((part) => {
      if (part.life > 0.6 || used >= this.count) return;
      const grow = 1 - part.life / 0.45, size = 0.16 + grow * 0.42;
      this.matrix.makeScale(size, size * 0.8, size).setPosition(part.x, 0.15 + grow * 1.1, part.y);
      this.mesh.setMatrixAt(used++, this.matrix);
    });
    this.mesh.count = used;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

const TAIL = 18;
export class Trail {
  constructor() {
    this.points = [];
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(TAIL * 6), 3));
    const fade = new Float32Array(TAIL * 2), index = [];
    for (let i = 0; i < TAIL; i++) fade[i * 2] = fade[i * 2 + 1] = 1 - i / (TAIL - 1);
    for (let i = 0; i < TAIL - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    geometry.setAttribute('fade', new T.Float32BufferAttribute(fade, 1));
    geometry.setIndex(index);
    this.uniforms = { tint: { value: new T.Color('#fff') }, alpha: { value: 0 } };
    this.mesh = new T.Mesh(geometry, new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: this.uniforms,
      vertexShader: 'attribute float fade; varying float vFade; void main(){ vFade = fade; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 tint; uniform float alpha; varying float vFade; void main(){ gl_FragColor = vec4(mix(tint, vec3(1.0), step(0.7, vFade)), alpha * step(0.06, vFade) * (0.25 + vFade * 0.6));
        #include <colorspace_fragment>
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.side = new T.Vector3();
    this.along = new T.Vector3();
  }

  update(ball, height, speed, camera, color, dt) {
    const at = new T.Vector3(ball.x, height, ball.y);
    if (this.points.length && this.points[0].distanceTo(at) > 9) this.points = [];
    if (!this.points.length || this.points[0].distanceTo(at) > 0.45) this.points.unshift(at); else this.points[0].copy(at);
    this.points.length = Math.min(this.points.length, TAIL);
    const want = ball.owner ? 0 : Math.min(1, Math.max(0, (speed - 13) / 16));
    this.uniforms.alpha.value += (want - this.uniforms.alpha.value) * Math.min(1, dt * 12);
    this.uniforms.tint.value.set(color);
    this.mesh.visible = this.uniforms.alpha.value > 0.02 && this.points.length > 2;
    if (!this.mesh.visible) return;
    const { array } = this.mesh.geometry.attributes.position;
    for (let i = 0; i < TAIL; i++) {
      const here = this.points[Math.min(i, this.points.length - 1)], next = this.points[Math.min(i + 1, this.points.length - 1)], before = this.points[Math.max(0, Math.min(i, this.points.length - 1) - 1)];
      this.along.subVectors(before, next);
      this.side.subVectors(camera.position, here).cross(this.along).normalize().multiplyScalar(0.52 * (1 - i / TAIL));
      array.set([here.x + this.side.x, here.y + this.side.y, here.z + this.side.z, here.x - this.side.x, here.y - this.side.y, here.z - this.side.z], i * 6);
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}

const screen = (fragment, uniforms) => {
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, uniforms,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: fragment,
  }));
  mesh.frustumCulled = false;
  const scene = new T.Scene();
  scene.add(mesh);
  scene.uniforms = uniforms;
  return scene;
};

export const veil = () => screen('uniform float power; uniform vec2 at; uniform float ratio; varying vec2 vUv; void main(){ float d = length((vUv - at) * vec2(ratio, 1.0)); gl_FragColor = vec4(0.035, 0.025, 0.1, power * mix(0.3, 0.6, smoothstep(0.15, 0.8, d))); }', { power: { value: 0 }, at: { value: new T.Vector2(0.5, 0.5) }, ratio: { value: 1.6 } });

export const lens = () => screen(`uniform float ink, flash, time, ratio; uniform vec2 at; varying vec2 vUv;
  float hash(float n){ return fract(sin(n * 91.7) * 4375.5); }
  void main(){
    vec2 q = (vUv - at) * vec2(ratio, 1.0); float d = length(q), a = atan(q.y, q.x);
    float slot = floor(a * 26.0), beat = floor(time * 18.0), n = hash(slot + beat * 7.0);
    float line = step(0.7, n) * step(0.52 + 0.4 * hash(slot * 3.1 + beat), d) * smoothstep(0.5, 0.42, abs(fract(a * 26.0) - 0.5)) ;
    vec2 v = vUv - 0.5; float edge = smoothstep(0.36, 0.86, length(v)) * 0.42;
    vec3 c = vec3(0.05, 0.03, 0.12); float alpha = edge;
    if (line * ink > 0.3) { c = vec3(1.0); alpha = 0.85 * min(1.0, ink * 1.6); }
    c = mix(c, vec3(1.0), flash); alpha = max(alpha, flash);
    gl_FragColor = vec4(c, alpha);
  }`, { ink: { value: 0 }, flash: { value: 0 }, time: { value: 0 }, ratio: { value: 1.6 }, at: { value: new T.Vector2(0.5, 0.5) } });

export const ballLift = LIFT;
