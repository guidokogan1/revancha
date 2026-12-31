import { CLUBS } from '../potrero/datos.js';

const DE = ['del Sur', 'del Norte', 'del Oeste', 'del Bajo', 'del Puerto', 'del Cruce', 'del Centro', 'del Monte', 'del Valle', 'del Fondo', 'de la Loma', 'de la Vía', 'de la Costa', 'de la Plaza', 'de la Isla'];
export const apodo = (id) => { const n = parseInt(String(id).slice(0, 8), 16) || 0, name = CLUBS[n % CLUBS.length]; return { name, club: `${name} ${DE[Math.floor(n / CLUBS.length) % DE.length]}` }; };
