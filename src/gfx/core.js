import * as T from 'three';

export const W = 100, H = 64, G0 = 27.5, G1 = 36.5, LIFT = 1.65, BAR = 2.7 * LIFT;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seeded = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const steps = new T.DataTexture(new Uint8Array([96, 96, 176, 255]), 4, 1, T.RedFormat);
steps.minFilter = steps.magFilter = T.NearestFilter;
steps.needsUpdate = true;

export const rim = { value: new T.Color('#ffd9a0') };

export function toon(options = {}) {
  const { rimPower = 0.35, ...rest } = options;
  const material = new T.MeshToonMaterial({ gradientMap: steps, ...rest });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = rim;
    shader.uniforms.uRimPower = { value: rimPower };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim;\nuniform float uRimPower;')
      .replace('#include <opaque_fragment>', `float edge = 1.0 - max(dot(normalize(vViewPosition), normal), 0.0);
        outgoingLight += uRim * uRimPower * smoothstep(0.62, 0.72, edge) * max(normal.y, 0.0);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `toon${rimPower}`;
  return material;
}

export function canvasTexture(width, height, paint, repeat) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  if (repeat) texture.wrapS = texture.wrapT = T.RepeatWrapping;
  return texture;
}

const tint = new T.Color();
const spin = new T.Matrix4();

export class Builder {
  constructor() {
    this.position = [];
    this.normal = [];
    this.color = [];
    this.index = [];
  }

  add(geometry, x, y, z, color, rotY = 0, rotX = 0, rotZ = 0) {
    spin.makeRotationFromEuler(new T.Euler(rotX, rotY, rotZ, 'YXZ')).setPosition(x, y, z);
    geometry.applyMatrix4(spin);
    const base = this.position.length / 3;
    const { position, normal } = geometry.attributes;
    tint.set(color);
    for (let i = 0; i < position.count; i++) {
      this.position.push(position.getX(i), position.getY(i), position.getZ(i));
      this.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      this.color.push(tint.r, tint.g, tint.b);
    }
    for (let i = 0; i < geometry.index.count; i++) this.index.push(base + geometry.index.getX(i));
    geometry.dispose();
    return this;
  }

  box(x, y, z, w, h, d, color, rotY, rotX, rotZ) {
    return this.add(new T.BoxGeometry(w, h, d), x, y, z, color, rotY, rotX, rotZ);
  }

  tube(x, y, z, top, bottom, h, color, sides = 10, rotX = 0, rotZ = 0) {
    return this.add(new T.CylinderGeometry(top, bottom, h, sides), x, y, z, color, 0, rotX, rotZ);
  }

  ball(x, y, z, r, color, squash = 1, detail = 10) {
    const geometry = new T.SphereGeometry(r, detail, Math.round(detail * 0.7));
    geometry.scale(1, squash, 1);
    return this.add(geometry, x, y, z, color);
  }

  mesh(options = {}) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.position, 3));
    geometry.setAttribute('normal', new T.Float32BufferAttribute(this.normal, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.color, 3));
    geometry.setIndex(this.index);
    const mesh = new T.Mesh(geometry, toon({ vertexColors: true, rimPower: 0.12 }));
    mesh.castShadow = options.cast !== false;
    mesh.receiveShadow = true;
    return mesh;
  }
}

export function dispose(root) {
  root.traverse((node) => {
    if (node.geometry) node.geometry.dispose();
    [].concat(node.material || []).forEach((material) => {
      if (material.map) material.map.dispose();
      material.dispose();
    });
  });
}
