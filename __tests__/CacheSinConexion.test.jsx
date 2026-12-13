import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { renderHook, screen, render, waitFor } from '@testing-library/react-native';
import { NegocioProvider } from '../src/contexto/NegocioContext';
import { usePedidos, useResumenFinanzas } from '../src/hooks/useDatosNegocio';
import PedidosScreens from '../src/screens/admin/PedidosScreens';
import {
  guardarEnCache, leerDeCache, limpiarCache, MAXIMO_CONSULTAS_EN_CACHE,
} from '../src/servicios/almacenamientoLocal';
import { ErrorApi } from '../src/servicios/api';
import { obtenerResumenFinanzas } from '../src/servicios/finanzas';
import { listarPedidos } from '../src/servicios/pedidos';

jest.mock('../src/contexto/AccesoLocal', () => ({ useSesion: () => ({ validarSesion: jest.fn() }) }));
jest.mock('../src/servicios/finanzas', () => ({ obtenerResumenFinanzas: jest.fn() }));
jest.mock('../src/servicios/pedidos', () => ({
  ...jest.requireActual('../src/servicios/pedidos'),
  listarPedidos: jest.fn(),
}));

const sinRed = () => new ErrorApi('No pudimos conectar con el servidor. Revisa tu conexión y reintenta.');
const lista = (datos) => ({ datos, paginacion: { pagina: 1, limite: 100, total: datos.length } });
const pedido = {
  id: 1, codigo: 'DJ-1001',
  cliente: { id: 1, nombreCompleto: 'María Zambrano', telefono: '0991234567' },
  especificaciones: { tipoProducto: 'Pastel', sabor: 'Chocolate', relleno: null, porciones: 20, diseno: 'Crema rosa' },
  fechaEntrega: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
  estado: 'pendiente', costoTotal: 35, montoPagado: 20, saldoPendiente: 15, estadoPago: 'parcial', notas: null,
  imagenes: { referencia: null, comprobante: null }, registradoPor: { id: 1, nombre: 'Enny' },
  creadoEn: '2026-12-01T15:00:00.000Z', actualizadoEn: '2026-12-01T15:00:00.000Z',
};

const envoltorio = ({ children }) => <NegocioProvider alSesionVencida={jest.fn()}>{children}</NegocioProvider>;

beforeEach(() => jest.clearAllMocks());

describe('almacenamiento de la caché', () => {
  test('guarda y lee una consulta con la fecha en que se guardó', async () => {
    await guardarEnCache('pedidos:{}', { datos: [1] }, new Date('2026-12-07T19:05:00.000Z'));
    expect(await leerDeCache('pedidos:{}')).toEqual({ datos: { datos: [1] }, guardadoEn: '2026-12-07T19:05:00.000Z' });
    expect(await leerDeCache('otra')).toBeNull();
  });

  test(`conserva solo las ${MAXIMO_CONSULTAS_EN_CACHE} consultas más recientes`, async () => {
    for (let n = 0; n < MAXIMO_CONSULTAS_EN_CACHE + 3; n++) {
      await guardarEnCache(`consulta-${n}`, n, new Date(2026, 11, 7, 10, n));
    }
    expect(await leerDeCache('consulta-0')).toBeNull();
    expect(await leerDeCache('consulta-2')).toBeNull();
    expect(await leerDeCache('consulta-3')).toEqual(expect.objectContaining({ datos: 3 }));
    const guardadas = (await AsyncStorage.getAllKeys()).filter((clave) => clave.startsWith('@dulce_juliano/cache/'));
    expect(guardadas).toHaveLength(MAXIMO_CONSULTAS_EN_CACHE);
  });

  test('guardados simultáneos no se pierden en el índice', async () => {
    await Promise.all([guardarEnCache('a', 1), guardarEnCache('b', 2), guardarEnCache('c', 3)]);
    expect(JSON.parse(await AsyncStorage.getItem('@dulce_juliano/cache-indice'))).toEqual({
      a: expect.any(String), b: expect.any(String), c: expect.any(String),
    });
  });

  test('limpiar borra la caché y conserva las solicitudes', async () => {
    await AsyncStorage.setItem('@dulce_juliano/solicitudes', '[{"id":"SOL-1"}]');
    await guardarEnCache('clientes:{}', { datos: [] });
    await limpiarCache();
    expect(await leerDeCache('clientes:{}')).toBeNull();
    expect(await AsyncStorage.getItem('@dulce_juliano/cache-indice')).toBeNull();
    expect(await AsyncStorage.getItem('@dulce_juliano/solicitudes')).toBe('[{"id":"SOL-1"}]');
  });

  test('un fallo del almacenamiento no rompe la app', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disco lleno'));
    await expect(guardarEnCache('x', 1)).resolves.toBeUndefined();
    await AsyncStorage.setItem('@dulce_juliano/cache/roto', '{no es json');
    expect(await leerDeCache('roto')).toBeNull();
  });
});

describe('consultas sin conexión', () => {
  test('si la API no responde muestra lo último guardado y de cuándo es', async () => {
    listarPedidos.mockResolvedValueOnce(lista([pedido]));
    const primera = await renderHook(() => usePedidos({ estado: ['pendiente'] }), { wrapper: envoltorio });
    await waitFor(() => expect(primera.result.current.estado).toBe('listo'));
    await waitFor(async () => expect(await leerDeCache('pedidos:{"estado":["pendiente"]}')).not.toBeNull());
    await primera.unmount();

    listarPedidos.mockRejectedValueOnce(sinRed());
    const { result } = await renderHook(() => usePedidos({ estado: ['pendiente'] }), { wrapper: envoltorio });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    expect(result.current.datos.datos).toEqual([pedido]);
    expect(result.current.error).toMatch(/conectar/);
    expect(result.current.guardadoEn).toEqual(expect.any(String));
  });

  test('sin nada guardado sigue mostrando el error', async () => {
    listarPedidos.mockRejectedValueOnce(sinRed());
    const { result } = await renderHook(() => usePedidos({ estado: ['listo'] }), { wrapper: envoltorio });
    await waitFor(() => expect(result.current.estado).toBe('error'));
    expect(result.current.guardadoEn).toBeNull();
  });

  test('un 401 no muestra lo guardado', async () => {
    await guardarEnCache('pedidos:{}', lista([pedido]));
    listarPedidos.mockRejectedValueOnce(new ErrorApi('Tu sesión terminó. Inicia sesión nuevamente.', 401));
    const { result } = await renderHook(() => usePedidos(), { wrapper: envoltorio });
    await waitFor(() => expect(result.current.estado).toBe('error'));
    expect(result.current.datos).toBeNull();
  });

  test('las búsquedas no se guardan', async () => {
    listarPedidos.mockResolvedValueOnce(lista([pedido]));
    const { result } = await renderHook(() => usePedidos({ busqueda: 'maría' }), { wrapper: envoltorio });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    expect(await leerDeCache('pedidos:{"busqueda":"maría"}')).toBeNull();
  });

  test('el resumen de finanzas también se guarda', async () => {
    const resumen = { mesActual: '2026-12', cobradoMesActual: 10, ingresosMensuales: [] };
    obtenerResumenFinanzas.mockResolvedValueOnce(resumen);
    const { result } = await renderHook(() => useResumenFinanzas({ meses: 6 }), { wrapper: envoltorio });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    await waitFor(async () => expect((await leerDeCache('finanzas:{"meses":6}'))?.datos).toEqual(resumen));
  });

  test('la pantalla de Pedidos avisa que muestra lo guardado y permite reintentar', async () => {
    const dia = new Date(2026, 11, 7, 14, 5);
    const { filtrosDePestana } = jest.requireActual('../src/utils/filtrosPedidos');
    await guardarEnCache(`pedidos:${JSON.stringify(filtrosDePestana('Activos', '2026-12-07', ''))}`, lista([pedido]), dia);
    listarPedidos.mockRejectedValueOnce(sinRed()).mockResolvedValueOnce(lista([pedido]));
    await render(
      <NegocioProvider alSesionVencida={jest.fn()}>
        <PedidosScreens alRegistrarPedido={jest.fn()} alCerrarSesion={jest.fn()} />
      </NegocioProvider>
    );
    expect(await screen.findByText(/No pudimos conectar.*Se muestra lo guardado el 7 dic a las 14:05\./)).toBeTruthy();
    expect(screen.getByText('María Zambrano')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeTruthy();
  });
});
