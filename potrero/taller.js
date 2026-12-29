import { bodyGeometry, LOOK } from './figura.js';

onmessage = ({ data: { id, look, keeper, pixel } }) => {
  LOOK.pixel = pixel; const { attributes, index, userData } = bodyGeometry(look, keeper), parts = Object.fromEntries(Object.entries(attributes).map(([name, { array, itemSize }]) => [name, [array.slice(), itemSize]])), order = index.array.slice();
  postMessage({ id, parts, order, userData: { parts: userData.parts, fit: userData.fit } }, [...Object.values(parts).map(([array]) => array.buffer), order.buffer]);
};
