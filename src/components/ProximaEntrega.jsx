import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colores, espacio, presionado, radio, tipografia } from '../tema';
import { estaAtrasado, etiquetaPedido, formatoDia, formatoHora, textoProducto, textoSaldo } from '../utils/formato';
import EtiquetaEstado from './EtiquetaEstado';

/** @typedef {import('../entidades/pedido').Pedido} Pedido */

/**
 * El pedido que toca entregar ahora: lo más visible de la pantalla Hoy.
 * @param {{ pedido: Pedido, alPresionar?: (pedido: Pedido) => void }} props
 */
export default function ProximaEntrega({ pedido, alPresionar }) {
  const entrega = new Date(pedido.fechaEntrega);

  return (
    <Pressable
      style={({ pressed }) => [styles.bloque, pressed && presionado]}
      onPress={alPresionar ? () => alPresionar(pedido) : undefined}
      disabled={!alPresionar}
      accessibilityRole={alPresionar ? 'button' : undefined}
      accessibilityLabel={etiquetaPedido(pedido)}
    >
      <Text style={styles.titulo}>{estaAtrasado(pedido) ? 'Entrega atrasada' : 'Próxima entrega'}</Text>
      <View style={styles.cuando}>
        <Text style={styles.hora} maxFontSizeMultiplier={1.2}>{formatoHora(entrega)}</Text>
        <Text style={styles.dia}>{formatoDia(entrega)}</Text>
      </View>

      <Text style={styles.cliente} numberOfLines={2}>{pedido.cliente.nombreCompleto}</Text>
      <Text style={styles.producto} numberOfLines={2}>{textoProducto(pedido)}</Text>
      <Text style={styles.suave} numberOfLines={2}>{pedido.especificaciones.diseno}</Text>

      <View style={styles.pie}>
        <EtiquetaEstado estado={pedido.estado} />
        <Text style={styles.saldo}>{textoSaldo(pedido)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bloque: {
    backgroundColor: colores.acento,
    borderRadius: radio.l,
    padding: espacio.xl,
    gap: espacio.xs,
  },
  titulo: {
    ...tipografia.apoyoFuerte,
    color: colores.sobreAcentoSuave,
  },
  cuando: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: espacio.m,
    marginBottom: espacio.s,
  },
  hora: {
    ...tipografia.cifra,
    color: colores.sobreAcento,
  },
  dia: {
    ...tipografia.seccion,
    color: colores.sobreAcento,
  },
  cliente: {
    ...tipografia.seccion,
    color: colores.sobreAcento,
  },
  producto: {
    ...tipografia.cuerpo,
    color: colores.sobreAcento,
  },
  suave: {
    ...tipografia.apoyo,
    color: colores.sobreAcentoSuave,
  },
  pie: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacio.s,
    marginTop: espacio.m,
  },
  saldo: {
    ...tipografia.monto,
    color: colores.sobreAcento,
  },
});
