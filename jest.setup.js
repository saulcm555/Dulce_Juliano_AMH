/* global jest, beforeEach */
// AsyncStorage es un módulo nativo: en Jest se usa su simulación oficial en memoria.
// Se vacía antes de cada prueba para que la caché sin conexión de una prueba no aparezca en otra.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

beforeEach(async () => {
  const modulo = require('@react-native-async-storage/async-storage');
  await (modulo.default ?? modulo).clear();
});
