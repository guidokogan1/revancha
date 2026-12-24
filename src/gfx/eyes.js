export const EYE = { x: 0.172, y: 0.5, z: 0.228, r: 0.184, half: 0.132, mid: 0.182 };
const arch = (across, power) => Math.max(0, 1 - Math.abs(across) ** 2.1) ** power;
export const slitTop = (across) => EYE.y + 0.012 * across + 0.09 * arch(across + 0.06 * (1 - across * across), 0.58);
export const slitLow = (across) => EYE.y + 0.012 * across - 0.066 * arch(across - 0.08 * (1 - across * across), 0.62);
