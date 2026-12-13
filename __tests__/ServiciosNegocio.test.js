import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { Platform } from 'react-native';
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
import { File } from 'expo-file-system';
import { convertFormDataAsync } from 'expo/src/winter/fetch/convertFormData';
import { prepararImagen } from '../src/servicios/imagenes';
import { obtenerToken } from '../src/servicios/tokenSesion';

jest.mock('../src/servicios/tokenSesion', () => ({ obtenerToken: jest.fn() }));
// La reducción real se prueba en Imagenes.test.js; aquí devuelve la misma imagen.
jest.mock('../src/servicios/imagenes', () => ({ prepararImagen: jest.fn(async (imagen) => imagen) }));
// File de expo-file-system es nativo; en la prueba solo recuerda su uri.
jest.mock('expo-file-system', () => ({ File: class { constructor(uri) { this.uri = uri; } } }));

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
  // El FormData de Node (Jest) convertiría los objetos en texto; este guarda lo que recibe.
  class FormDataNativo {
    partes = new Map();
    nombres = new Map();
    append(clave, valor, nombre) { this.partes.set(clave, valor); this.nombres.set(clave, nombre); }
    get(clave) { return this.partes.get(clave); }
  }
  const FormDataOriginal = globalThis.FormData;
  beforeEach(() => { globalThis.FormData = /** @type {any} */ (FormDataNativo); });
  afterEach(() => { globalThis.FormData = FormDataOriginal; });

  test('en Android e iOS adjunta un File de expo-file-system en el campo imagen', async () => {
    fetchMock.mockResolvedValueOnce(respuesta(204));
    await subirImagen(9, 'referencia', { uri: 'file:///foto.jpg', mimeType: 'image/jpeg' });
    const { metodo, ruta, cuerpo, headers } = llamada();
    expect([metodo, ruta]).toEqual(['PUT', '/pedidos/9/imagenes/referencia']);
    expect(cuerpo).toBeInstanceOf(FormData);
    expect(cuerpo.get('imagen')).toBeInstanceOf(File);
    expect(cuerpo.get('imagen').uri).toBe('file:///foto.jpg');
    expect(headers).toEqual({ Authorization: 'Bearer token-prueba' });
  });

  test('sube la versión reducida que devuelve prepararImagen', async () => {
    prepararImagen.mockResolvedValueOnce({ uri: 'file:///reducida.jpg', mimeType: 'image/jpeg', fileName: null });
    fetchMock.mockResolvedValueOnce(respuesta(204));
    const original = { uri: 'file:///original.heic', width: 4032, height: 3024, mimeType: 'image/heic', fileName: 'IMG_1.heic' };
    await subirImagen(9, 'referencia', original);
    expect(prepararImagen).toHaveBeenCalledWith(original);
    expect(llamada().cuerpo.get('imagen').uri).toBe('file:///reducida.jpg');
  });

  test('en web envía el archivo como Blob', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const archivo = { tipo: 'blob simulado' };
    fetchMock.mockResolvedValueOnce({ blob: async () => archivo }).mockResolvedValueOnce(respuesta(204));
    await subirImagen(9, 'comprobante', { uri: 'blob:http://localhost/123', mimeType: 'image/png' });
    expect(fetchMock.mock.calls[0][0]).toBe('blob:http://localhost/123');
    const { ruta, cuerpo } = llamada(1);
    expect(ruta).toBe('/pedidos/9/imagenes/comprobante');
    expect(cuerpo.get('imagen')).toBe(archivo);
    expect(cuerpo.nombres.get('imagen')).toBe('comprobante.png');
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

  test('fuenteImagen cambia de dirección cuando el pedido se actualiza, para no ver una foto vieja', () => {
    const pedido = /** @type {any} */ ({
      imagenes: { referencia: '/pedidos/9/imagenes/referencia' }, actualizadoEn: '2026-12-08T03:39:11.992Z',
    });
    expect(fuenteImagen(pedido, 'referencia', 't').uri)
      .toBe(`${API_URL}/pedidos/9/imagenes/referencia?v=2026-12-08T03%3A39%3A11.992Z`);
  });
});

describe('expo/fetch y FormData (causa de "no se pudo subir la referencia")', () => {
  /** Lo mínimo que convertFormDataAsync necesita de un FormData. */
  const formulario = (valor) => ({ entries: () => [['imagen', valor]] });

  test('rechaza el objeto { uri, name, type } de React Native', async () => {
    await expect(convertFormDataAsync(/** @type {any} */ (formulario({
      uri: 'file:///foto.jpg', name: 'referencia.jpg', type: 'image/jpeg',
    })), 'limite')).rejects.toThrow('Unsupported FormDataPart implementation');
  });

  test('acepta un archivo con bytes(), nombre y tipo, como File de expo-file-system', async () => {
    const archivo = { name: 'reducida.jpg', type: 'image/jpeg', bytes: async () => new Uint8Array([0xff, 0xd8, 0xff]) };
    const { body } = await convertFormDataAsync(/** @type {any} */ (formulario(archivo)), 'limite');
    const texto = Buffer.from(body).toString('latin1');
    expect(texto).toContain('content-disposition: form-data; name="imagen"; filename="reducida.jpg"');
    expect(texto).toContain('content-type: image/jpeg');
    expect(texto).toContain('\xff\xd8\xff');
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
