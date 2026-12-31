export const SEDES = ['El Potrero', 'Club Social', 'Municipal', 'La Caja', 'El Coloso'];
export const OBRAS = [
  ['El Potrero', '', 60],
  ['Tablones', 'los tablones', 200],
  ['Carteles', 'los carteles', 350],
  ['Club Social', 'mudarte al Club Social', 1200],
  ['Segunda tribuna', 'la segunda tribuna', 2000],
  ['Luces', 'las luces', 3000],
  ['Municipal', 'mudarte al Municipal', 8000],
  ['Cabecera', 'la cabecera', 11000],
  ['Banderas', 'las banderas', 15000],
  ['La Caja', 'mudarte a La Caja', 25000],
  ['Techo', 'el techo', 30000],
  ['Palcos', 'los palcos', 36000],
  ['El Coloso', 'mudarte a El Coloso', 50000],
  ['Bandeja alta', 'la bandeja alta', 65000],
  ['Pantallas', 'las pantallas', 80000],
];
export const TOPE = OBRAS.length - 1;
export const obra = (n) => { if (n <= TOPE) { const [name, de, gente] = OBRAS[n]; return { name, de, gente, sede: Math.floor(n / 3), muda: n > 0 && n % 3 == 0 }; } return { name: `Ampliación ${n - TOPE}`, de: 'la ampliación', gente: 80000 + (n - TOPE) * 5000, sede: 4, muda: false }; };
export const sedeOf = (works) => Math.min(4, Math.floor(works / 3));
export const llena = (sede) => Math.min(TOPE, sede * 3 + 2);
const forced = typeof location != 'undefined' && /[?&]cancha=([1-5])/.exec(location.search);
export const cancha = (works, final) => (forced ? llena(forced[1] - 1) : final ? llena(Math.min(4, sedeOf(works) + 1)) : Math.min(TOPE, works));
