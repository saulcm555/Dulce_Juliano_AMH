import { useNegocio } from '../contexto/NegocioContext';
import NuevoPedidoModal from './NuevoPedidoModal';

/**
 * El formulario de nuevo pedido conectado a la API: crea el cliente (si es nuevo), el pedido con
 * su abono y sus imágenes, y recarga las listas abiertas. Debe estar dentro de `NegocioProvider`.
 * @param {{ alCerrar: () => void }} props
 */
export default function RegistroPedido({ alCerrar }) {
  const { registrarPedido } = useNegocio();
  return <NuevoPedidoModal alCerrar={alCerrar} alGuardar={registrarPedido} />;
}
