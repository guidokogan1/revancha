export const SKIN = ['#e2a883', '#d79a70', '#cf8f63', '#b87750', '#9a5c3d', '#7d4a34'], CHEEK = ['#cf6238', '#c45f35', '#b9552f', '#a04a28', '#87452a', '#6a3522'];
export const HAIR = { negro: ['#33251f', '#241915'], cast: ['#6a4230', '#4c2e20'], rojo: ['#a8432a', '#8a341c'], rubio: ['#d49a3a', '#b9822c'], gris: ['#96918a', '#6d6963'] };
export const FACE = {
  ancha: { wide: 0.575, taper: 0.12, round: 0.44, ceja: 0.056, nose: { w: 0.175, h: 0.125, d: 0.155, y: 0.59 } },
  larga: { wide: 0.475, taper: 0.02, high: 1.57, round: 0.34, nose: { w: 0.125, h: 0.15, d: 0.18, y: 0.6 } },
  redonda: { wide: 0.495, taper: 0.05, high: 1.45, round: 0.46, ceja: 0.042, boca: 0.84, nose: { w: 0.115, h: 0.1, d: 0.115, y: 0.565 } },
  fina: { wide: 0.465, taper: 0.03, high: 1.48, round: 0.43, ceja: 0.042, boca: 0.86, nose: { w: 0.115, h: 0.105, d: 0.135, y: 0.57 } },
  recta: { wide: 0.505, taper: 0.03, round: 0.32, nose: { w: 0.155, h: 0.12, d: 0.15, y: 0.58 } },
};
export const SHAPE = {
  ancha: { build: { wide: 1.12, limb: 1.1 }, shape: { age: 0.8, brow: 0.94, jaw: 0.84, chin: 0.66, nose: [0.2, 0.15, 0.19], thick: 0.11, long: 0.28, ear: 1.1 } },
  larga: { build: { wide: 1, limb: 1.04 }, shape: { age: 0.6, tall: 1.1, jaw: 0.6, chin: 0.76, nose: [0.15, 0.14, 0.2], thick: 0.09, long: 0.27, ear: 0.95 } },
  redonda: { build: { wide: 0.9, limb: 0.92 }, shape: { age: 0, soft: 1, tall: 0.95, jaw: 0.54, chin: 0.54, nose: [0.11, 0.1, 0.12], thick: 0.065, long: 0.24, ear: 0.88, cheek: 1.15 } },
  fina: { build: { wide: 0.9, limb: 0.94 }, shape: { age: 0.1, soft: 1, tall: 1.04, jaw: 0.5, chin: 0.62, nose: [0.12, 0.11, 0.17], thick: 0.065, long: 0.25, ear: 0.88 } },
  recta: { build: { wide: 1, limb: 1.04 }, shape: { age: 0.3, tall: 1.03, jaw: 0.68, chin: 0.7, nose: [0.17, 0.13, 0.17], thick: 0.09, long: 0.26, ear: 0.92 } },
};
export const BODY = { ancha: { limb: 1.08, waist: 1.1 }, larga: { limb: 1.02, waist: 0.98 }, redonda: { limb: 0.9, waist: 0.97 }, fina: { limb: 0.92, waist: 0.95 }, recta: { limb: 1.02, waist: 1 } };
export const STYLE = { mechones: 'mop', cola: 'cola', calvo: 'calvo', gorro: 'gorro', recto: 'buzz', rodete: 'bun', afro: 'curls', jopo: 'mullet', melena: 'long', trenzas: 'crest', rulos: 'afro', flequillo: 'mop' };
export const NAMES = ['Acosta', 'Aguirre', 'Almada', 'Barrios', 'Benítez', 'Bianchi', 'Cáceres', 'Campos', 'Cardozo', 'Castro', 'Correa', 'Costa', 'Cruz', 'Díaz', 'Durán', 'Escobar', 'Farías', 'Figueroa', 'Flores', 'Franco', 'Funes', 'Gallo', 'Gauna', 'Gil', 'Godoy', 'Gómez', 'Herrera', 'Ibáñez', 'Juárez', 'Lagos', 'Leiva', 'López', 'Lugo', 'Maidana', 'Mansilla', 'Marín', 'Méndez', 'Mercado', 'Molina', 'Montes', 'Mora', 'Navarro', 'Ochoa', 'Ojeda', 'Olmos', 'Ortiz', 'Páez', 'Peralta', 'Pereyra', 'Pinto', 'Ramos', 'Reyes', 'Rivas', 'Robles', 'Rojas', 'Romero', 'Rosso', 'Ruiz', 'Sánchez', 'Silva', 'Sosa Vera', 'Suárez', 'Tapia', 'Toro', 'Torres', 'Valdez', 'Vargas', 'Vera', 'Villa', 'Zárate'].filter((name) => !name.includes(' '));
export const CLUBS = ['Teros', 'Horneros', 'Carpinchos', 'Yacarés', 'Avispas', 'Grillos', 'Zorros', 'Tuercas', 'Martillos', 'Adoquines', 'Baldosas', 'Cascotes', 'Fósforos', 'Chispas', 'Faroles', 'Cometas', 'Volcanes', 'Mareas', 'Granizo', 'Tormenta', 'Vendaval', 'Sifones', 'Trompos', 'Bizcochos', 'Persianas', 'Rebote', 'Garrote', 'Baldío', 'Potrillos', 'Mulitas', 'Lechuzas', 'Pirañas', 'Mandarinas', 'Bujías', 'Alambres', 'Escobas', 'Ladrillos', 'Remaches', 'Estampida', 'Molinos'];
export const WOOL = [
  { hue: '#1c6b3c', ink: '#fff6e4', wool: { knit: '#2f8f4e' }, kit: ['#0e4d34', '#f4f6ff', '#0e4d34', '#ffffff'] },
  { hue: '#a83a72', ink: '#fff6e4', wool: { knit: '#c9527c', felt: '#3a2038' }, kit: ['#ff7ab8', '#3a1a3a', '#ff7ab8', '#3a1a3a'] },
  { hue: '#f4ead2', ink: '#23222e', wool: { knit: '#e6dcc4', raya: '#27356e', digit: '#27356e', felt: '#27356e' }, kit: ['#f4f1e6', '#27356e', '#f4f1e6', '#27356e'] },
  { hue: '#2f7f9c', ink: '#fff6e4', wool: { knit: '#5aa9c8', felt: '#23344a' }, kit: ['#5cc8f0', '#17304f', '#5cc8f0', '#17304f'] },
  { hue: '#23222e', ink: '#ffcf1f', wool: { knit: '#30303c', raya: '#e2a41f', digit: '#f0b63a', felt: '#1c1c26' }, kit: ['#2c2a40', '#17162a', '#ffd21f', '#ffd21f'] },
  { hue: '#27356e', ink: '#fff6e4', wool: { knit: '#2c3a78', felt: '#d9ceb4' }, kit: ['#2746b8', '#f4f6ff', '#2746b8', '#ffffff'] },
  { hue: '#146b66', ink: '#fff6e4', wool: { knit: '#1f8f86' }, kit: ['#0b5f6e', '#f4f1e6', '#0b5f6e', '#ffffff'] },
  { hue: '#5f6675', ink: '#fff6e4', wool: { knit: '#8f93a0', raya: '#23222e', digit: '#23222e', felt: '#23222e' }, kit: ['#aeb6c8', '#23222e', '#aeb6c8', '#23222e'] },
];
export const GLOVES = [{ wool: { knit: '#d8702a' }, kit: ['#ff8a1f', '#23222e', '#ff8a1f', '#ffffff'] }, { wool: { knit: '#5a4a8a' }, kit: ['#5a3fb0', '#23222e', '#5a3fb0', '#ffffff'] }, { wool: { knit: '#8fa83a' }, kit: ['#b9dc3a', '#23222e', '#b9dc3a', '#23222e'] }];
export const LINES = {
  halcones: ['¿Otra vez ustedes?', 'Entrenamos todo el año para esto.', 'No nos olvidamos de la última.', 'Acá se termina la racha.', '¿Marzo? No me suena.', 'Este año también nos reímos.', 'Los extrañábamos. Un poco.', 'Esta vez trajimos pañuelos.'],
  galgos: ['¿Trajeron pelota?'], tornado: ['Avisen cuando empiecen.'], titanes: ['Acá mandamos nosotros.', 'La copa ya tiene lugar en casa.'],
  final: ['Ya reservamos la pizzería.', 'Traje bolso para la copa.', 'La foto ya está sacada.', 'Practicamos levantar la copa.', 'Ya mandamos a grabar la copa.', 'Llegaron lejos. Hasta acá.', 'Miren la copa ahora, después no.', 'Vinieron a perder la final.'],
  any: ['¿Quién trajo el inflador?', 'Traje dos medias distintas.', 'Hoy estreno botines.', 'Mi tía vino a verme.', 'Apuren, que hay siesta.', 'Prometí un gol en casa.', 'Esa camiseta destiñe.', '¿Vale de rodilla?', 'El árbitro es mi vecino.', 'Vinimos por el choripán.', 'Ayer ganamos. Al truco.', 'Ensayamos el festejo.', 'Yo corro si llueve.', '¿Cambio de arco? No, gracias.', 'El nueve durmió poco.', 'Dejé el horno prendido.', 'Terminemos antes de que llueva.', 'El que pierde paga la gaseosa.', '¿Ustedes son los de rojo?', 'Mi abuela ataja mejor.', 'Les damos un gol de ventaja.', 'Se nos enfría la comida.', 'Hoy no perdemos ni el sorteo.', 'Dos minutos y nos vamos.', 'Acá la pelota pica raro.', 'Trajimos hinchada.', 'Esa pelota es nuestra.', 'Mañana no van a poder caminar.', 'Jueguen tranquilos, total.', 'Tenemos suplentes más altos.'],
};
export const STORY = ['El año pasado Halcones nos ganó la final.', 'Cinco a cero. Se rieron hasta marzo.', 'Nos esperan en la final. Hoy hay revancha.'];
export const BEATS = {
  2: 'Halcones quiere otra. Primero, Titanes.', 3: 'Titanes también cayó. Ya nos conocen.', 4: 'Ahora todos entrenan para ganarnos.', 5: 'Halcones volvió. Nos espera en la final.', 6: 'Halcones ya no se ríe en marzo.', 7: 'Titanes quiere su copa. Que la gane.', 8: 'En el barrio todos quieren ser nosotros.', 9: 'Halcones mandó un espía. Vino con la camiseta.', 10: 'Diez torneos. ¿Quién espera en la final? Halcones.',
  halcones: ['Halcones otra vez. No aprenden más.', 'Otro año, otra final, otra vez Halcones.'], titanes: ['Titanes volvió. Más grandes, igual de lentos.'],
  any: ['Otra copa. Ya no entran en el estante.', 'Hay equipos nuevos. La cancha es la misma.', 'Nos quieren ganar todos. Que hagan fila.', 'La copa duerme en casa. Hay que cuidarla.'],
};
