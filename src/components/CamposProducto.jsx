import { Text } from 'react-native';
import { colores, tipografia } from '../tema';
import { TIPOS_PRODUCTO } from '../utils/formularioPedido';
import Campo from './Campo';
import MensajeError from './MensajeError';
import Opciones from './Opciones';

const OPCIONES_PRODUCTO = TIPOS_PRODUCTO.map((tipo) => ({ valor: tipo, texto: tipo }));

export default function CamposProducto({ valores, errores, bloqueado, cambiar }) {
  return (
    <>
      <Text style={[tipografia.apoyoFuerte, { color: colores.texto }]}>Tipo</Text>
      <Opciones
        opciones={OPCIONES_PRODUCTO}
        elegido={valores.tipoProducto}
        deshabilitado={bloqueado}
        etiqueta="Tipo de producto"
        alElegir={(tipo) => cambiar('tipoProducto', tipo)}
      />
      <MensajeError texto={errores.tipoProducto} />
      <Campo
        etiqueta="Sabor"
        placeholder="Chocolate"
        valor={valores.sabor}
        error={errores.sabor}
        editable={!bloqueado}
        mayusculas="sentences"
        maxCaracteres={60}
        alCambiar={(texto) => cambiar('sabor', texto)}
      />
      <Campo
        etiqueta="Relleno (opcional)"
        placeholder="Manjar"
        valor={valores.relleno}
        error={errores.relleno}
        editable={!bloqueado}
        mayusculas="sentences"
        maxCaracteres={60}
        alCambiar={(texto) => cambiar('relleno', texto)}
      />
      <Campo
        etiqueta="Porciones"
        placeholder="20"
        valor={valores.porciones}
        error={errores.porciones}
        editable={!bloqueado}
        tipoTeclado="number-pad"
        maxCaracteres={4}
        alCambiar={(texto) => cambiar('porciones', texto)}
      />
      <Campo
        etiqueta="Diseño o decoración"
        placeholder={'Crema rosa; "Feliz cumple, Ana"'}
        valor={valores.diseno}
        error={errores.diseno}
        editable={!bloqueado}
        mayusculas="sentences"
        multilinea
        maxCaracteres={500}
        alCambiar={(texto) => cambiar('diseno', texto)}
      />
    </>
  );
}
