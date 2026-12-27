import { T } from './kit.js';

export const rim = { color: new T.Color('#9fd0ff'), power: 0.55 };
export const toy = ({ hair, ...more }) => {
  const material = new T.MeshPhysicalMaterial({ roughness: hair ? 0.42 : 0.6, ...more });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = { value: rim.color.clone().multiplyScalar(rim.power) };
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim;').replace('#include <opaque_fragment>', 'float edgeOn = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6); outgoingLight += uRim * edgeOn * (0.4 + 0.6 * smoothstep(-0.2, 0.8, normal.y + normal.x * 0.4)) * (0.35 + diffuseColor.rgb); outgoingLight += diffuseColor.rgb * diffuseColor.rgb * 0.05;\n#include <opaque_fragment>');
  };
  return material;
};
export const toon = ({ color = '#ffffff', map = null, hair, vertexColors, glow = '#7fd8ff' }) => new T.ShaderMaterial({ vertexColors: !!vertexColors, uniforms: { c: { value: new T.Color(color) }, map: { value: map }, has: { value: map ? 1 : 0 }, sun: { value: new T.Vector3(-0.55, 0.75, 0.5).normalize() }, g: { value: new T.Color(glow) }, h: { value: hair ? 1 : 0 } },
  vertexShader: 'varying vec3 vN, vP; varying vec2 vU; varying vec3 vC; void main(){ vU = uv; vC = vec3(1.0);\n#ifdef USE_COLOR\n vC = color;\n#endif\n vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform vec3 c, sun, g; uniform sampler2D map; uniform float has, h; varying vec3 vN, vP, vC; varying vec2 vU; void main(){ vec3 n = normalize(vN), e = normalize(cameraPosition - vP), t = c * vC; if (has > 0.5) t *= texture2D(map, vU).rgb; float l = dot(n, sun), a = fwidth(l) + 0.004, s = smoothstep(0.05 - a, 0.05 + a, l), d = smoothstep(-0.55 - a, -0.55 + a, l); vec3 shade = t * mix(vec3(0.42, 0.44, 0.72), vec3(0.62, 0.62, 0.86), d); vec3 o = mix(shade, t, s); float r = 1.0 - dot(n, e); o = mix(o, g, smoothstep(0.66, 0.7, r) * smoothstep(0.1, 0.5, n.x) * 0.85); if (h > 0.5) { float k = dot(n, normalize(sun + e)); o += (c + vec3(0.12, 0.2, 0.34)) * smoothstep(0.978, 0.982, k + sin(vP.x * 120.0) * 0.006) * 0.55; } gl_FragColor = vec4(o, 1.0);
#include <colorspace_fragment>
}` });
