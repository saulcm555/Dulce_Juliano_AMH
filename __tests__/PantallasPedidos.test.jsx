import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { NegocioProvider } from '../src/contexto/NegocioContext';
import InicioScreens from '../src/screens/admin/InicioScreens';
import PedidosScreens from '../src/screens/admin/PedidosScreens';
import { ErrorApi } from '../src/servicios/api';
import { listarPedidos } from '../src/servicios/pedidos';

jest.mock('expo-router', () => ({ Link: ({ children }) => children }));
jest.mock('../src/contexto/AccesoLocal', () => ({ useSesion: () => ({ validarSesion: jest.fn() }) }));
jest.mock('../src/servicios/pedidos', () => ({
  ...jest.requireActual('../src/servicios/pedidos'),
  listarPedidos: jest.fn(),
}));

const HORA = 60 * 60 * 1000;
let siguienteId = 1;

/** Pedido de la API con valores por defecto razonables. */
function pedido(cambios = {}) {
  const id = siguienteId++;
  return {
    id,
    codigo: `DJ-${1000 + id}`,
    cliente: { id: 1, nombreCompleto: 'María Zambrano', telefono: '0991234567' },
    especificaciones: { tipoProducto: 'Pastel', sabor: 'Chocolate', relleno: null, porciones: 20, diseno: 'Crema rosa' },
    fechaEntrega: new Date(Date.now() + 2 * HORA).toISOString(),
    estado: 'pendiente',
    costoTotal: 35,
    montoPagado: 20,
    saldoPendiente: 15,
    estadoPago: 'parcial',
    notas: null,
    imagenes: { referencia: null, comprobante: null },
    registradoPor: { id: 1, nombre: 'Enny' },
    creadoEn: new Date().toISOString(),
    actualizadoEn: new Date().toISOString(),
    ...cambios,
  };
}
const lista = (datos, total = datos.length) => ({ datos, paginacion: { pagina: 1, limite: 100, total } });

const conProveedor = (ui) => render(<NegocioProvider alSesionVencida={jest.fn()}>{ui}</NegocioProvider>);
const pantallaPedidos = () => conProveedor(<PedidosScreens alRegistrarPedido={jest.fn()} alCerrarSesion={jest.fn()} />);

beforeEach(() => {
  jest.clearAllMocks();
  siguienteId = 1;
});

describe('Pedidos', () => {
  test('muestra los pedidos activos que llegan de la API', async () => {
    listarPedidos.mockResolvedValue(lista([
      pedido(),
      pedido({ cliente: { id: 2, nombreCompleto: 'Diana Vera', telefono: '0987654321' }, estado: 'listo', estadoPago: 'pagado', saldoPendiente: 0 }),
    ]));
    await pantallaPedidos();
    expect(await screen.findByText('María Zambrano')).toBeTruthy();
    expect(screen.getByText('Diana Vera')).toBeTruthy();
    expect(screen.getByText('Saldo $15,00')).toBeTruthy();
    expect(screen.getByText('Pagado')).toBeTruthy();
    expect(screen.getByText(/DJ-1001/)).toBeTruthy();
    expect(screen.getAllByText(/Registró Enny/)).toHaveLength(2);
    expect(screen.getByText(/2 pedidos activos/)).toBeTruthy();
    // La API de pedidos no busca por teléfono; el buscador no debe prometerlo.
    expect(screen.getByText('Buscar por cliente, producto, sabor o código')).toBeTruthy();
    expect(screen.queryByText(/teléfono/)).toBeNull();
    expect(listarPedidos).toHaveBeenCalledWith(expect.objectContaining({ estado: ['pendiente', 'en_proceso', 'listo'] }));
  });

  test('tocar un pedido abre su detalle', async () => {
    const elegido = pedido();
    listarPedidos.mockResolvedValue(lista([elegido]));
    const alAbrirPedido = jest.fn();
    await conProveedor(<PedidosScreens alRegistrarPedido={jest.fn()} alCerrarSesion={jest.fn()} alAbrirPedido={alAbrirPedido} />);
    await fireEvent.press(await screen.findByRole('button', { name: /Pedido DJ-1001 de María Zambrano/ }));
    expect(alAbrirPedido).toHaveBeenCalledWith(elegido);
  });

  test('ya no muestra los datos de muestra', async () => {
    listarPedidos.mockResolvedValue(lista([]));
    await pantallaPedidos();
    expect(await screen.findByText(/No hay pedidos por entregar/)).toBeTruthy();
    expect(screen.queryByText('DJ-1048', { exact: false })).toBeNull();
    expect(screen.queryByText('Diana Vera')).toBeNull();
  });

  test('la pestaña Historial consulta entregados y cancelados', async () => {
    listarPedidos.mockResolvedValue(lista([]));
    await pantallaPedidos();
    await screen.findByText(/No hay pedidos por entregar/);
    await fireEvent.press(screen.getByRole('tab', { name: 'Historial' }));
    expect(await screen.findByText(/Todavía no hay pedidos entregados/)).toBeTruthy();
    expect(listarPedidos).toHaveBeenLastCalledWith(expect.objectContaining({ estado: ['entregado', 'cancelado'], orden: 'desc' }));
  });

  test('la búsqueda se envía a la API después de dejar de escribir', async () => {
    listarPedidos.mockResolvedValue(lista([]));
    await pantallaPedidos();
    await screen.findByText(/No hay pedidos por entregar/);
    await fireEvent.changeText(screen.getByLabelText(/Buscar pedidos/), 'DJ-1001');
    await waitFor(() => expect(listarPedidos).toHaveBeenLastCalledWith(expect.objectContaining({ busqueda: 'DJ-1001' })));
    expect(await screen.findByText('Ningún pedido coincide con la búsqueda.')).toBeTruthy();
  });

  test('si falla muestra el error y Reintentar vuelve a cargar', async () => {
    listarPedidos
      .mockRejectedValueOnce(new ErrorApi('No pudimos conectar con el servidor. Revisa tu conexión y reintenta.'))
      .mockResolvedValueOnce(lista([pedido()]));
    await pantallaPedidos();
    expect(await screen.findByText(/No pudimos conectar/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('María Zambrano')).toBeTruthy();
  });

  test('avisa cuando hay más pedidos de los que se muestran', async () => {
    listarPedidos.mockResolvedValue(lista([pedido()], 140));
    await pantallaPedidos();
    expect(await screen.findByText(/140 pedidos activos.*Se muestran 1; usa el buscador/)).toBeTruthy();
  });

  test('separa los pedidos por día de entrega', async () => {
    const enDias = (dias) => {
      const fecha = new Date();
      return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias, 12).toISOString();
    };
    listarPedidos.mockResolvedValue(lista([
      pedido({ fechaEntrega: enDias(1) }), pedido({ fechaEntrega: enDias(1) }), pedido({ fechaEntrega: enDias(3) }),
    ]));
    await pantallaPedidos();
    await screen.findAllByText('María Zambrano');
    expect(screen.getAllByText('Mañana')).toHaveLength(1);
    expect(screen.getAllByText('12:00')).toHaveLength(3);
  });

  test('marca como atrasado un pedido activo cuya hora ya pasó', async () => {
    listarPedidos.mockResolvedValue(lista([pedido({ fechaEntrega: new Date(Date.now() - 3 * HORA).toISOString() })]));
    await pantallaPedidos();
    expect(await screen.findByText(/^Atrasado ·/)).toBeTruthy();
  });
});

describe('Inicio', () => {
  const pantallaInicio = () => conProveedor(
    <InicioScreens nombre="Enny" irAPedidos={jest.fn()} alCerrarSesion={jest.fn()} />
  );

  test('cuenta las entregas de hoy y muestra la próxima y la siguiente', async () => {
    const hoy = [pedido(), pedido({ estado: 'en_proceso' }), pedido({ estado: 'listo' }), pedido({ estado: 'entregado' })];
    const proximo = pedido({ cliente: { id: 3, nombreCompleto: 'Rosa Mera', telefono: '0990000000' } });
    const despues = pedido({
      cliente: { id: 4, nombreCompleto: 'Luis Andrade', telefono: '0991111111' },
      especificaciones: { tipoProducto: 'Bocaditos', sabor: 'Salados', relleno: null, porciones: 60, diseno: 'Surtidos' },
    });
    listarPedidos.mockImplementation(async (filtros) => (filtros.desde ? lista(hoy) : lista([proximo, despues])));
    await pantallaInicio();

    expect(await screen.findByLabelText('Entregas hoy: 4')).toBeTruthy();
    expect(screen.getByLabelText('Aún por elaborar hoy: 2')).toBeTruthy();
    expect(await screen.findByText('Rosa Mera')).toBeTruthy();
    expect(screen.getByText('Luis Andrade')).toBeTruthy();
    expect(screen.getByText(/Bocaditos · Salados · 60 porciones/)).toBeTruthy();
    expect(listarPedidos).toHaveBeenCalledWith({ estado: ['pendiente', 'en_proceso', 'listo'], limite: 2 });
  });

  test('sin pedidos por entregar lo dice en lugar de mostrar un ejemplo', async () => {
    listarPedidos.mockResolvedValue(lista([]));
    await pantallaInicio();
    expect(await screen.findByText('No hay pedidos por entregar.')).toBeTruthy();
    expect(screen.getByLabelText('Entregas hoy: 0')).toBeTruthy();
    expect(screen.queryByText('María Zambrano')).toBeNull();
  });

  test('no registra pedidos: eso se hace en Pedidos', async () => {
    listarPedidos.mockResolvedValue(lista([]));
    await pantallaInicio();
    await screen.findByText('No hay pedidos por entregar.');
    expect(screen.queryByText(/Registrar pedido/)).toBeNull();
  });
});
