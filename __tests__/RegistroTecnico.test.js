import { beforeEach, expect, jest, test } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { registrarEventoTecnico, leerRegistroTecnico, borrarRegistroTecnico } from '../src/servicios/registroTecnico';
beforeEach(() => jest.spyOn(console, 'info').mockImplementation(() => {}));
test('solo persiste campos permitidos y elimina cualquier dato sensible adicional', async () => {
  await registrarEventoTecnico({ servicio: 'feriados', categoria: 'red', estadoHttp: 0,
    token: 'secreto', correo: 'persona@example.com', message: 'Authorization secreto', url: '/clientes/123?q=privado' });
  const [evento] = await leerRegistroTecnico();
  expect(Object.keys(evento).sort()).toEqual(['categoria', 'estadoHttp', 'fecha', 'servicio']);
  expect(JSON.stringify(evento)).not.toMatch(/secreto|persona|clientes|privado/);
  expect(evento.categoria).toBe('red');
});
test('limita historial a 100 eventos y permite borrarlo', async () => {
  for (let i = 0; i < 105; i++) await registrarEventoTecnico({ servicio: 'negocio', categoria: 'http', estadoHttp: 503 });
  expect(await leerRegistroTecnico()).toHaveLength(100);
  await borrarRegistroTecnico();
  expect(await leerRegistroTecnico()).toEqual([]);
});
test('un fallo al guardar no interrumpe la aplicación y la cola se recupera', async () => {
  jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disco'));
  await expect(registrarEventoTecnico({ servicio: 'feriados', categoria: 'red' })).resolves.toBeUndefined();
  await registrarEventoTecnico({ servicio: 'feriados', categoria: 'recuperacion', estadoHttp: 200 });
  expect(await leerRegistroTecnico()).toEqual([expect.objectContaining({ categoria: 'recuperacion' })]);
});
