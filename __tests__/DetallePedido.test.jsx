import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { NegocioProvider } from '../src/contexto/NegocioContext';
import DetallePedidoScreen from '../src/screens/admin/DetallePedidoScreen';
import { ErrorApi } from '../src/servicios/api';
import { actualizarPedido, eliminarPedido, anularPago, cambiarEstadoPedido, obtenerPedido, registrarPago, subirImagen } from '../src/servicios/pedidos';
import { obtenerFotoLocal } from '../src/servicios/fotosPedido';
import { elegirImagen } from '../src/servicios/seleccionImagen';
import { obtenerToken } from '../src/servicios/tokenSesion';
import { ACCIONES_ESTADO, motivoBloqueoEstado, validarAbono, validarMotivo } from '../src/utils/detallePedido';

jest.mock('../src/contexto/AccesoLocal', () => ({ useSesion: () => ({ usuario: { id: 7, rol: 'admin' }, validarSesion: jest.fn() }) }));
jest.mock('../src/servicios/tokenSesion', () => ({ obtenerToken: jest.fn() }));
jest.mock('../src/servicios/pedidos', () => ({
  ...jest.requireActual('../src/servicios/pedidos'),
  obtenerPedido: jest.fn(),
  registrarPago: jest.fn(),
  cambiarEstadoPedido: jest.fn(),
  anularPago: jest.fn(),
  actualizarPedido: jest.fn(),
  eliminarPedido: jest.fn(),
  subirImagen: jest.fn(),
}));
jest.mock('../src/servicios/seleccionImagen', () => ({ elegirImagen: jest.fn() }));
jest.mock('../src/servicios/fotosPedido', () => ({ obtenerFotoLocal: jest.fn(), limpiarFotosDescargadas: jest.fn() }));

const anticipo = {
  id: 5, pedidoId: 1, monto: 20, metodo: 'efectivo', tipo: 'anticipo', fechaPago: '2026-12-01T15:00:00.000Z',
  notas: null, recibidoPor: { id: 1, nombre: 'Enny' }, anulacion: null,
};

/** Pedido DJ-1001 de $35 con un anticipo de $20 (saldo $15). */
function pedido(cambios = {}) {
  return {
    id: 1, revision: 3, codigo: 'DJ-1001',
    cliente: { id: 1, nombreCompleto: 'María Zambrano', telefono: '0991234567' },
    especificaciones: { tipoProducto: 'Pastel', sabor: 'Chocolate', relleno: 'Manjar', porciones: 20, diseno: 'Crema rosa' },
    fechaEntrega: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    estado: 'pendiente', costoTotal: 35, montoPagado: 20, saldoPendiente: 15, estadoPago: 'parcial', notas: null,
    imagenes: { referencia: null, comprobante: null }, registradoPor: { id: 1, nombre: 'Enny' },
    creadoEn: '2026-12-01T15:00:00.000Z', actualizadoEn: '2026-12-01T15:00:00.000Z',
    pagos: [anticipo],
    ...cambios,
  };
}

const abrir = () => render(
  <NegocioProvider alSesionVencida={jest.fn()}>
    <DetallePedidoScreen id={1} />
  </NegocioProvider>
);

beforeEach(() => {
  jest.clearAllMocks();
  obtenerToken.mockResolvedValue('token-prueba');
  obtenerFotoLocal.mockImplementation(async (p, tipo) => (p.imagenes[tipo] ? `file:///cache/fotos-pedidos/pedido-${p.id}-${tipo}-${p.actualizadoEn}` : null));
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

describe('reglas de la pantalla', () => {
  test('el abono debe ser positivo, válido y no mayor que el saldo', () => {
    expect(validarAbono('', 15)).toMatch(/Escribe el monto/);
    expect(validarAbono('abc', 15)).toMatch(/monto válido/);
    expect(validarAbono('0', 15)).toBe('Debe ser mayor que 0.');
    expect(validarAbono('15,01', 15)).toBe('No puede superar el saldo de $15,00.');
    expect(validarAbono('15', 15)).toBeNull();
    expect(validarAbono('0,1', 0.3)).toBeNull();
  });

  test('el motivo de anulación tiene entre 3 y 300 caracteres', () => {
    expect(validarMotivo(' no ')).toMatch(/mínimo 3/);
    expect(validarMotivo('x'.repeat(301))).toMatch(/300/);
    expect(validarMotivo('Monto mal escrito')).toBeNull();
  });

  test('los estados siguen el flujo del backend y no se entrega con saldo', () => {
    expect(ACCIONES_ESTADO.pendiente.map((a) => a.estado)).toEqual(['en_proceso']);
    expect(ACCIONES_ESTADO.listo.map((a) => a.estado)).toEqual(['entregado', 'en_proceso']);
    expect(ACCIONES_ESTADO.entregado).toEqual([]);
    expect(motivoBloqueoEstado(/** @type {any} */ (pedido({ saldoPendiente: 15 })), 'entregado')).toMatch(/Cobra el saldo de \$15,00/);
    expect(motivoBloqueoEstado(/** @type {any} */ (pedido({ saldoPendiente: 0 })), 'entregado')).toBeNull();
  });
});

describe('detalle del pedido', () => {
  test('muestra los datos, el saldo y el historial de pagos', async () => {
    obtenerPedido.mockResolvedValue(pedido());
    await abrir();
    expect(await screen.findByText('María Zambrano')).toBeTruthy();
    expect(screen.getByText('Teléfono: 0991234567')).toBeTruthy();
    expect(screen.getByText('Relleno: Manjar')).toBeTruthy();
    expect(screen.getByLabelText('Saldo pendiente: $15,00')).toBeTruthy();
    expect(screen.getByText('Anticipo · Efectivo')).toBeTruthy();
    expect(obtenerPedido).toHaveBeenCalledWith(1);
  });

  test('registra un abono y vuelve a cargar el pedido', async () => {
    obtenerPedido.mockResolvedValueOnce(pedido()).mockResolvedValueOnce(pedido({
      montoPagado: 35, saldoPendiente: 0, estadoPago: 'pagado',
      pagos: [anticipo, { ...anticipo, id: 6, monto: 15, metodo: 'transferencia', tipo: 'liquidacion' }],
    }));
    registrarPago.mockResolvedValueOnce({ id: 6 });
    await abrir();
    await fireEvent.changeText(await screen.findByLabelText('Monto del abono'), '15');
    await fireEvent.press(screen.getByRole('radio', { name: 'Transferencia' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Registrar abono' }));

    expect(registrarPago).toHaveBeenCalledWith(1, { monto: 15, metodo: 'transferencia' }, 7);
    expect(await screen.findByText('Pedido pagado por completo.')).toBeTruthy();
    expect(screen.getByText('Liquidación · Transferencia')).toBeTruthy();
    expect(obtenerPedido).toHaveBeenCalledTimes(2);
  });

  test('no envía un abono mayor que el saldo', async () => {
    obtenerPedido.mockResolvedValue(pedido());
    await abrir();
    await fireEvent.changeText(await screen.findByLabelText('Monto del abono'), '20');
    await fireEvent.press(screen.getByRole('button', { name: 'Registrar abono' }));
    expect(screen.getByText('No puede superar el saldo de $15,00.')).toBeTruthy();
    expect(registrarPago).not.toHaveBeenCalled();
  });

  test('muestra la regla de negocio si la API rechaza el abono', async () => {
    obtenerPedido.mockResolvedValue(pedido());
    registrarPago.mockRejectedValueOnce(new ErrorApi('El pago supera el saldo pendiente de $5.00.', 409));
    await abrir();
    await fireEvent.changeText(await screen.findByLabelText('Monto del abono'), '10');
    await fireEvent.press(screen.getByRole('button', { name: 'Registrar abono' }));
    expect(await screen.findByText('El pago supera el saldo pendiente de $5.00.')).toBeTruthy();
  });

  test('avanza el estado del pedido', async () => {
    obtenerPedido.mockResolvedValueOnce(pedido()).mockResolvedValueOnce(pedido({ estado: 'en_proceso' }));
    cambiarEstadoPedido.mockResolvedValueOnce(pedido({ estado: 'en_proceso' }));
    await abrir();
    await fireEvent.press(await screen.findByRole('button', { name: 'Empezar a preparar' }));
    expect(cambiarEstadoPedido).toHaveBeenCalledWith(1, 'en_proceso');
    expect(await screen.findByRole('button', { name: 'Marcar como listo' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Volver a pendiente' })).toBeTruthy();
  });

  test('no deja entregar con saldo pendiente', async () => {
    obtenerPedido.mockResolvedValue(pedido({ estado: 'listo' }));
    await abrir();
    expect(await screen.findByRole('button', { name: 'Marcar como entregado' })).toBeDisabled();
    expect(screen.getByText('Cobra el saldo de $15,00 antes de entregar.')).toBeTruthy();
  });

  test('cancelar pide confirmación antes de llamar a la API', async () => {
    obtenerPedido.mockResolvedValue(pedido());
    cambiarEstadoPedido.mockResolvedValueOnce(pedido({ estado: 'cancelado' }));
    await abrir();
    await fireEvent.press(await screen.findByRole('button', { name: 'Cancelar pedido' }));
    expect(cambiarEstadoPedido).not.toHaveBeenCalled();
    const [titulo, , botones] = Alert.alert.mock.calls.at(-1);
    expect(titulo).toBe('Cancelar pedido');
    await act(async () => { botones[1].onPress(); });
    expect(cambiarEstadoPedido).toHaveBeenCalledWith(1, 'cancelado');
  });

  test('anula un pago con su motivo', async () => {
    obtenerPedido.mockResolvedValueOnce(pedido()).mockResolvedValueOnce(pedido({
      montoPagado: 0, saldoPendiente: 35, estadoPago: 'pendiente',
      pagos: [{ ...anticipo, tipo: null, anulacion: { fecha: '2026-12-07T15:00:00.000Z', motivo: 'Monto mal escrito', anuladoPor: { id: 1, nombre: 'Enny' } } }],
    }));
    anularPago.mockResolvedValueOnce({});
    await abrir();
    await fireEvent.press(await screen.findByRole('button', { name: 'Anular pago de $20,00' }));
    await fireEvent.changeText(screen.getByLabelText('Motivo de la anulación'), 'no');
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar anulación' }));
    expect(anularPago).not.toHaveBeenCalled();
    expect(screen.getByText(/mínimo 3 caracteres/)).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Motivo de la anulación'), 'Monto mal escrito');
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar anulación' }));
    expect(anularPago).toHaveBeenCalledWith(1, 5, 'Monto mal escrito');
    expect(await screen.findByText('Motivo: Monto mal escrito (Enny)')).toBeTruthy();
    expect(screen.getByText('Anulado · Efectivo')).toBeTruthy();
  });

  test('un pedido entregado no ofrece pagos ni cambios', async () => {
    obtenerPedido.mockResolvedValue(pedido({ estado: 'entregado', saldoPendiente: 0, montoPagado: 35, estadoPago: 'pagado' }));
    await abrir();
    expect(await screen.findByText(/El pedido ya se entregó/)).toBeTruthy();
    expect(screen.queryByLabelText('Monto del abono')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Cancelar pedido' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Anular pago/ })).toBeNull();
  });

  test('descarga la foto con el token y la muestra desde el archivo local', async () => {
    obtenerPedido.mockResolvedValue(pedido({ imagenes: { referencia: '/pedidos/1/imagenes/referencia', comprobante: null } }));
    await abrir();
    const imagen = await screen.findByLabelText('Referencia del pastel');
    expect(obtenerFotoLocal).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }), 'referencia', 'token-prueba', 7);
    expect(imagen.props.source).toEqual({ uri: expect.stringMatching(/^file:\/\/\/cache\/fotos-pedidos\/pedido-1-referencia/) });
    expect(obtenerFotoLocal).not.toHaveBeenCalledWith(expect.anything(), 'comprobante', expect.anything(), 7);
    expect(screen.getByText('Comprobante de pago')).toBeTruthy();
    expect(screen.getByText('Sin foto.')).toBeTruthy();
  });

  test('un pedido sin fotos lo dice y permite agregarlas', async () => {
    const conFoto = pedido({
      imagenes: { referencia: '/pedidos/1/imagenes/referencia', comprobante: null }, actualizadoEn: '2026-12-08T04:00:00.000Z',
    });
    obtenerPedido.mockResolvedValueOnce(pedido()).mockResolvedValueOnce(conFoto);
    const imagen = { uri: 'file:///pastel.jpg', width: 4000, height: 3000 };
    elegirImagen.mockResolvedValueOnce(imagen);
    subirImagen.mockResolvedValueOnce(undefined);
    await abrir();
    expect(await screen.findAllByText('Sin foto.')).toHaveLength(2);

    await fireEvent.press(screen.getAllByRole('button', { name: 'Elegir de galería' })[0]);

    expect(elegirImagen).toHaveBeenCalledWith('galeria');
    expect(subirImagen).toHaveBeenCalledWith(1, 'referencia', imagen);
    const foto = await screen.findByLabelText('Referencia del pastel');
    expect(foto.props.source.uri).toContain('2026-12-08T04:00:00.000Z');
    expect(screen.getByRole('button', { name: 'Cambiar desde galería' })).toBeTruthy();
  });

  test('si se cancela el selector no sube nada', async () => {
    obtenerPedido.mockResolvedValue(pedido());
    elegirImagen.mockResolvedValueOnce(null);
    await abrir();
    await fireEvent.press((await screen.findAllByRole('button', { name: 'Tomar foto' }))[0]);
    expect(elegirImagen).toHaveBeenCalledWith('camara');
    expect(subirImagen).not.toHaveBeenCalled();
  });

  test('si la subida falla muestra el motivo', async () => {
    obtenerPedido.mockResolvedValue(pedido());
    elegirImagen.mockResolvedValueOnce({ uri: 'file:///pastel.jpg' });
    subirImagen.mockRejectedValueOnce(new ErrorApi('Formato de imagen no admitido. Usa JPG, PNG o WEBP.', 415));
    await abrir();
    await fireEvent.press((await screen.findAllByRole('button', { name: 'Elegir de galería' }))[1]);
    expect(Alert.alert).toHaveBeenLastCalledWith('No se pudo subir la foto', 'Formato de imagen no admitido. Usa JPG, PNG o WEBP.');
  });

  test('si la foto no se descarga lo dice y Reintentar la vuelve a pedir', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    obtenerPedido.mockResolvedValue(pedido({ imagenes: { referencia: '/pedidos/1/imagenes/referencia', comprobante: null } }));
    obtenerFotoLocal.mockRejectedValueOnce(new Error('HTTP 503'));
    await abrir();
    expect(await screen.findByText('No se pudo cargar la foto. Revisa la conexión.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByLabelText('Referencia del pastel')).toBeTruthy();
    expect(obtenerFotoLocal).toHaveBeenCalledTimes(2);
  });

  test('si el archivo descargado no se puede mostrar también lo dice', async () => {
    obtenerPedido.mockResolvedValue(pedido({ imagenes: { referencia: '/pedidos/1/imagenes/referencia', comprobante: null } }));
    await abrir();
    const foto = await screen.findByLabelText('Referencia del pastel');
    await act(async () => { foto.props.onError({ nativeEvent: { error: 'decode' } }); });
    expect(screen.getByText('No se pudo cargar la foto. Revisa la conexión.')).toBeTruthy();
  });
});
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@expo/ui/community/datetime-picker', () => ({ DateTimePicker: () => null }));
jest.mock('../src/components/AvisoFeriado', () => () => null);

test('la edición envía solo cambios y protege el importe cobrado', async () => {
  obtenerPedido.mockResolvedValue(pedido());
  await abrir();
  await fireEvent.press(await screen.findByText('Editar pedido'));
  expect(screen.getByLabelText('Sabor').props.value).toBe('Chocolate');
  await fireEvent.changeText(screen.getByLabelText('Costo total (USD)'), '5');
  await fireEvent.press(screen.getByText('Guardar cambios'));
  expect(actualizarPedido).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText('Costo total (USD)'), '35');
  await fireEvent.changeText(screen.getByLabelText('Relleno (opcional)'), '');
  await fireEvent.press(screen.getByText('Guardar cambios'));
  expect(actualizarPedido).toHaveBeenCalledWith(1, { relleno: null }, 3);
});
test('exige el código para borrar un pedido que ya está en elaboración', async () => {
  obtenerPedido.mockResolvedValue(pedido({ estado: 'en_proceso', pagos: [], montoPagado: 0 }));
  await abrir();
  await fireEvent.press(await screen.findByText('Eliminar pedido'));
  const aceptar = screen.getByRole('button', { name: 'Eliminar definitivamente' });
  expect(aceptar).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText(/Escribe el código/), 'DJ-1001');
  await fireEvent.press(aceptar);
  expect(eliminarPedido).toHaveBeenCalledWith(1, 3);
});

test('un anticipo anulado sigue bloqueando la eliminación', async () => {
  obtenerPedido.mockResolvedValue(pedido({ pagos: [{ ...anticipo, anulacion: { motivo: 'Error', anuladoPor: { nombre: 'Ana' } } }], montoPagado: 0 }));
  await abrir();
  await screen.findByText('Editar pedido');
  expect(screen.queryByText('Eliminar pedido')).toBeNull();
});
