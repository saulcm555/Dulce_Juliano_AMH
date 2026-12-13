import { expect, jest, test } from '@jest/globals';
import { enviarUnaVez } from '../src/servicios/operaciones';
import { registrarPago } from '../src/servicios/pedidos';
import { obtenerToken } from '../src/servicios/tokenSesion';

jest.mock('../src/servicios/tokenSesion', () => ({ obtenerToken: jest.fn() }));

test('reintentar tras perder la respuesta reutiliza la clave HTTP hasta la confirmación', async () => {
  obtenerToken.mockResolvedValue('token');
  const ok = { status: 201, ok: true, json: async () => ({ id: 1 }) };
  const peticion = jest.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('red')).mockResolvedValue(ok);
  try {
    const cobrar = () => registrarPago(3, { monto: 12, metodo: 'efectivo' }, 1);
    await expect(cobrar()).rejects.toThrow();
    await cobrar();
    await cobrar();
    const claves = peticion.mock.calls.map(([, opciones]) => opciones.headers['Idempotency-Key']);
    expect(claves[0]).toBeTruthy();
    expect(claves[0]).toEqual(claves[1]);
    expect(claves[2]).not.toEqual(claves[1]);
  } finally { peticion.mockRestore(); }
});

test('un doble toque no lanza otro envío y cada integrante usa su propia clave', async () => {
  const enviar = jest.fn(async (clave) => clave);
  const primero = enviarUnaVez(1, '/pedidos', {}, enviar);
  await expect(enviarUnaVez(1, '/pedidos', {}, enviar)).rejects.toThrow(/Espera/);
  expect(await primero).not.toEqual(await enviarUnaVez(2, '/pedidos', {}, enviar));
  expect(enviar).toHaveBeenCalledTimes(2);
});
