import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import * as servicioClientes from '../servicios/clientes';
import * as servicioPedidos from '../servicios/pedidos';
import { registrarPedido as registrarPedidoCompleto } from '../servicios/registroPedido';
import { useSesion } from './AccesoLocal';

/** @typedef {import('../entidades/cliente').DatosCliente} DatosCliente */
/** @typedef {import('../entidades/pedido').DatosPedido} DatosPedido */
/** @typedef {import('../entidades/pedido').EstadoPedido} EstadoPedido */
/** @typedef {import('../entidades/pago').DatosPago} DatosPago */

/**
 * @typedef {Object} ValorNegocio
 * @property {number} cuentaId
 * @property {number} version - Sube después de cada cambio guardado; las consultas abiertas se recargan.
 * @property {(error: unknown) => void} revisarErrorSesion - Ante un 401 confirma la sesión y, si venció, vuelve al login.
 * @property {<T>(accion: () => Promise<T>) => Promise<T>} ejecutar - Corre un cambio y recarga las consultas si sale bien.
 * @property {(datos: DatosCliente) => Promise<import('../entidades/cliente').Cliente>} crearCliente
 * @property {(datos: DatosPedido) => Promise<import('../entidades/pedido').PedidoDetalle>} crearPedido
 * @property {(id: number, estado: EstadoPedido) => Promise<import('../entidades/pedido').PedidoDetalle>} cambiarEstadoPedido
 * @property {(pedidoId: number, datos: DatosPago) => Promise<import('../entidades/pago').Pago>} registrarPago
 * @property {(pedidoId: number, pagoId: number, motivo: string) => Promise<import('../entidades/pago').Pago>} anularPago
 * @property {(
 *   registro: import('../components/NuevoPedidoModal').RegistroPedido,
 *   opciones?: { alCrearCliente?: (cliente: import('../entidades/cliente').Cliente) => void },
 * ) => Promise<import('../servicios/registroPedido').ResultadoRegistro>} registrarPedido
 *   Crea el cliente nuevo (si hay), el pedido y sus imágenes, y recarga las listas.
 */

const NegocioContext = createContext(/** @type {ValorNegocio | null} */ (null));

/**
 * Estado compartido de pedidos y clientes. No guarda las listas: cada pantalla las consulta con
 * los hooks de `src/hooks/useDatosNegocio.js`, y este contexto las avisa cuando algo cambió.
 * @param {{ children: import('react').ReactNode, alSesionVencida?: () => void }} props
 *   `alSesionVencida` solo se pasa en pruebas; por defecto vuelve a validar la sesión.
 */
export function NegocioProvider({ children, alSesionVencida }) {
  const sesion = useSesion();
  const cuentaId = sesion?.usuario?.id;
  const validarSesion = sesion?.validarSesion;
  const [version, setVersion] = useState(0);

  const revisarErrorSesion = useCallback((/** @type {unknown} */ error) => {
    if (/** @type {{ status?: number }} */ (error)?.status !== 401) return;
    // /auth/me confirma el 401: borra el token y explica que la sesión terminó.
    if (alSesionVencida) alSesionVencida();
    else void validarSesion?.(true);
  }, [alSesionVencida, validarSesion]);

  const ejecutar = useCallback(async (/** @type {() => Promise<any>} */ accion) => {
    try {
      const resultado = await accion();
      setVersion((actual) => actual + 1);
      return resultado;
    } catch (error) {
      revisarErrorSesion(error);
      throw error;
    }
  }, [revisarErrorSesion]);

  const registrarPedido = useCallback(async (registro, opciones = {}) => {
    const resultado = await ejecutar(() => registrarPedidoCompleto(registro, {
      cuentaId,
      alCrearCliente: (cliente) => {
        opciones.alCrearCliente?.(cliente);
        // El cliente ya existe aunque el pedido falle después: las listas deben mostrarlo.
        setVersion((actual) => actual + 1);
      },
    }));
    // Una imagen rechazada con 401: el pedido se guardó, pero la sesión venció.
    const sesionVencida = resultado.imagenesFallidas.find((fallida) => fallida.status === 401);
    if (sesionVencida) revisarErrorSesion(sesionVencida);
    return resultado;
  }, [cuentaId, ejecutar, revisarErrorSesion]);

  const valor = useMemo(() => /** @type {ValorNegocio} */ ({
    version,
    cuentaId: cuentaId ?? 0,
    revisarErrorSesion,
    ejecutar,
    crearCliente: (datos) => ejecutar(() => servicioClientes.crearCliente(datos, cuentaId)),
    crearPedido: (datos) => ejecutar(() => servicioPedidos.crearPedido(datos, cuentaId)),
    cambiarEstadoPedido: (id, estado) => ejecutar(() => servicioPedidos.cambiarEstadoPedido(id, estado)),
    registrarPago: (pedidoId, datos) => ejecutar(() => servicioPedidos.registrarPago(pedidoId, datos, cuentaId)),
    anularPago: (pedidoId, pagoId, motivo) => ejecutar(() => servicioPedidos.anularPago(pedidoId, pagoId, motivo)),
    registrarPedido,
  }), [version, cuentaId, revisarErrorSesion, ejecutar, registrarPedido]);

  return <NegocioContext.Provider value={valor}>{children}</NegocioContext.Provider>;
}

export function useNegocio() {
  const contexto = useContext(NegocioContext);
  if (!contexto) throw new Error('useNegocio debe usarse dentro de NegocioProvider.');
  return contexto;
}
