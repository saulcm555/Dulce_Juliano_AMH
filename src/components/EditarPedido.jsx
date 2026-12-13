import { useRef, useState } from 'react';
import { Text } from 'react-native';
import { useNegocio } from '../contexto/NegocioContext';
import { actualizarPedido } from '../servicios/pedidos';
import { cambiosPedido, parsearMonto, validarPedido, valoresEdicion } from '../utils/formularioPedido';
import { formatoDinero } from '../utils/formato';
import AvisoFeriado from './AvisoFeriado';
import Boton from './Boton';
import Campo from './Campo';
import CamposProducto from './CamposProducto';
import MensajeError from './MensajeError';
import ModalFormulario from './ModalFormulario';
import SelectorCliente from './SelectorCliente';
import SelectorFechaHora from './SelectorFechaHora';

export default function EditarPedido({ pedido, alCerrar, recargar }) {
  const { ejecutar } = useNegocio();
  const [valores, setValores] = useState(() => valoresEdicion(pedido));
  const [errores, setErrores] = useState(/** @type {Record<string, string>} */ ({}));
  const [bloqueado, bloquear] = useState(false);
  const [conflicto, setConflicto] = useState(false);
  const enviando = useRef(false);
  const cambiar = (campo, valor) => {
    setValores((antes) => ({ ...antes, [campo]: valor }));
    setErrores({});
  };
  const guardar = async () => {
    if (enviando.current) return;
    const fallos = validarPedido(valores);
    if (valores.fechaEntrega?.toISOString() === pedido.fechaEntrega) delete fallos.fechaEntrega;
    if (parsearMonto(valores.costoTotal) < pedido.montoPagado) fallos.costoTotal = 'El costo no puede ser menor que lo pagado.';
    if (Object.keys(fallos).length) return setErrores(fallos);
    const cambios = cambiosPedido(pedido, valores);
    if (!Object.keys(cambios).length) return alCerrar();
    enviando.current = true;
    bloquear(true);
    try {
      await ejecutar(() => actualizarPedido(pedido.id, cambios, pedido.revision));
      alCerrar();
    } catch (error) {
      setErrores({ cuerpo: error.message, ...error.errores });
      setConflicto(error.status === 409 || error.status === 404);
    } finally {
      enviando.current = false;
      bloquear(false);
    }
  };
  return (
    <ModalFormulario titulo={`Editar ${pedido.codigo}`} ocupado={bloqueado} alCerrar={alCerrar}>
      <SelectorCliente cliente={valores.cliente} esNuevo={false} nuevo={valores} errores={errores}
        deshabilitado={bloqueado} alElegir={(cliente) => cambiar('cliente', cliente)} />
      <CamposProducto {...{ valores, errores, bloqueado, cambiar }} />
      <SelectorFechaHora valor={valores.fechaEntrega} minimo={new Date()} deshabilitado={bloqueado}
        alCambiar={(fecha) => cambiar('fechaEntrega', fecha)} />
      <MensajeError texto={errores.fechaEntrega} />
      {valores.fechaEntrega ? <AvisoFeriado fecha={valores.fechaEntrega} /> : null}
      <Text>Pagado hasta hoy · {formatoDinero(pedido.montoPagado)}</Text>
      <Campo etiqueta="Costo total (USD)" placeholder="35,00" valor={valores.costoTotal} tipoTeclado="decimal-pad"
        error={errores.costoTotal} editable={!bloqueado} alCambiar={(valor) => cambiar('costoTotal', valor)} />
      <Campo etiqueta="Notas del pedido" placeholder="Instrucciones de entrega" multilinea maxCaracteres={500}
        valor={valores.notas} error={errores.notas} editable={!bloqueado} alCambiar={(valor) => cambiar('notas', valor)} />
      <MensajeError texto={errores.cuerpo} />
      {conflicto ? <Boton texto="Recargar detalle" alPresionar={() => { alCerrar(); recargar(); }} />
        : <Boton texto="Guardar cambios" alPresionar={guardar} cargando={bloqueado} />}
    </ModalFormulario>
  );
}
