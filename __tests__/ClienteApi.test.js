import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { API_URL } from '../src/config/api';
import { construirRuta, ErrorApi, solicitar } from '../src/servicios/api';

const respuesta = (status, cuerpo) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => {
    if (cuerpo === undefined) throw new SyntaxError('sin cuerpo');
    return cuerpo;
  },
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('construirRuta', () => {
  test('omite valores vacíos y une los arreglos con comas', () => {
    expect(construirRuta('/pedidos', {
      estado: ['pendiente', 'listo'], busqueda: 'María José', clienteId: undefined, desde: '', pagina: 2, hasta: null,
    })).toBe('/pedidos?estado=pendiente%2Clisto&busqueda=Mar%C3%ADa%20Jos%C3%A9&pagina=2');
  });

  test('sin consulta devuelve la ruta tal cual', () => {
    expect(construirRuta('/clientes')).toBe('/clientes');
    expect(construirRuta('/clientes', { busqueda: '' })).toBe('/clientes');
  });
});

describe('solicitar', () => {
  test('envía el token y el JSON, y devuelve la respuesta', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuesta(201, { id: 7 }));
    await expect(solicitar('/clientes', {
      metodo: 'POST', token: 'token-prueba', cuerpo: { nombreCompleto: 'Ana' },
    })).resolves.toEqual({ id: 7 });
    expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/clientes`, expect.objectContaining({
      method: 'POST',
      headers: { Authorization: 'Bearer token-prueba', 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombreCompleto: 'Ana' }),
    }));
  });

  test('una consulta GET solo lleva el encabezado de autorización', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuesta(200, { datos: [] }));
    await solicitar('/pedidos', { token: 't', consulta: { estado: ['pendiente'] } });
    const [url, opciones] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_URL}/pedidos?estado=pendiente`);
    expect(opciones).toEqual(expect.objectContaining({ method: 'GET', headers: { Authorization: 'Bearer t' }, body: undefined }));
  });

  test('un formulario multipart se envía sin Content-Type para que se agregue el límite', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuesta(200, { ok: true }));
    const formulario = new FormData();
    await solicitar('/pedidos/1/imagenes/referencia', { metodo: 'PUT', token: 't', formulario });
    expect(fetchMock.mock.calls[0][1]).toEqual(expect.objectContaining({ headers: { Authorization: 'Bearer t' }, body: formulario }));
  });

  test('204 devuelve null', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuesta(204));
    await expect(solicitar('/clientes/1', { metodo: 'DELETE', token: 't' })).resolves.toBeNull();
  });

  test('un 400 conserva el mensaje y los errores por campo', async () => {
    const errores = { telefono: 'Ingresa un teléfono de 7 a 15 dígitos.', 'anticipo.monto': 'Debe ser mayor que 0.' };
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuesta(400, { message: 'Revisa los datos enviados.', errores }));
    const error = await solicitar('/pedidos', { metodo: 'POST', token: 't', cuerpo: {} }).catch((e) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error).toEqual(expect.objectContaining({ status: 400, message: 'Revisa los datos enviados.', errores }));
  });

  test.each([
    [404, 'Pedido no encontrado.'],
    [409, 'El pago supera el saldo pendiente.'],
    [413, 'La imagen supera el tamaño permitido.'],
  ])('un %i muestra el mensaje de la regla de negocio', async (status, message) => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuesta(status, { message }));
    await expect(solicitar('/pedidos/1', { token: 't' })).rejects.toEqual(expect.objectContaining({ status, message }));
  });

  test('si la API no manda mensaje usa uno propio en español', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuesta(415));
    await expect(solicitar('/x', { token: 't' })).rejects.toEqual(
      expect.objectContaining({ status: 415, message: expect.stringMatching(/JPG, PNG o WEBP/) }));
  });

  test('un 401 indica que la sesión terminó', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuesta(401, { message: 'Token inválido.' }));
    const error = await solicitar('/pedidos', { token: 'vencido' }).catch((e) => e);
    expect(error.sesionTerminada).toBe(true);
    expect(error.message).toMatch(/sesión terminó/);
  });

  test('un 5xx no muestra el texto interno del servidor', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuesta(500, { message: 'SQLITE_BUSY detalle interno' }));
    const error = await solicitar('/pedidos', { token: 't' }).catch((e) => e);
    expect(error.status).toBe(500);
    expect(error.message).not.toMatch(/SQLITE/);
  });

  test('sin red lanza un error con status 0', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Network request failed'));
    const error = await solicitar('/pedidos', { token: 't' }).catch((e) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error.sinConexion).toBe(true);
    expect(error.message).toMatch(/conectar/);
  });

  test('cancela la llamada al agotarse el tiempo', async () => {
    jest.useFakeTimers();
    jest.spyOn(globalThis, 'fetch').mockImplementationOnce((_url, { signal }) => new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new Error('AbortError')));
    }));
    const llamada = solicitar('/pedidos', { token: 't', tiempoLimiteMs: 1000 }).catch((e) => e);
    jest.advanceTimersByTime(1000);
    const error = await llamada;
    expect(error.sinConexion).toBe(true);
    expect(error.message).toMatch(/tardó demasiado/);
  });

  test('una respuesta correcta que no es JSON se reporta como error legible', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuesta(200));
    await expect(solicitar('/pedidos', { token: 't' })).rejects.toEqual(
      expect.objectContaining({ status: 200, message: expect.stringMatching(/no se pudo leer/) }));
  });
});
