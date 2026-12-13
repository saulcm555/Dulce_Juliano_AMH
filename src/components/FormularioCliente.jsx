import { useRef, useState } from 'react';
import { Text } from 'react-native';
import { useNegocio } from '../contexto/NegocioContext';
import { useSesion } from '../contexto/AccesoLocal';
import { actualizarCliente, eliminarCliente } from '../servicios/clientes';
import { datosCliente, validarCliente } from '../utils/formularioPedido';
import Boton from './Boton';
import MensajeError from './MensajeError';
import ModalFormulario from './ModalFormulario';
import { CamposCliente } from './SelectorCliente';

export default function FormularioCliente({ cliente, alCerrar }) {
  const { crearCliente, ejecutar } = useNegocio();
  const administra = useSesion()?.usuario?.rol === 'admin';
  const [nuevo, actualizar] = useState({
    nombreClienteNuevo: cliente?.nombreCompleto ?? '', telefonoClienteNuevo: cliente?.telefono ?? '',
    ubicacionClienteNuevo: cliente?.ubicacion ?? '', descripcionClienteNuevo: cliente?.notas ?? '',
  });
  const [errores, setErrores] = useState(/** @type {Record<string, string>} */ ({}));
  const [confirmando, confirmar] = useState(false);
  const [ocupado, bloquear] = useState(false);
  const bloqueo = useRef(false);
  const tienePedidos = cliente?.ultimaEntrega || cliente?.pedidosActivos > 0;

  const guardar = async () => {
    if (bloqueo.current) return;
    const fallos = validarCliente(nuevo);
    if (!confirmando && Object.keys(fallos).length) return setErrores(fallos);
    bloqueo.current = true;
    bloquear(true);
    try {
      const datos = datosCliente(nuevo);
      if (confirmando) await ejecutar(() => eliminarCliente(cliente.id));
      else if (cliente) await ejecutar(() => actualizarCliente(cliente.id, { ubicacion: null, notas: null, ...datos }));
      else await crearCliente(datos);
      alCerrar();
    } catch (error) {
      const campos = Object.fromEntries(Object.entries(error.errores ?? {}).map(([k,v]) => ['cliente.' + k, v]));
      setErrores({ cuerpo: error.message, ...campos });
    } finally {
      bloqueo.current = false;
      bloquear(false);
    }
  };
  return (
    <ModalFormulario titulo={cliente ? 'Editar cliente' : 'Nuevo cliente'} ocupado={ocupado} alCerrar={alCerrar}>
      {confirmando ? <Text>¿Eliminar definitivamente a {cliente.nombreCompleto} de tus contactos?</Text> : (
        <CamposCliente {...{ nuevo, errores }} deshabilitado={ocupado} alCambiarNuevo={(campo, texto) => {
          actualizar((previo) => ({ ...previo, [campo]: texto }));
          setErrores({});
        }} />
      )}
      <MensajeError texto={errores.cuerpo} />
      <Boton texto={confirmando ? 'Eliminar definitivamente' : 'Guardar cliente'} variante={confirmando ? 'peligro' : 'primario'}
        cargando={ocupado} alPresionar={guardar} />
      {administra && cliente ? (
        tienePedidos ? <Text>Este cliente tiene pedidos registrados y debe conservarse.</Text>
          : <Boton texto={confirmando ? 'Conservar cliente' : 'Eliminar cliente'} deshabilitado={ocupado}
            variante={confirmando ? 'secundario' : 'peligro'} alPresionar={() => { confirmar(!confirmando); setErrores({}); }} />
      ) : null}
    </ModalFormulario>
  );
}
