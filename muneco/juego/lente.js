import { Cinema as Base } from '../../src/gfx/cinema.js';
import { ZONE, zoneUniforms } from './zona.js';

export class Cinema extends Base {
  constructor(renderer) {
    super(renderer);
    const { material } = this.finish.children[0], from = material.fragmentShader.indexOf('c = film('), to = material.fragmentShader.indexOf('c = mix(c * 12.92'), body = material.fragmentShader, main = body.indexOf('void main()');
    material.fragmentShader = `${body.slice(0, main)} ${ZONE} ${body.slice(main, from)}
      if (zone > 0.5) { c = crack > 0.0 ? zbreak(vUv, ratio, c) : zoned(c, vUv); if (trailOn > 0.01) c = zstreak(c, vUv, ratio); }
      c = max(c * tint * lift, 0.0); float peak = max(c.r, max(c.g, c.b)); c = mix(c, c / max(peak, 1.0), 0.75); c = clamp(c, 0.0, 1.0); ${body.slice(to)}`;
    this.zoned = zoneUniforms();
    Object.assign(material.uniforms, this.zoned);
  }
  end(camera, look, to = null) {
    const { zone } = this.zoned, was = zone.value;
    if (look.cut) zone.value = 0;
    super.end(camera, { ...look, blur: 0, wet: 0, edge: 0, bloom: 0, lift: 1, nooks: look.nooks ? 0.55 : 0, grain: 0 }, to);
    zone.value = was;
  }
}
