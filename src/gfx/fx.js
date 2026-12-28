import * as T from 'three';
import { seeded, calm } from './core.js';

export class Confetti {
  constructor(count) {
    const quad = new T.PlaneGeometry(0.4, 0.2), geometry = new T.InstancedBufferGeometry(), random = seeded(91);
    geometry.index = quad.index;
    geometry.setAttribute('position', quad.attributes.position);
    const seed = new Float32Array(count * 4), tint = new Float32Array(count);
    for (let i = 0; i < count; i++) { for (let k = 0; k < 4; k++) seed[i * 4 + k] = random(); tint[i] = random(); }
    geometry.setAttribute('aSeed', new T.InstancedBufferAttribute(seed, 4));
    geometry.setAttribute('aTint', new T.InstancedBufferAttribute(tint, 1));
    geometry.instanceCount = count;
    this.uniforms = { age: { value: 99 }, keep: { value: new T.Vector3(-99, 0, 0) }, center: { value: new T.Vector3(50, 0, 32) }, one: { value: new T.Color('#fff') }, two: { value: new T.Color('#e8322b') } };
    this.mesh = new T.Mesh(geometry, new T.ShaderMaterial({
      side: T.DoubleSide, uniforms: this.uniforms,
      vertexShader: `attribute vec4 aSeed; attribute float aTint; uniform float age; uniform vec3 center, keep; varying float vTint; varying float vShade;
        void main(){
          float t = max(age - aSeed.w * 1.4, 0.0), up = 1.0 - exp(-t * 2.4);
          vec3 at = center + vec3((aSeed.x - 0.5) * 78.0, 3.0 + up * (13.0 + aSeed.z * 13.0) - t * (2.6 + aSeed.y * 2.2), (aSeed.y - 0.5) * 60.0 - 6.0);
          at.x += sin(t * 2.0 + aSeed.x * 30.0) * 1.3; at.z += cos(t * 1.7 + aSeed.z * 30.0) * 1.0;
          float a = t * (5.0 + aSeed.x * 6.0) + aSeed.z * 6.0, b = t * 3.0 + aSeed.y * 6.0;
          if (at.y < 0.12) { at.y = 0.12; a = 1.57; }
          vec3 p = position; p.yz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.yz; p.xz = mat2(cos(b), -sin(b), sin(b), cos(b)) * p.xz;
          float show = step(0.001, t) * (1.0 - smoothstep(7.0, 9.0, age));
          vTint = aTint; vShade = 0.78 + 0.22 * abs(sin(a));
          show *= smoothstep(12.0, 22.0, distance(cameraPosition, at)) * (0.55 + aSeed.x * 0.75);
          vec3 toFace = keep - cameraPosition, face = normalize(toFace); float ahead = dot(at - cameraPosition, face); if (keep.x > -50.0 && ahead < length(toFace)) show *= smoothstep(1.6, 2.8, distance(at - cameraPosition, face * ahead) * length(toFace) / max(ahead, 1.0));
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

const WHITE = new T.Color('#ffffff');
const KINDS = { dust: 0, clod: 1, chip: 2 };
export class Puffs {
  constructor(count = 220) {
    this.list = [];
    this.count = count;
    const quad = new T.PlaneGeometry(1, 1), geometry = new T.InstancedBufferGeometry();
    geometry.index = quad.index;
    geometry.setAttribute('position', quad.attributes.position);
    this.spot = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4);
    this.look = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4);
    this.tone = new T.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    geometry.setAttribute('aSpot', this.spot);
    geometry.setAttribute('aLook', this.look);
    geometry.setAttribute('aTone', this.tone);
    this.mesh = new T.Mesh(geometry, new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 aSpot, aLook; attribute vec3 aTone; varying vec2 vUv; varying vec4 vLook; varying vec3 vTone; void main(){ vUv = position.xy * 2.0; vLook = aLook; vTone = aTone; vec4 view = viewMatrix * vec4(aSpot.xyz, 1.0); float c = cos(aLook.y), s = sin(aLook.y); view.xy += mat2(c, -s, s, c) * position.xy * aSpot.w * vec2(1.0, aLook.z > 0.5 ? 0.55 : 1.0); view.z += aLook.z > 0.5 ? 0.0 : 0.3; gl_Position = projectionMatrix * view; }',
      fragmentShader: `varying vec2 vUv; varying vec4 vLook; varying vec3 vTone; void main(){ float d = length(vUv + (vLook.z > 0.5 ? 0.0 : 0.16) * vec2(sin(vUv.y * 5.0 + vLook.w), cos(vUv.x * 6.0 + vLook.w))); float a = vLook.z > 0.5 ? step(d, 0.95) : (1.0 - smoothstep(0.25, 0.95, d)) * 0.7; gl_FragColor = vec4(vTone * (0.86 + 0.26 * vUv.y), a * vLook.x);
        #include <colorspace_fragment>
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.color = new T.Color();
    this.seed = seeded(5);
  }

  add(kind, x, y, z, vx, vy, vz, size, life, tone) { if (this.list.length < this.count) this.list.push({ kind: KINDS[kind], x, y, z, vx, vy, vz, size, life, left: life, tone, turn: this.seed() * 6 }); }

  kick(x, z, dx, dz, power, dust, chip) {
    for (let i = 0; i < Math.round(2 + power * 5); i++) this.add('dust', x + (this.seed() - 0.5) * 0.5, 0.12, z + (this.seed() - 0.5) * 0.5, -dx * (0.6 + this.seed()) + (this.seed() - 0.5) * 1.6, 0.5 + this.seed() * 1.1 * power, -dz * (0.6 + this.seed()) + (this.seed() - 0.5) * 1.6, 0.45 + power * 0.75, 0.45 + this.seed() * 0.4, dust);
    for (let i = 0; i < Math.round(power * 7); i++) this.add('chip', x, 0.1, z, -dx * 2.6 * this.seed() + (this.seed() - 0.5) * 3.4, 2.4 + this.seed() * 4 * power, -dz * 2.6 * this.seed() + (this.seed() - 0.5) * 3.4, 0.09 + this.seed() * 0.11, 0.6 + this.seed() * 0.4, chip);
  }

  update(dt) {
    let used = 0;
    this.list = this.list.filter((bit) => (bit.left -= dt) > 0);
    this.list.forEach((bit) => {
      const solid = bit.kind > 0, drag = Math.exp(-dt * (solid ? 0.6 : 3.2));
      if (solid) bit.vy -= 17 * dt;
      bit.x += bit.vx * dt; bit.y = Math.max(0.04, bit.y + bit.vy * dt); bit.z += bit.vz * dt;
      if (solid && bit.y <= 0.05) { bit.vx *= 0.6; bit.vz *= 0.6; bit.vy = 0; } else if (solid) bit.turn += dt * 11;
      bit.vx *= drag; bit.vz *= drag; if (!solid) bit.vy *= drag;
      const age = 1 - bit.left / bit.life;
      this.spot.setXYZW(used, bit.x, bit.y, bit.z, solid ? bit.size : bit.size * (1.1 + 1.5 * Math.sqrt(age)));
      this.look.setXYZW(used, solid ? Math.min(1, bit.left * 5) : (1 - age) ** 1.4, bit.turn, bit.kind, bit.turn);
      this.color.set(bit.tone); if (!solid) this.color.lerp(WHITE, 0.5); this.color.toArray(this.tone.array, used * 3);
      used++;
    });
    this.mesh.geometry.instanceCount = used;
    this.mesh.visible = used > 0;
    [this.spot, this.look, this.tone].forEach((attribute) => { attribute.needsUpdate = true; });
  }
}

export class Bursts {
  constructor(count = 8) {
    this.group = new T.Group();
    this.list = Array.from({ length: count }, () => {
      const uniforms = { age: { value: 1 }, tint: { value: new T.Color() }, turn: { value: 0 }, wide: { value: 1 }, near: { value: 1 } };
      const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
        transparent: true, depthWrite: false, depthFunc: T.AlwaysDepth, uniforms,
        vertexShader: 'uniform float wide, near; varying vec2 vAt; void main(){ vAt = position.xy; vec4 view = viewMatrix * vec4(modelMatrix[3].xyz, 1.0); view.xy += position.xy * wide; view.z += 0.6; gl_Position = projectionMatrix * vec4(view.xyz * near, 1.0); }',
        fragmentShader: `uniform float age, turn; uniform vec3 tint; varying vec2 vAt; void main(){
          float d = length(vAt), way = atan(vAt.y, vAt.x) + turn, grow = (1.0 - pow(1.0 - min(1.0, age * 1.7), 3.0)) * (1.0 - smoothstep(0.5, 1.0, age));
          float spike = abs(fract(way * 1.2732) - 0.5) * 2.0, odd = step(0.5, fract(way * 0.6366)), reach = grow * mix(0.4, mix(0.98, 0.72, odd), pow(spike, 1.5)), e = fwidth(d) + 0.01;
          float star = 1.0 - smoothstep(reach - e, reach, d);
          if (star < 0.02) discard;
          float core = 1.0 - smoothstep(reach * 0.55 - e, reach * 0.55, d), rim = smoothstep(reach * 0.84 - e, reach * 0.84, d);
          gl_FragColor = vec4(mix(mix(tint, vec3(1.0, 0.99, 0.9), core), tint * vec3(0.95, 0.5, 0.3), rim), star);
          #include <colorspace_fragment>
          }`,
      }));
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 6;
      this.group.add(mesh);
      return { mesh, uniforms, life: 0.3 };
    });
    this.next = 0;
  }

  pop(x, y, z, wide, tint, life = 0.3, solid = false) {
    const burst = this.list[this.next++ % this.list.length];
    burst.mesh.position.set(x, y, z);
    burst.uniforms.wide.value = wide;
    burst.uniforms.near.value = solid ? 0.5 : 1;
    burst.mesh.material.depthWrite = solid;
    burst.uniforms.tint.value.set(tint);
    burst.uniforms.turn.value = this.next * 2.1;
    burst.uniforms.age.value = 0.12;
    burst.life = life;
    burst.mesh.visible = true;
  }

  update(dt) {
    this.list.forEach(({ mesh, uniforms, life }) => { if (!mesh.visible) return; uniforms.age.value += dt / life; mesh.visible = uniforms.age.value < 1; });
  }
}

export class Shades {
  constructor(count = 40) {
    this.mesh = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 vUv; varying float vPower; void main(){ vUv = uv * 2.0 - 1.0; vPower = instanceMatrix[1].y; vec4 at = instanceMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * viewMatrix * at; }', fragmentShader: 'varying vec2 vUv; varying float vPower; void main(){ float d = 1.0 - min(length(vUv), 1.0); gl_FragColor = vec4(0.03, 0.03, 0.06, d * d * vPower); }' }), count);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.matrix = new T.Matrix4();
    this.used = 0;
  }

  begin() { this.used = 0; }

  add(x, y, z, size, power) {
    if (this.used >= this.mesh.instanceMatrix.count) return;
    const high = Math.max(0, y), grow = size * (1 + high * 0.5);
    this.matrix.makeScale(grow, power / (1 + high * 1.6), grow).setPosition(x, 0.03, z);
    this.mesh.setMatrixAt(this.used++, this.matrix);
  }

  end() { this.mesh.count = this.used; this.mesh.instanceMatrix.needsUpdate = true; }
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
    geometry.setAttribute('edge', new T.Float32BufferAttribute(fade.map((_, i) => (i % 2 ? 1 : -1)), 1));
    geometry.setIndex(index);
    this.uniforms = { tint: { value: new T.Color('#fff') }, alpha: { value: 0 } };
    this.mesh = new T.Mesh(geometry, new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: this.uniforms,
      vertexShader: 'attribute float fade, edge; varying float vFade, vEdge; void main(){ vFade = fade; vEdge = edge; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 tint; uniform float alpha; varying float vFade, vEdge; void main(){ float across = abs(vEdge), core = 1.0 - smoothstep(0.3, 0.55, across); gl_FragColor = vec4(mix(tint, vec3(1.0), core), alpha * smoothstep(0.0, 0.5, vFade) * (1.0 - smoothstep(0.82, 1.0, across)) * mix(0.72, 0.95, core));
        #include <colorspace_fragment>
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.side = new T.Vector3();
    this.along = new T.Vector3();
  }

  update(ball, height, speed, camera, color, dt) {
    const at = new T.Vector3(ball.x, height, ball.y);
    const [tip, older] = this.points, turned = tip && older && tip.distanceTo(at) > 0.2 && (at.x - tip.x) * (tip.x - older.x) + (at.z - tip.z) * (tip.z - older.z) < 0.5 * Math.hypot(at.x - tip.x, at.z - tip.z) * Math.hypot(tip.x - older.x, tip.z - older.z);
    if (turned || tip && tip.distanceTo(at) > 9 || ball.owner && this.uniforms.alpha.value < 0.05) this.points = [];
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
      this.side.subVectors(camera.position, here).cross(this.along).normalize().multiplyScalar(0.34 * (this.wide || 1) * (1 - i / TAIL));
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

export const veil = () => screen('uniform float power; uniform vec2 at; uniform float ratio; varying vec2 vUv; void main(){ float d = length((vUv - at) * vec2(ratio, 1.0)); gl_FragColor = vec4(0.035, 0.025, 0.1, power * mix(0.12, 0.42, smoothstep(0.15, 0.8, d))); }', { power: { value: 0 }, at: { value: new T.Vector2(0.5, 0.5) }, ratio: { value: 1.6 } });

const AIR = [46, 9, 34];
export class Motes {
  constructor(count) {
    const random = seeded(91), geometry = new T.BufferGeometry(), spots = new Float32Array(count * 3), seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) { spots.set(AIR.map((size) => random() * size), i * 3); seeds[i] = random(); }
    geometry.setAttribute('position', new T.BufferAttribute(spots, 3));
    geometry.setAttribute('aSeed', new T.BufferAttribute(seeds, 1));
    this.uniforms = { time: { value: 0 }, at: { value: new T.Vector3() }, tone: { value: new T.Color() }, power: { value: 1 }, tall: { value: 500 } };
    this.mesh = new T.Points(geometry, new T.ShaderMaterial({ uniforms: this.uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `attribute float aSeed; uniform float time, tall; uniform vec3 at; varying float vShine; void main(){
        vec3 size = vec3(${AIR.map((v) => v.toFixed(1))}), p = position + vec3(time * (0.25 + aSeed * 0.3), sin(time * 0.4 + aSeed * 30.0) * 0.7, sin(time * 0.27 + aSeed * 17.0) * 1.1);
        p = mod(p - at + size * 0.5, size) + at - size * 0.5; p.y = 0.5 + mod(position.y + sin(time * 0.33 + aSeed * 40.0) * 0.9, size.y);
        vec3 edge = abs(p - at) / (size * 0.5); vec4 view = viewMatrix * vec4(p, 1.0);
        vShine = (0.35 + 0.65 * pow(0.5 + 0.5 * sin(time * (0.7 + aSeed) + aSeed * 50.0), 2.0)) * (1.0 - smoothstep(0.7, 1.0, max(edge.x, edge.z))) * smoothstep(2.0, 6.0, -view.z) * smoothstep(75.0, 38.0, -view.z);
        gl_Position = projectionMatrix * view; gl_PointSize = clamp((0.05 + aSeed * aSeed * 0.12) * projectionMatrix[1][1] * tall / -view.z, 1.0, 26.0); }`,
      fragmentShader: `uniform vec3 tone; uniform float power; varying float vShine; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(tone * vShine * power * smoothstep(1.0, 0.1, d), 1.0); }` }));
    this.mesh.frustumCulled = false;
  }
}
