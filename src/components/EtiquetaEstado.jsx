import { StyleSheet, Text, View } from 'react-native';
import { coloresEstado, espacio, radio, tipografia } from '../tema';
import { ETIQUETAS_ESTADO } from '../utils/formato';

/** @param {{ estado: import('../entidades/pedido').EstadoPedido }} props */
export default function EtiquetaEstado({ estado }) {
  const color = coloresEstado[estado] ?? coloresEstado.pendiente;
  return (
    <View style={[styles.etiqueta, { backgroundColor: color.fondo }]}>
      <Text style={[styles.texto, { color: color.texto }]}>{ETIQUETAS_ESTADO[estado] ?? estado}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  etiqueta: {
    alignSelf: 'flex-start',
    borderRadius: radio.s,
    paddingVertical: espacio.xs,
    paddingHorizontal: espacio.s,
  },
  texto: tipografia.apoyoFuerte,
});
