export const TRATOS = { fijo: { k: 0.4, pic: 'moneda', dice: (n) => `${n} por partido` }, triunfo: { k: 0.7, pic: 'copa', dice: (n) => `${n} por triunfo` }, ascenso: { k: 4, pic: 'subir', dice: (n) => `${n} si subís` } };
const MARCAS = [
  [['Ferretería Don Mario', 'Don Mario'], ['Pizzería La Gloria', 'La Gloria'], ['Almacén Rosita', 'Rosita'], ['Kiosco El Tano', 'El Tano']],
  [['Gomería Rulo', 'Rulo'], ['Heladería Pingüi', 'Pingüi'], ['Fideos La Nona', 'La Nona'], ['Colchones Siestón', 'Siestón']],
  [['Yerba La Ronda', 'La Ronda'], ['Gaseosa Burbuja', 'Burbuja'], ['Banco Colchón', 'Banco Colchón'], ['Aerolíneas Pampa', 'Pampa']],
];
export const marca = (n) => { const [name, corto] = MARCAS[Math.floor(n / 4)][n % 4]; return { name, corto }; };
export const ofertas = (level, dice) => {
  const roll = dice(level * 409 + 19), tier = Math.min(2, Math.floor((level - 1) / 4)), all = Object.keys(TRATOS), out = Math.floor(roll() * 3), first = Math.floor(roll() * 4), next = (first + 1 + Math.floor(roll() * 3)) % 4;
  return all.filter((_, i) => i != out).map((kind, i) => ({ kind, marca: tier * 4 + (i ? next : first) }));
};
