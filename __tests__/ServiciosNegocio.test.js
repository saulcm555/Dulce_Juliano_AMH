import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { API_URL } from '../src/config/api';
import { ErrorApi } from '../src/servicios/api';
import {
  actualizarCliente, crearCliente, eliminarCliente, listarClientes, obtenerCliente,
} from '../src/servicios/clientes';
import { obtenerResumenFinanzas } from '../src/servicios/finanzas';
import {
  actualizarPedido, anularPago, cambiarEstadoPedido, crearPedido, ESTADOS_ACTIVOS, fuenteImagen, listarPagos,
  listarPedidos, obtenerPedido, quitarImagen, registrarPago, subirImagen,
} from '../src/servicios/pedidos';
import { obtenerToken } from '../src/servicios/tokenSesion';

jest.mock('../src/servicios/tokenSesion', () => ({ obtenerToken: jest.fn() }));

const respuesta = (status, cuerpo) => ({ ok: status < 300, status, json: async () => cuerpo });
const lista = (datos = []) => ({ datos, paginacion: { pagina: 1, limite: 20, total: datos.length } });
let fetchMock;

beforeEach(() => {
  obtenerToken.mockResolvedValue('token-prueba');
  fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta(200, {}));
});
afterEach(() => jest.restoreAllMocks());

/** Devuelve [ruta sin API_URL, método, cuerpo leído, encabezados] de la llamada número `n`. */
function llamada(n = 0) {
  const [url, opciones] = fetchMock.mock.calls[n];
  const cuerpo = typeof opciones.body === 'string' ? JSON.parse(opciones.body) : opciones.body;
  return { ruta: url.replace(API_URL, ''), metodo: opciones.method, cuerpo, headers: opciones.headers };
}

describe('sesión', () => {
  test('toda llamada lleva el token guardado', async () => {
    fetchMock.mockResolvedValueOnce(respuesta(200, lista()));
    await listarClientes();
    expect(llamada().headers.Authorization).toBe('Bearer token-prueba');
  });

  test('sin token responde 401 sin llamar a la API', async () => {
    obtenerToken.mockResolvedValueOnce(null);
    const error = await listarPedidos().catch((e) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error.sesionTerminada).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('un id no puede alterar la ruta', async () => {
    await obtenerPedido(/** @type {any} */ ('1/../../auth/me'));
    expect(llamada().ruta).toBe('/pedidos/1%2F..%2F..%2Fauth%2Fme');
  });
});

describe('clientes', () => {
  test('lista con búsqueda y paginación, sin enviar una búsqueda vacía', async () => {
    const datos = lista([{ id: 1, nombreCompleto: 'Ana' }]);
    fetchMock.mockResolvedValueOnce(respuesta(200, datos)).mockResolvedValueOnce(respuesta(200, lista()));
    await expect(listarClientes({ busqueda: ' maría ', pagina: 2, limite: 50 })).resolves.toEqual(datos);
    await listarClientes({ busqueda: '   ' });
    expect(llamada(0).ruta).toBe('/clientes?busqueda=mar%C3%ADa&pagina=2&limite=50');
    expect(llamada(1).ruta).toBe('/clientes');
  });

  test('obtiene, crea, edita y elimina', async () => {
    fetchMock.mockResolvedValueOnce(respuesta(200, { id: 3 }))
      .mockResolvedValueOnce(respuesta(201, { id: 4 }))
      .mockResolvedValueOnce(respuesta(200, { id: 4 }))
      .mockResolvedValueOnce(respuesta(204));
    await obtenerCliente(3);
    await expect(crearCliente({ nombreCompleto: 'Luis', telefono: '0991234567' })).resolves.toEqual({ id: 4 });
    await actualizarCliente(4, { notas: 'Prefiere WhatsApp' });
    await expect(eliminarCliente(4)).resolves.toBeUndefined();
    expect([0, 1, 2, 3].map((n) => [llamada(n).metodo, llamada(n).ruta])).toEqual([
      ['GET', '/clientes/3'], ['POST', '/clientes'], ['PATCH', '/clientes/4'], ['DELETE', '/clientes/4'],
    ]);
    expect(llamada(1).cuerpo).toEqual({ nombreCompleto: 'Luis', telefono: '0991234567' });
    expect(llamada(2).cuerpo).toEqual({ notas: 'Prefiere WhatsApp' });
  });

  test('un teléfono repetido llega como 409 con el mensaje de la API', async () => {
    fetchMock.mockResolvedValueOnce(respuesta(409, { message: 'Ya existe un cliente con ese teléfono.' }));
    await expect(crearCliente({ nombreCompleto: 'Luis', telefono: '0991234567' }))
      .rejects.toEqual(expect.objectContaining({ status: 409, message: 'Ya existe un cliente con ese teléfono.' }));
  });
});

describe('pedidos', () => {
  test('lista con varios estados, fechas como Date y búsqueda por código', async () => {
    fetchMock.mockResolvedValueOnce(respuesta(200, lista()));
    await listarPedidos({
      estado: ESTADOS_ACTIVOS,
      desde: new Date('2027-01-10T05:00:00.000Z'),
      hasta: '2027-01-11T05:00:00.000Z',
      busqueda: ' DJ-1001 ',
      orden: 'desc',
      limite: 100,
    });
    const ruta = decodeURIComponent(llamada().ruta);
    expect(ruta).toBe('/pedidos?estado=pendiente,en_proceso,listo&orden=desc&limite=100'
      + '&desde=2027-01-10T05:00:00.000Z&hasta=2027-01-11T05:00:00.000Z&busqueda=DJ-1001');
  });

  test('crea el pedido con anticipo en una sola llamada', async () => {
    const datos = {
      clienteId: 1, tipoProducto: 'Pastel', sabor: 'Chocolate', porciones: 20, diseno: 'Crema rosa',
      fechaEntrega: '2027-01-10T14:00:00-05:00', costoTotal: 35, anticipo: { monto: 15, metodo: /** @type {const} */ ('efectivo') },
    };
    fetchMock.mockResolvedValueOnce(respuesta(201, { id: 9, codigo: 'DJ-1009', pagos: [] }));
    await expect(crearPedido(datos)).resolves.toEqual(expect.objectContaining({ codigo: 'DJ-1009' }));
    expect(llamada()).toEqual(expect.objectContaining({ metodo: 'POST', ruta: '/pedidos', cuerpo: datos }));
  });

  test('los errores por campo del 400 llegan a quien llama', async () => {
    const errores = { fechaEntrega: 'La fecha de entrega debe ser posterior al momento actual.' };
    fetchMock.mockResolvedValueOnce(respuesta(400, { message: 'Revisa los datos enviados.', errores }));
    const error = await crearPedido(/** @type {any} */ ({})).catch((e) => e);
    expect(error.errores).toEqual(errores);
  });

  test('edita, cambia estado, registra y anula pagos', async () => {
    await actualizarPedido(9, { sabor: 'Vainilla' });
    await cambiarEstadoPedido(9, 'en_proceso');
    await listarPagos(9);
    await registrarPago(9, { monto: 10, metodo: 'transferencia' });
    await anularPago(9, 21, '  Monto equivocado ');
    expect([0, 1, 2, 3, 4].map((n) => [llamada(n).metodo, llamada(n).ruta, llamada(n).cuerpo])).toEqual([
      ['PATCH', '/pedidos/9', { sabor: 'Vainilla' }],
      ['PATCH', '/pedidos/9/estado', { estado: 'en_proceso' }],
      ['GET', '/pedidos/9/pagos', undefined],
      ['POST', '/pedidos/9/pagos', { monto: 10, metodo: 'transferencia' }],
      ['POST', '/pedidos/9/pagos/21/anulacion', { motivo: 'Monto equivocado' }],
    ]);
  });
});

describe('imágenes', () => {
  // En React Native, FormData acepta { uri, name, type }; el de Node (Jest) lo convertiría en texto.
  class FormDataNativo {
    partes = new Map();
    append(clave, valor) { this.partes.set(clave, valor); }
    get(clave) { return this.partes.get(clave); }
  }
  const FormDataOriginal = globalThis.FormData;
  beforeEach(() => { globalThis.FormData = /** @type {any} */ (FormDataNativo); });
  afterEach(() => { globalThis.FormData = FormDataOriginal; });

  test('sube la foto como multipart en el campo imagen', async () => {
    fetchMock.mockResolvedValueOnce(respuesta(204));
    await subirImagen(9, 'referencia', { uri: 'file:///foto.png', mimeType: 'image/png' });
    const { metodo, ruta, cuerpo, headers } = llamada();
    expect([metodo, ruta]).toEqual(['PUT', '/pedidos/9/imagenes/referencia']);
    expect(cuerpo).toBeInstanceOf(FormData);
    expect(cuerpo.get('imagen')).toEqual({ uri: 'file:///foto.png', name: 'referencia.png', type: 'image/png' });
    expect(headers).toEqual({ Authorization: 'Bearer token-prueba' });
  });

  test('sin tipo MIME usa JPG y conserva el nombre original si existe', async () => {
    fetchMock.mockResolvedValue(respuesta(204));
    await subirImagen(9, 'comprobante', { uri: 'file:///a' });
    await subirImagen(9, 'comprobante', { uri: 'file:///b', fileName: 'recibo.webp', mimeType: 'image/webp' });
    expect(llamada(0).cuerpo.get('imagen')).toEqual(expect.objectContaining({ name: 'comprobante.jpg', type: 'image/jpeg' }));
    expect(llamada(1).cuerpo.get('imagen')).toEqual(expect.objectContaining({ name: 'recibo.webp' }));
  });

  test('rechaza un tipo de imagen desconocido sin llamar a la API', async () => {
    await expect(subirImagen(9, /** @type {any} */ ('perfil'), { uri: 'file:///a' })).rejects.toThrow(/no válido/);
    await expect(quitarImagen(9, /** @type {any} */ ('../x'))).rejects.toThrow(/no válido/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('quita una imagen', async () => {
    fetchMock.mockResolvedValueOnce(respuesta(204));
    await quitarImagen(9, 'comprobante');
    expect([llamada().metodo, llamada().ruta]).toEqual(['DELETE', '/pedidos/9/imagenes/comprobante']);
  });

  test('fuenteImagen arma la URL con el token o devuelve null si no hay imagen', () => {
    const pedido = /** @type {any} */ ({ imagenes: { referencia: '/pedidos/9/imagenes/referencia', comprobante: null } });
    expect(fuenteImagen(pedido, 'referencia', 't')).toEqual({
      uri: `${API_URL}/pedidos/9/imagenes/referencia`, headers: { Authorization: 'Bearer t' },
    });
    expect(fuenteImagen(pedido, 'comprobante', 't')).toBeNull();
  });
});

describe('finanzas', () => {
  test('pide el resumen con los meses indicados', async () => {
    const resumen = { mesActual: '2027-01', cobradoMesActual: 120.5, ingresosMensuales: [] };
    fetchMock.mockResolvedValueOnce(respuesta(200, resumen)).mockResolvedValueOnce(respuesta(200, resumen));
    await expect(obtenerResumenFinanzas({ meses: 12 })).resolves.toEqual(resumen);
    await obtenerResumenFinanzas();
    expect(llamada(0).ruta).toBe('/finanzas/resumen?meses=12');
    expect(llamada(1).ruta).toBe('/finanzas/resumen');
  });
});
