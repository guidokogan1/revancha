import { Cinema as Base } from '../../src/gfx/cinema.js';

export class Cinema extends Base {
  constructor(renderer) {
    super(renderer);
    const { material } = this.finish.children[0], from = material.fragmentShader.indexOf('c = film('), to = material.fragmentShader.indexOf('c = mix(c * 12.92');
    material.fragmentShader = `${material.fragmentShader.slice(0, from)} c = max(c * tint * lift, 0.0); float peak = max(c.r, max(c.g, c.b)); c = mix(c, c / max(peak, 1.0), 0.75); c = clamp(c, 0.0, 1.0); ${material.fragmentShader.slice(to)}`;
  }
  end(camera, look, to = null) { super.end(camera, { ...look, blur: 0, wet: 0, edge: 0, bloom: 0, lift: 1, nooks: look.nooks ? 0.55 : 0, grain: 0 }, to); }
}
