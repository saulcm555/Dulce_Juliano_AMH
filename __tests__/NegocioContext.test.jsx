import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useState } from 'react';
import { useSesion } from '../src/contexto/AccesoLocal';
import { NegocioProvider, useNegocio } from '../src/contexto/NegocioContext';
import { useClientes, usePedido, usePedidos, useResumenFinanzas } from '../src/hooks/useDatosNegocio';
import { ErrorApi } from '../src/servicios/api';
import { listarClientes } from '../src/servicios/clientes';
import { obtenerResumenFinanzas } from '../src/servicios/finanzas';
import { crearPedido, listarPedidos, obtenerPedido, registrarPago } from '../src/servicios/pedidos';
import { registrarPedido } from '../src/servicios/registroPedido';

jest.mock('../src/contexto/AccesoLocal', () => ({ useSesion: jest.fn() }));
jest.mock('../src/servicios/registroPedido', () => ({ registrarPedido: jest.fn() }));
jest.mock('../src/servicios/clientes', () => ({ listarClientes: jest.fn(), crearCliente: jest.fn() }));
jest.mock('../src/servicios/finanzas', () => ({ obtenerResumenFinanzas: jest.fn() }));
jest.mock('../src/servicios/pedidos', () => ({
  listarPedidos: jest.fn(), obtenerPedido: jest.fn(), crearPedido: jest.fn(), cambiarEstadoPedido: jest.fn(),
  registrarPago: jest.fn(), anularPago: jest.fn(),
}));

const lista = (datos) => ({ datos, paginacion: { pagina: 1, limite: 20, total: datos.length } });
const pedido = { id: 1, codigo: 'DJ-1001' };
const sinRed = () => new ErrorApi('No pudimos conectar con el servidor. Revisa tu conexión y reintenta.');
const vencida = () => new ErrorApi('Tu sesión terminó. Inicia sesión nuevamente.', 401);
let alSesionVencida;
let validarSesion;

function envoltorio({ children }) {
  return <NegocioProvider alSesionVencida={alSesionVencida}>{children}</NegocioProvider>;
}

/** Una promesa que la prueba resuelve cuando quiere, para simular respuestas lentas. */
function diferida() {
  let resolver;
  const promesa = new Promise((r) => { resolver = r; });
  return { promesa, resolver };
}

beforeEach(() => {
  jest.clearAllMocks();
  alSesionVencida = jest.fn();
  validarSesion = jest.fn();
  useSesion.mockReturnValue({ validarSesion });
});

describe('consultas', () => {
  test('pasa de cargando a listo con los filtros pedidos', async () => {
    const respuesta = diferida();
    listarPedidos.mockReturnValueOnce(respuesta.promesa);
    const { result } = await renderHook(() => usePedidos({ estado: ['pendiente', 'listo'] }), { wrapper: envoltorio });
    expect(result.current.estado).toBe('cargando');
    expect(result.current.datos).toBeNull();
    await act(async () => respuesta.resolver(lista([pedido])));
    expect(result.current.estado).toBe('listo');
    expect(result.current.datos.datos).toEqual([pedido]);
    expect(listarPedidos).toHaveBeenCalledWith({ estado: ['pendiente', 'listo'] });
  });

  test('una lista sin resultados queda como vacía', async () => {
    listarClientes.mockResolvedValueOnce(lista([]));
    const { result } = await renderHook(() => useClientes({ busqueda: 'nadie' }), { wrapper: envoltorio });
    await waitFor(() => expect(result.current.estado).toBe('vacio'));
    expect(result.current.error).toBeNull();
  });

  test('sin datos, un fallo muestra el error y Reintentar vuelve a consultar', async () => {
    listarPedidos.mockRejectedValueOnce(sinRed()).mockResolvedValueOnce(lista([pedido]));
    const { result } = await renderHook(() => usePedidos(), { wrapper: envoltorio });
    await waitFor(() => expect(result.current.estado).toBe('error'));
    expect(result.current.error).toMatch(/conectar/);
    await act(async () => result.current.reintentar());
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    expect(result.current.error).toBeNull();
    expect(listarPedidos).toHaveBeenCalledTimes(2);
  });

  test('si falla una recarga conserva los datos anteriores y avisa el error', async () => {
    listarPedidos.mockResolvedValueOnce(lista([pedido])).mockRejectedValueOnce(sinRed());
    const { result } = await renderHook(() => usePedidos(), { wrapper: envoltorio });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    await act(async () => result.current.reintentar());
    await waitFor(() => expect(result.current.error).toMatch(/conectar/));
    expect(result.current.estado).toBe('listo');
    expect(result.current.datos.datos).toEqual([pedido]);
  });

  test('mientras recarga marca actualizando sin quitar los datos', async () => {
    const segunda = diferida();
    listarPedidos.mockResolvedValueOnce(lista([pedido])).mockReturnValueOnce(segunda.promesa);
    const { result } = await renderHook(() => usePedidos(), { wrapper: envoltorio });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    await act(async () => result.current.reintentar());
    expect(result.current.actualizando).toBe(true);
    expect(result.current.datos.datos).toEqual([pedido]);
    await act(async () => segunda.resolver(lista([])));
    expect(result.current.actualizando).toBe(false);
    expect(result.current.estado).toBe('vacio');
  });

  test('descarta la respuesta tardía de un filtro anterior', async () => {
    const lenta = diferida();
    const historial = { id: 2, codigo: 'DJ-1002' };
    listarPedidos.mockReturnValueOnce(lenta.promesa).mockResolvedValueOnce(lista([historial]));
    const { result } = await renderHook(() => {
      const [estado, setEstado] = useState('pendiente');
      return { consulta: usePedidos({ estado }), setEstado };
    }, { wrapper: envoltorio });
    await act(async () => result.current.setEstado('entregado'));
    await waitFor(() => expect(result.current.consulta.estado).toBe('listo'));
    await act(async () => lenta.resolver(lista([pedido])));
    expect(result.current.consulta.datos.datos).toEqual([historial]);
  });

  test('al cambiar de filtro no muestra los datos del filtro anterior mientras carga', async () => {
    const lenta = diferida();
    listarPedidos.mockResolvedValueOnce(lista([pedido])).mockReturnValueOnce(lenta.promesa);
    const { result } = await renderHook(() => {
      const [estado, setEstado] = useState('pendiente');
      return { consulta: usePedidos({ estado }), setEstado };
    }, { wrapper: envoltorio });
    await waitFor(() => expect(result.current.consulta.estado).toBe('listo'));
    await act(async () => result.current.setEstado('entregado'));
    expect(result.current.consulta.estado).toBe('cargando');
    expect(result.current.consulta.datos).toBeNull();
    await act(async () => lenta.resolver(lista([])));
    expect(result.current.consulta.estado).toBe('vacio');
  });

  test('un 401 al consultar avisa que la sesión venció', async () => {
    listarPedidos.mockRejectedValueOnce(vencida());
    const { result } = await renderHook(() => usePedidos(), { wrapper: envoltorio });
    await waitFor(() => expect(result.current.estado).toBe('error'));
    expect(alSesionVencida).toHaveBeenCalledTimes(1);
  });

  test('un error que no es 401 no toca la sesión', async () => {
    listarPedidos.mockRejectedValueOnce(new ErrorApi('El servidor no pudo completar la solicitud.', 500));
    const { result } = await renderHook(() => usePedidos(), { wrapper: envoltorio });
    await waitFor(() => expect(result.current.estado).toBe('error'));
    expect(alSesionVencida).not.toHaveBeenCalled();
  });

  test('sin alSesionVencida, un 401 vuelve a validar la sesión en silencio', async () => {
    listarPedidos.mockRejectedValueOnce(vencida());
    const { result } = await renderHook(() => usePedidos(), {
      wrapper: ({ children }) => <NegocioProvider>{children}</NegocioProvider>,
    });
    await waitFor(() => expect(result.current.estado).toBe('error'));
    expect(validarSesion).toHaveBeenCalledWith(true);
  });

  test('el detalle y el resumen de finanzas nunca se consideran vacíos', async () => {
    obtenerPedido.mockResolvedValueOnce({ ...pedido, pagos: [] });
    obtenerResumenFinanzas.mockResolvedValueOnce({ cobradoMesActual: 0, ingresosMensuales: [] });
    const { result } = await renderHook(() => ({ detalle: usePedido(1), resumen: useResumenFinanzas({ meses: 6 }) }), {
      wrapper: envoltorio,
    });
    await waitFor(() => expect(result.current.resumen.estado).toBe('listo'));
    expect(result.current.detalle.estado).toBe('listo');
    expect(obtenerPedido).toHaveBeenCalledWith(1);
    expect(obtenerResumenFinanzas).toHaveBeenCalledWith({ meses: 6 });
  });
});

describe('cambios', () => {
  const montar = () => renderHook(() => ({ negocio: useNegocio(), pedidos: usePedidos() }), { wrapper: envoltorio });

  test('al guardar un pedido recarga las listas abiertas', async () => {
    listarPedidos.mockResolvedValueOnce(lista([])).mockResolvedValueOnce(lista([pedido]));
    crearPedido.mockResolvedValueOnce({ ...pedido, pagos: [] });
    const { result } = await montar();
    await waitFor(() => expect(result.current.pedidos.estado).toBe('vacio'));
    let creado;
    await act(async () => { creado = await result.current.negocio.crearPedido(/** @type {any} */ ({ clienteId: 1 })); });
    expect(creado.codigo).toBe('DJ-1001');
    await waitFor(() => expect(result.current.pedidos.estado).toBe('listo'));
    expect(listarPedidos).toHaveBeenCalledTimes(2);
  });

  test('un cambio rechazado no recarga y devuelve el error con sus campos', async () => {
    listarPedidos.mockResolvedValue(lista([pedido]));
    registrarPago.mockRejectedValueOnce(new ErrorApi('El pago supera el saldo pendiente.', 409));
    const { result } = await montar();
    await waitFor(() => expect(result.current.pedidos.estado).toBe('listo'));
    let error;
    await act(async () => {
      error = await result.current.negocio.registrarPago(1, { monto: 99, metodo: 'efectivo' }).catch((e) => e);
    });
    expect(error.status).toBe(409);
    expect(listarPedidos).toHaveBeenCalledTimes(1);
    expect(alSesionVencida).not.toHaveBeenCalled();
  });

  test('un 401 al guardar avisa que la sesión venció y relanza el error', async () => {
    listarPedidos.mockResolvedValue(lista([]));
    crearPedido.mockRejectedValueOnce(vencida());
    const { result } = await montar();
    await waitFor(() => expect(result.current.pedidos.estado).toBe('vacio'));
    await act(async () => {
      await expect(result.current.negocio.crearPedido(/** @type {any} */ ({}))).rejects.toBeInstanceOf(ErrorApi);
    });
    expect(alSesionVencida).toHaveBeenCalledTimes(1);
  });

  test('registrarPedido recarga las listas y avisa al formulario el cliente creado', async () => {
    listarPedidos.mockResolvedValue(lista([]));
    const clienteCreado = { id: 12, nombreCompleto: 'Ana Ruiz', telefono: '0991234567' };
    registrarPedido.mockImplementationOnce(async (_registro, { alCrearCliente }) => {
      alCrearCliente(clienteCreado);
      return { status: 201, pedido, imagenesFallidas: [] };
    });
    const { result } = await montar();
    await waitFor(() => expect(result.current.pedidos.estado).toBe('vacio'));
    const alCrearCliente = jest.fn();
    let resultado;
    await act(async () => {
      resultado = await result.current.negocio.registrarPedido(/** @type {any} */ ({ pedido: {} }), { alCrearCliente });
    });
    expect(resultado.pedido).toEqual(pedido);
    expect(alCrearCliente).toHaveBeenCalledWith(clienteCreado);
    await waitFor(() => expect(listarPedidos.mock.calls.length).toBeGreaterThanOrEqual(2));
    expect(alSesionVencida).not.toHaveBeenCalled();
  });

  test('registrarPedido revisa la sesión si una imagen se rechazó con 401', async () => {
    listarPedidos.mockResolvedValue(lista([]));
    registrarPedido.mockResolvedValueOnce({
      status: 201, pedido, imagenesFallidas: [{ tipo: 'referencia', mensaje: 'Tu sesión terminó.', status: 401 }],
    });
    const { result } = await montar();
    await waitFor(() => expect(result.current.pedidos.estado).toBe('vacio'));
    await act(async () => { await result.current.negocio.registrarPedido(/** @type {any} */ ({ pedido: {} })); });
    expect(alSesionVencida).toHaveBeenCalledTimes(1);
  });

  test('ejecutar sirve para cambios compuestos y recarga una sola vez', async () => {
    listarPedidos.mockResolvedValue(lista([]));
    const { result } = await montar();
    await waitFor(() => expect(result.current.pedidos.estado).toBe('vacio'));
    const pasos = jest.fn(async () => 'hecho');
    await act(async () => { await expect(result.current.negocio.ejecutar(pasos)).resolves.toBe('hecho'); });
    await waitFor(() => expect(listarPedidos).toHaveBeenCalledTimes(2));
  });
});

test('useNegocio fuera del proveedor explica el error', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  await expect(renderHook(() => useNegocio())).rejects.toThrow(/NegocioProvider/);
});
