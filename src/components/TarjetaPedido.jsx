import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colores, espacio, presionado, tipografia } from '../tema';
import { estaAtrasado, etiquetaPedido, formatoDia, formatoHora, textoProducto, textoSaldo } from '../utils/formato';
import EtiquetaEstado from './EtiquetaEstado';

/** @typedef {import('../entidades/pedido').Pedido} Pedido */

/**
 * Un pedido en la agenda: la hora de entrega a la izquierda y lo demás a la derecha.
 * @param {{
 *   pedido: Pedido,
 *   ahora?: Date,
 *   mostrarDia?: boolean,
 *   alPresionar?: (pedido: Pedido) => void,
 * }} props `mostrarDia` va en false si la lista ya separa los pedidos por día.
 */
function TarjetaPedido({ pedido, ahora, mostrarDia = true, alPresionar }) {
  const atrasado = estaAtrasado(pedido, ahora);
  const entrega = new Date(pedido.fechaEntrega);
  const { relleno, diseno } = pedido.especificaciones;
  const detalle = [relleno && `Relleno: ${relleno}`, diseno].filter(Boolean).join(' · ');

  return (
    <Pressable
      style={({ pressed }) => [styles.fila, pressed && presionado]}
      onPress={alPresionar ? () => alPresionar(pedido) : undefined}
      disabled={!alPresionar}
      accessibilityRole={alPresionar ? 'button' : undefined}
      accessibilityLabel={etiquetaPedido(pedido, ahora)}
    >
      <View style={styles.columnaHora}>
        <Text style={[styles.hora, atrasado && styles.atrasado]} maxFontSizeMultiplier={1.2}>{formatoHora(entrega)}</Text>
        {mostrarDia ? <Text style={styles.suave} maxFontSizeMultiplier={1.2}>{formatoDia(entrega, ahora)}</Text> : null}
      </View>

      <View style={styles.contenido}>
        {atrasado ? <Text style={styles.avisoAtraso}>Atrasado · {formatoDia(entrega, ahora)}</Text> : null}
        <Text style={styles.cliente} numberOfLines={2}>{pedido.cliente.nombreCompleto}</Text>
        <Text style={styles.producto} numberOfLines={2}>{textoProducto(pedido)}</Text>
        {detalle ? <Text style={styles.suave} numberOfLines={1}>{detalle}</Text> : null}
        <View style={styles.pie}>
          <EtiquetaEstado estado={pedido.estado} />
          <Text style={[styles.saldo, pedido.estadoPago === 'pagado' && styles.pagado]}>{textoSaldo(pedido)}</Text>
        </View>
        <Text style={styles.suave} numberOfLines={1}>{pedido.codigo} · Registró {pedido.registradoPor.nombre}</Text>
      </View>
    </Pressable>
  );
}

export default memo(TarjetaPedido);

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    gap: espacio.m,
    paddingVertical: espacio.l,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
  },
  columnaHora: {
    width: 64,
  },
  hora: {
    ...tipografia.seccion,
    fontVariant: tipografia.monto.fontVariant,
    color: colores.texto,
  },
  atrasado: {
    color: colores.peligro,
  },
  avisoAtraso: {
    ...tipografia.apoyoFuerte,
    color: colores.peligro,
  },
  contenido: {
    flex: 1,
    minWidth: 0,
    gap: espacio.xs,
  },
  cliente: {
    ...tipografia.seccion,
    color: colores.texto,
  },
  producto: {
    ...tipografia.cuerpo,
    color: colores.texto,
  },
  suave: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
  pie: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacio.s,
    marginTop: espacio.xs,
  },
  saldo: {
    ...tipografia.monto,
    color: colores.acento,
  },
  pagado: {
    color: colores.exito,
  },
});
