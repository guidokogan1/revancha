export const SEDES = ['El Potrero', 'Club Social', 'Municipal', 'La Caja', 'El Coloso'];
export const sedeOf = (level) => { const forced = /[?&]cancha=([1-5])/.exec(location.search); if (forced) return forced[1] - 1; if (level > 10) return level % 5 ? 1 + (level % 4) : 0; return level < 3 ? level - 1 : level < 5 ? 2 : level < 8 ? 3 : 4; };
