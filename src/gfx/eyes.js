export const EYE = { x: 0.192, y: 0.49, z: 0.17, r: 0.2, half: 0.118, mid: 0.192 };
export const MOUTH = 0.212;
const arch = (v, power) => Math.max(0, 1 - Math.abs(v) ** 2.3) ** power;
export const lidTop = (a) => EYE.y + 0.01 * a + 0.126 * arch(a + 0.05 * (1 - a * a), 0.5);
export const lidLow = (a) => EYE.y + 0.01 * a - 0.098 * arch(a - 0.05 * (1 - a * a), 0.52);
const n = (v) => v.toFixed(4);
export const FACE = `
  float arch(float v, float power){ return pow(max(0.0001, 1.0 - pow(max(abs(v), 0.0001), 2.3)), power); }
  float lidTop(float a){ return ${n(EYE.y)} + 0.01 * a + 0.126 * arch(a + 0.05 * (1.0 - a * a), 0.5); }
  float lidLow(float a){ return ${n(EYE.y)} + 0.01 * a - 0.098 * arch(a - 0.05 * (1.0 - a * a), 0.52); }
  float band(float v, float a, float b, float soft){ return smoothstep(a - soft, a + soft, v) * smoothstep(b + soft, b - soft, v); }
  float paintEyes(inout vec3 tone, vec3 p){
    vec3 q = vec3(p.x / uWide, p.yz);
    float side = q.x < 0.0 ? -1.0 : 1.0, a = (abs(q.x) - ${n(EYE.mid)}) / ${n(EYE.half)};
    if (q.z < 0.1 || abs(a) > 1.5 || abs(q.y - ${n(EYE.y)}) > 0.2) return 0.0;
    float soft = max(length(vec2(dFdx(q.y), dFdy(q.y))) * 0.75, 0.0012), inA = clamp(a, -1.0, 1.0);
    float openTop = lidTop(inA), openLow = lidLow(inA), shut = uLid.x;
    float low = openLow + 0.05 * uLid.y * arch(inA, 0.6), top = mix(openTop - (0.012 + uLid.z * 0.075) * arch(inA, 0.5), mix(openLow, openTop, 0.18) + 0.004, shut);
    top = max(top, low);
    float gate = smoothstep(1.0, 0.985, abs(a)), open = smoothstep(-soft, soft, top - q.y) * smoothstep(-soft, soft, q.y - low) * gate;
    vec3 ray = normalize(q - vec3(side * ${n(EYE.x)}, ${n(EYE.y)}, ${n(EYE.z)}));
    vec2 look = ray.xy - uGaze;
    float far = asin(clamp(length(look), 0.0, 1.0)), ease_ = max(soft * 5.0, 0.012), turn = atan(look.y, look.x), glow = smoothstep(0.2, -0.36, look.y);
    float away = smoothstep(0.005, 0.016, soft), fibre = 0.9 + 0.1 * sin(turn * 21.0 + sin(turn * 6.0) * 2.0) * smoothstep(0.24, 0.34, far);
    vec3 iris = uIris * fibre * mix(0.8, mix(2.3, 1.0, away), glow) * mix(1.0, 0.16, smoothstep(0.34, 0.485, far));
    vec3 eye = mix(vec3(0.9, 0.875, 0.86) * mix(0.8, 1.0, smoothstep(0.95, 0.35, length(ray.xy))), iris, smoothstep(0.495 + ease_, 0.495 - ease_, far));
    eye = mix(eye, vec3(0.012, 0.009, 0.011), smoothstep(0.285 + away * 0.09 + ease_ * 1.6, 0.285 + away * 0.09 - ease_ * 1.6, far));
    eye *= mix(0.34, 1.0, smoothstep(0.0, 0.075, top - q.y)) * mix(0.8, 1.0, smoothstep(0.0, 0.03, q.y - low)) * mix(0.72, 1.0, smoothstep(1.0, 0.7, abs(a)));
    eye = mix(eye, vec3(1.0), smoothstep(0.1 + ease_, 0.1 - ease_, distance(look, vec2(0.15, 0.17))) + (0.7 - 0.7 * away) * smoothstep(0.045 + ease_, 0.045 - ease_, distance(look, vec2(-0.14, -0.17))));
    float wing = clamp(a, -1.0, 1.0), tip = 0.0, thick = (mix(0.007, 0.018, smoothstep(-0.9, 0.5, a)) + 0.008 * away) * smoothstep(1.04, 0.86, a) * smoothstep(-1.03, -0.8, a);
    float rise = top + tip * 0.024, lash = band(q.y, rise - 0.004, rise + thick, soft) * step(-1.03, a) * step(a, 1.04);
    float rim = band(q.y, low - 0.008, low + 0.001, soft) * smoothstep(1.02, 0.7, abs(a)), crease = band(q.y, openTop + 0.034, openTop + 0.039, soft + 0.003) * smoothstep(0.95, 0.3, abs(a - 0.08)) * (1.0 - shut * 0.6);
    tone = mix(tone, uWarm * 0.5, crease * 0.5);
    tone = mix(tone, uWarm * 0.55, rim * 0.6);
    tone = mix(tone, eye, open);
    tone = mix(tone, uTone[13], lash);
    return open * (1.0 - lash);
  }
  void paintMouth(inout vec3 tone, vec3 p){
    vec2 q = vec2(p.x / uWide, p.y);
    if (p.z < 0.15 || abs(q.x) > 0.24 || abs(q.y - ${n(MOUTH)}) > 0.18) return;
    float soft = max(length(vec2(dFdx(q.y), dFdy(q.y))) * 0.75, 0.0012), gape = uFace.w, wide = (0.09 + 0.034 * max(uFace.x, 0.0) + 0.018 * gape) * uMouth.x, r = clamp(q.x / wide, -1.0, 1.0), curve = max(1.0 - r * r, 0.0001);
    float bend = (0.016 + 0.018 * uFace.x) * uMouth.y, line = ${n(MOUTH)} - bend * curve + bend * 0.6, inside = smoothstep(1.0, 0.96, abs(q.x) / wide);
    float drop = gape * 0.098 * pow(curve, 0.42), low = line - drop, plump = 0.021 * uMouth.z * pow(curve, 0.7);
    float lips = band(q.y, low - plump, line + plump * 0.55, soft + 0.004) * smoothstep(1.0, 0.8, abs(q.x) / wide);
    tone = mix(tone, uLip, lips * 0.8);
    float seam = 0.0052 * pow(curve, 0.4) + 0.0006;
    float pit = length(vec2((abs(q.x) - wide * 1.02) * 0.9, q.y - line - 0.002)) , shade = smoothstep(0.045, 0.0, abs(q.y - low + 0.034 + plump)) * smoothstep(1.0, 0.2, abs(q.x) / (wide * 0.8));
    tone = mix(tone, uWarm * 0.7, 0.4 * smoothstep(0.022, 0.004, pit) + 0.16 * shade);
    tone = mix(tone, uLip * 0.32, band(q.y, line - seam, line + seam, soft) * inside * (1.0 - smoothstep(0.0, 0.2, gape)));
    float hole = band(q.y, low, line, soft) * inside * smoothstep(0.02, 0.1, gape);
    vec3 deep = mix(vec3(0.17, 0.025, 0.035), vec3(0.78, 0.24, 0.25), smoothstep(0.012, -0.012, length(vec2(q.x * 0.62, q.y - low + 0.012)) - 0.045));
    deep = mix(deep, vec3(0.96, 0.95, 0.92), smoothstep(-soft, soft, q.y - (line - 0.024 * gape * smoothstep(0.0, 0.35, curve))));
    tone = mix(tone, deep, hole);
  }`;
