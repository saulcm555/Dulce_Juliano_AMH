import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { NegocioProvider } from '../src/contexto/NegocioContext';
import ClientesScreen from '../src/screens/admin/ClientesScreen';
import FinanzasScreen from '../src/screens/admin/FinanzasScreen';
import { ErrorApi } from '../src/servicios/api';
import { crearCliente, actualizarCliente, eliminarCliente, listarClientes } from '../src/servicios/clientes';
import { obtenerResumenFinanzas } from '../src/servicios/finanzas';
import { enmascararTelefono, mesCorto, nombreMes, textoActividadCliente } from '../src/utils/formato';

jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('../src/contexto/AccesoLocal', () => ({ useSesion: () => ({ usuario: { rol: 'admin', id: 4 }, validarSesion: jest.fn() }) }));
jest.mock('../src/servicios/clientes', () => ({ listarClientes: jest.fn(), crearCliente: jest.fn(), actualizarCliente: jest.fn(), eliminarCliente: jest.fn() }));
jest.mock('../src/servicios/finanzas', () => ({ obtenerResumenFinanzas: jest.fn() }));

const conProveedor = (ui) => render(<NegocioProvider alSesionVencida={jest.fn()}>{ui}</NegocioProvider>);
const lista = (datos, total = datos.length) => ({ datos, paginacion: { pagina: 1, limite: 100, total } });

function cliente(cambios = {}) {
  return {
    id: 1, nombreCompleto: 'María Zambrano', telefono: '0991234214', notas: null, pedidosActivos: 0, ultimaEntrega: null,
    creadoEn: '2026-10-01T15:00:00.000Z', actualizadoEn: '2026-10-01T15:00:00.000Z', ...cambios,
  };
}

beforeEach(() => jest.clearAllMocks());

describe('formatos de clientes y meses', () => {
  test('enmascara el teléfono y deja los cortos tal cual', () => {
    expect(enmascararTelefono('0991234214')).toBe('09 · · · · 214');
    expect(enmascararTelefono('123')).toBe('123');
  });

  test('describe la actividad del cliente', () => {
    const ahora = new Date(2026, 11, 7);
    expect(textoActividadCliente(/** @type {any} */ (cliente({ pedidosActivos: 2 })), ahora)).toBe('2 pedidos activos');
    expect(textoActividadCliente(/** @type {any} */ (cliente({ ultimaEntrega: new Date(2026, 9, 10, 12).toISOString() })), ahora))
      .toBe('último pedido: 10 oct');
    expect(textoActividadCliente(/** @type {any} */ (cliente()), ahora)).toBe('Sin pedidos todavía');
  });

  test('nombra los meses de la API', () => {
    expect(nombreMes('2026-12')).toBe('Diciembre 2026');
    expect(mesCorto('2027-01')).toBe('Ene');
  });
});

describe('Clientes', () => {
  const pantalla = (props = {}) => conProveedor(<ClientesScreen alCerrarSesion={jest.fn()} {...props} />);

  test('muestra los clientes de la API con el teléfono enmascarado', async () => {
    listarClientes.mockResolvedValue(lista([
      cliente({ pedidosActivos: 1 }),
      cliente({ id: 2, nombreCompleto: 'José Cedeño', telefono: '0987654845' }),
    ]));
    await pantalla();
    expect(await screen.findByText('María Zambrano')).toBeTruthy();
    expect(screen.getByText('José Cedeño')).toBeTruthy();
    expect(screen.getByLabelText(/María Zambrano\. Teléfono: 09 · · · · 214\. 1 pedido activo/)).toBeTruthy();
    expect(screen.queryByText(/0991234214/)).toBeNull();
    expect(screen.getByText('2 clientes')).toBeTruthy();
    expect(screen.queryByText('Diana Vera')).toBeNull();
  });

  test('busca en la API por nombre o teléfono', async () => {
    listarClientes.mockResolvedValue(lista([]));
    await pantalla();
    await screen.findByText(/Todavía no hay clientes/);
    await fireEvent.changeText(screen.getByLabelText('Buscar clientes por nombre o teléfono'), ' 0991 ');
    await waitFor(() => expect(listarClientes).toHaveBeenLastCalledWith({ busqueda: '0991', limite: 100 }));
    expect(await screen.findByText(/No se encontraron clientes/)).toBeTruthy();
    expect(screen.getByText('Resultados · 0 clientes')).toBeTruthy();
  });

  test('si falla permite reintentar', async () => {
    listarClientes
      .mockRejectedValueOnce(new ErrorApi('No pudimos conectar con el servidor. Revisa tu conexión y reintenta.'))
      .mockResolvedValueOnce(lista([cliente()]));
    await pantalla();
    expect(await screen.findByText(/No pudimos conectar/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('María Zambrano')).toBeTruthy();
  });

  test('muestra la ubicación y la descripción solo si el cliente las tiene', async () => {
    const sinUbicacion = cliente({ id: 2, nombreCompleto: 'José Cedeño' }); // como una lista guardada antes de que existiera
    listarClientes.mockResolvedValue(lista([cliente({ ubicacion: 'Av. Manabí', notas: 'Prefiere WhatsApp' }), sinUbicacion]));
    await pantalla();
    expect(await screen.findByText('Ubicación: Av. Manabí')).toBeTruthy();
    expect(screen.getByText('Prefiere WhatsApp')).toBeTruthy();
    expect(screen.getAllByText(/^Ubicación:/)).toHaveLength(1);
  });

  test('gestiona contactos sin registrar encargos', async () => {
    listarClientes.mockResolvedValue(lista([cliente()]));
    await pantalla();
    await screen.findByText('María Zambrano');
    expect(screen.queryByText(/Registrar/)).toBeNull();
  });
});

describe('Finanzas', () => {
  const resumen = {
    mesActual: '2026-12',
    cobradoMesActual: 640.5,
    saldoPendiente: 185,
    pedidosActivos: 7,
    pedidosConSaldo: 5,
    ingresosMensuales: [
      { mes: '2026-07', ingresoTotal: 540, cantidadPagos: 12 },
      { mes: '2026-08', ingresoTotal: 710, cantidadPagos: 15 },
      { mes: '2026-09', ingresoTotal: 860, cantidadPagos: 18 },
      { mes: '2026-10', ingresoTotal: 0, cantidadPagos: 0 },
      { mes: '2026-11', ingresoTotal: 300.25, cantidadPagos: 6 },
      { mes: '2026-12', ingresoTotal: 640.5, cantidadPagos: 15 },
    ],
  };

  test('muestra el resumen real del mes, el gráfico y lo pendiente', async () => {
    obtenerResumenFinanzas.mockResolvedValue(resumen);
    const irAPedidos = jest.fn();
    await conProveedor(<FinanzasScreen alCerrarSesion={jest.fn()} irAPedidos={irAPedidos} />);

    expect(await screen.findByText('Diciembre 2026')).toBeTruthy();
    expect(screen.getByLabelText(/Cobrado en Diciembre: \$640,50\. .*15 pagos/)).toBeTruthy();
    expect(screen.getByLabelText(/Nov: 300\.25 dólares\. Dic: 640\.50 dólares, mes seleccionado/)).toBeTruthy();
    expect(obtenerResumenFinanzas).toHaveBeenCalledWith({ meses: 6 });

    const pendiente = screen.getByRole('button', { name: /Por cobrar: \$185,00\. Saldo de 5 pedidos · 7 activos en total/ });
    await fireEvent.press(pendiente);
    expect(irAPedidos).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Octubre 2026/)).toBeNull();
  });

  test('sin saldos lo dice', async () => {
    obtenerResumenFinanzas.mockResolvedValue({ ...resumen, saldoPendiente: 0, pedidosConSaldo: 0, pedidosActivos: 1 });
    await conProveedor(<FinanzasScreen alCerrarSesion={jest.fn()} />);
    expect(await screen.findByLabelText(/Sin saldos pendientes · 1 pedido activo/)).toBeTruthy();
  });

  test('si falla permite reintentar', async () => {
    obtenerResumenFinanzas
      .mockRejectedValueOnce(new ErrorApi('El servidor no pudo completar la solicitud. Reintenta en un momento.', 503))
      .mockResolvedValueOnce(resumen);
    await conProveedor(<FinanzasScreen alCerrarSesion={jest.fn()} />);
    expect(await screen.findByText(/El servidor no pudo completar/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Diciembre 2026')).toBeTruthy();
  });
});
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

test('crea, edita y confirma el borrado de un cliente sin pedidos', async () => {
  listarClientes.mockResolvedValue(lista([cliente()]));
  await conProveedor(<ClientesScreen alCerrarSesion={jest.fn()} />);
  await fireEvent.press(await screen.findByText('Nuevo cliente'));
  await fireEvent.changeText(screen.getByLabelText('Nombre del cliente nuevo'), 'Ana Ruiz');
  await fireEvent.changeText(screen.getByLabelText('Teléfono del cliente nuevo'), '0991234567');
  await fireEvent.press(screen.getByText('Guardar cliente'));
  expect(crearCliente).toHaveBeenCalledWith({ nombreCompleto: 'Ana Ruiz', telefono: '0991234567' }, 4);
  await fireEvent.press(await screen.findByLabelText('Editar a María Zambrano'));
  await fireEvent.changeText(screen.getByLabelText('Nombre del cliente nuevo'), 'María Pérez');
  await fireEvent.press(screen.getByText('Guardar cliente'));
  expect(actualizarCliente).toHaveBeenCalledWith(1, expect.objectContaining({ nombreCompleto: 'María Pérez' }));
  await fireEvent.press(await screen.findByLabelText('Editar a María Zambrano'));
  await fireEvent.press(screen.getByText('Eliminar cliente'));
  expect(eliminarCliente).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('Eliminar definitivamente'));
  expect(eliminarCliente).toHaveBeenCalledWith(1);
});

test('mantiene la primera página al fallar la segunda y permite reintentar', async () => {
  listarClientes.mockResolvedValueOnce(lista([cliente()], 101))
    .mockRejectedValueOnce(new Error('Sin conexión'))
    .mockResolvedValueOnce(lista([cliente(), cliente({ id: 101, nombreCompleto: 'Ana Ruiz' })], 101));
  await conProveedor(<ClientesScreen alCerrarSesion={jest.fn()} />);
  await fireEvent.press(await screen.findByText('Cargar más'));
  expect(screen.getByText('María Zambrano')).toBeTruthy();
  await fireEvent.press(await screen.findByText('Reintentar página'));
  expect(await screen.findByText('Ana Ruiz')).toBeTruthy();
  expect(listarClientes).toHaveBeenLastCalledWith(expect.objectContaining({ pagina: 2 }));
  expect(screen.getAllByText('María Zambrano')).toHaveLength(1);
});
