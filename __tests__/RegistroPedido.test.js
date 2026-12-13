import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { ErrorApi } from '../src/servicios/api';
import { crearCliente } from '../src/servicios/clientes';
import { crearPedido, subirImagen } from '../src/servicios/pedidos';
import { registrarPedido } from '../src/servicios/registroPedido';

jest.mock('../src/servicios/clientes', () => ({ crearCliente: jest.fn() }));
jest.mock('../src/servicios/pedidos', () => ({
  TIPOS_IMAGEN: ['referencia', 'comprobante'],
  crearPedido: jest.fn(),
  subirImagen: jest.fn(),
}));

const pedido = {
  clienteId: 4, tipoProducto: 'Pastel', sabor: 'Chocolate', porciones: 20, diseno: 'Crema rosa',
  fechaEntrega: '2099-05-10T20:30:00.000Z', costoTotal: 35, anticipo: { monto: 15, metodo: 'efectivo' },
};
const creado = { id: 9, codigo: 'DJ-1009', pagos: [] };
const referencia = { uri: 'file:///pastel.jpg', mimeType: 'image/jpeg' };
const comprobante = { uri: 'file:///recibo.png', mimeType: 'image/png' };
const sinImagenes = { referencia: null, comprobante: null };

beforeEach(() => {
  jest.clearAllMocks();
  crearPedido.mockResolvedValue(creado);
  subirImagen.mockResolvedValue(undefined);
});

describe('cliente existente', () => {
  test('crea el pedido, sube las imágenes elegidas y confirma con 201', async () => {
    const resultado = await registrarPedido({
      clienteNuevo: null, pedido, imagenes: { referencia, comprobante },
    });
    expect(crearCliente).not.toHaveBeenCalled();
    expect(crearPedido).toHaveBeenCalledWith(pedido, undefined);
    expect(subirImagen.mock.calls).toEqual([[9, 'referencia', referencia], [9, 'comprobante', comprobante]]);
    expect(resultado).toEqual({ status: 201, pedido: creado, imagenesFallidas: [] });
  });

  test('sin imágenes no sube nada', async () => {
    await registrarPedido({ clienteNuevo: null, pedido, imagenes: sinImagenes });
    expect(subirImagen).not.toHaveBeenCalled();
  });

  test('si el pedido falla no sube imágenes y devuelve el error de la API', async () => {
    const error = new ErrorApi('Revisa los datos enviados.', 400, { fechaEntrega: 'Debe ser futura.' });
    crearPedido.mockRejectedValueOnce(error);
    await expect(registrarPedido({ clienteNuevo: null, pedido, imagenes: { referencia, comprobante: null } }))
      .rejects.toBe(error);
    expect(subirImagen).not.toHaveBeenCalled();
  });
});

describe('cliente nuevo', () => {
  const clienteNuevo = { nombreCompleto: 'Ana Ruiz', telefono: '0991234567' };
  const clienteCreado = { id: 12, ...clienteNuevo, pedidosActivos: 0 };

  test('crea primero el cliente y usa su id en el pedido', async () => {
    crearCliente.mockResolvedValueOnce(clienteCreado);
    const alCrearCliente = jest.fn();
    await registrarPedido({ clienteNuevo, pedido: { ...pedido, clienteId: null }, imagenes: sinImagenes }, { alCrearCliente });
    expect(crearCliente).toHaveBeenCalledWith(clienteNuevo, undefined);
    expect(alCrearCliente).toHaveBeenCalledWith(clienteCreado);
    expect(crearPedido).toHaveBeenCalledWith({ ...pedido, clienteId: 12 }, undefined);
  });

  test('avisa el cliente creado aunque después falle el pedido, para no crearlo dos veces', async () => {
    crearCliente.mockResolvedValueOnce(clienteCreado);
    crearPedido.mockRejectedValueOnce(new ErrorApi('No pudimos conectar con el servidor.'));
    const alCrearCliente = jest.fn();
    await expect(registrarPedido({ clienteNuevo, pedido: { ...pedido, clienteId: null }, imagenes: sinImagenes }, { alCrearCliente }))
      .rejects.toBeInstanceOf(ErrorApi);
    expect(alCrearCliente).toHaveBeenCalledWith(clienteCreado);
  });

  test('los errores de validación del cliente se nombran como en el formulario', async () => {
    crearCliente.mockRejectedValueOnce(new ErrorApi('Revisa los datos enviados.', 400, {
      telefono: 'Ingresa un teléfono de 7 a 15 dígitos.',
    }));
    const error = await registrarPedido({ clienteNuevo, pedido, imagenes: sinImagenes }).catch((e) => e);
    expect(error.errores).toEqual({ 'cliente.telefono': 'Ingresa un teléfono de 7 a 15 dígitos.' });
    expect(crearPedido).not.toHaveBeenCalled();
  });

  test('un teléfono repetido (409) se marca en el campo teléfono', async () => {
    crearCliente.mockRejectedValueOnce(new ErrorApi('Ya existe un cliente con ese teléfono.', 409));
    const error = await registrarPedido({ clienteNuevo, pedido, imagenes: sinImagenes }).catch((e) => e);
    expect(error.status).toBe(409);
    expect(error.errores).toEqual({ 'cliente.telefono': 'Ya existe un cliente con ese teléfono.' });
  });
});

describe('imágenes', () => {
  test('si una imagen falla el pedido sigue guardado y se informa cuál faltó', async () => {
    subirImagen.mockRejectedValueOnce(new ErrorApi('La imagen supera el tamaño permitido.', 413));
    const resultado = await registrarPedido({ clienteNuevo: null, pedido, imagenes: { referencia, comprobante } });
    expect(subirImagen).toHaveBeenCalledTimes(2);
    expect(resultado.status).toBe(201);
    expect(resultado.imagenesFallidas).toEqual([
      { tipo: 'referencia', mensaje: 'La imagen supera el tamaño permitido.', status: 413 },
    ]);
  });

  test('un 401 al subir la imagen se informa con su estado para revisar la sesión', async () => {
    subirImagen.mockRejectedValueOnce(new ErrorApi('Tu sesión terminó. Inicia sesión nuevamente.', 401));
    const resultado = await registrarPedido({ clienteNuevo: null, pedido, imagenes: { referencia, comprobante: null } });
    expect(resultado.imagenesFallidas).toEqual([expect.objectContaining({ tipo: 'referencia', status: 401 })]);
  });
});
