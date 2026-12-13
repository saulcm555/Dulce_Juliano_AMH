import { useRef, useState } from 'react';
import { Text } from 'react-native';
import { useNegocio } from '../contexto/NegocioContext';
import { eliminarPedido } from '../servicios/pedidos';
import { limpiarFotosDescargadas } from '../servicios/fotosPedido';
import Boton from './Boton';
import Campo from './Campo';
import MensajeError from './MensajeError';
import ModalFormulario from './ModalFormulario';

export default function EliminarPedido({ pedido, alEliminar }) {
  const { ejecutar } = useNegocio();
  const [seleccion, seleccionar] = useState(null);
  const [codigo, escribir] = useState('');
  const [error, setError] = useState('');
  const [ocupado, bloquear] = useState(false);
  const enviando = useRef(false);

  const cerrar = () => {
    seleccionar(null);
    escribir('');
    setError('');
  };
  if (!seleccion) {
    return <Boton texto="Eliminar pedido" variante="peligro" alPresionar={() => seleccionar(pedido)} />;
  }
  const confirmarCodigo = seleccion.estado !== 'pendiente';
  const coincide = !confirmarCodigo || codigo.trim().toUpperCase() === seleccion.codigo;
  const eliminar = async () => {
    if (!coincide || enviando.current) return;
    enviando.current = true;
    bloquear(true);
    try {
      await ejecutar(() => eliminarPedido(seleccion.id, seleccion.revision));
    } catch (fallo) {
      setError(fallo.message);
      return;
    } finally {
      enviando.current = false;
      bloquear(false);
    }
    try { limpiarFotosDescargadas(); } catch { console.warn('Quedaron fotos pendientes de limpieza.'); }
    cerrar();
    alEliminar();
  };

  return (
    <ModalFormulario titulo="Eliminar pedido" ocupado={ocupado} alCerrar={cerrar}>
      <Text>Se eliminarán definitivamente {seleccion.codigo} de {seleccion.cliente.nombreCompleto} y sus fotos. Para conservar su historial, cierra esta ventana y usa Cancelar pedido.</Text>
      {confirmarCodigo ? (
        <Campo etiqueta="El trabajo ya comenzó. Escribe el código del pedido" valor={codigo} placeholder={seleccion.codigo}
          alCambiar={escribir} editable={!ocupado} mayusculas="characters" />
      ) : null}
      <MensajeError texto={error} />
      <Boton texto="Eliminar definitivamente" variante="peligro" deshabilitado={!coincide} cargando={ocupado} alPresionar={eliminar} />
      <Boton texto="Conservar pedido" variante="secundario" alPresionar={cerrar} deshabilitado={ocupado} />
    </ModalFormulario>
  );
}
