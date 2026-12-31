const plain = (one) => one != null && typeof one == 'object' && !Array.isArray(one);
const count = (n, least = 0) => Number.isFinite(n) && n >= least && n < 1e9;
const clean = (value, deep = 0) => {
  if (value == null || typeof value == 'boolean') return true; if (typeof value == 'number') return Number.isFinite(value); if (typeof value == 'string') return value.length <= 80 && !/[<>"&`\\]/.test(value); if (deep > 6) return false;
  if (Array.isArray(value)) return value.length <= 400 && value.every((one) => clean(one, deep + 1)); return Object.entries(value).every(([key, one]) => /^[\p{L}\p{N} _.-]{1,60}$/u.test(key) && !/^(__proto__|constructor|prototype)$/.test(key) && clean(one, deep + 1));
};
export const sano = (libro) => plain(libro) && (libro.v === 1 || libro.v === 2) && Number.isInteger(libro.level) && count(libro.level, 1) && count(libro.step) && count(libro.coins) && plain(libro.five) && Array.isArray(libro.squad) && libro.squad.length >= 5 && libro.squad.length <= 400 && libro.squad.every((one) => plain(one) && one.id != null && count(one.n, 1) && typeof one.slot == 'string') && Object.values(libro.five).every((id) => libro.squad.some((one) => one.id === id)) && !('red' in libro) && !('copia' in libro) && clean(libro);
