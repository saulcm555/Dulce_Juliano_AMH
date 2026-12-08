import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ETIQUETAS_ESTADO, estaAtrasado, formatoEntrega, textoProducto, textoSaldo,
} from '../utils/formato';

/** @typedef {import('../entidades/pedido').Pedido} Pedido */

const COLORES_ESTADO = {
  pendiente: { fondo: '#FCEBCB', texto: '#7A5A12' },
  en_proceso: { fondo: '#F7E5E9', texto: '#8E3B4D' },
  listo: { fondo: '#DCEFE0', texto: '#2E6B3F' },
  entregado: { fondo: '#E8E4E2', texto: '#4F4440' },
  cancelado: { fondo: '#E8E4E2', texto: '#4F4440' },
};

/**
 * Tarjeta de un pedido de la API.
 * @param {{ pedido: Pedido, ahora?: Date, alPresionar?: (pedido: Pedido) => void }} props
 */
function TarjetaPedido({ pedido, ahora, alPresionar }) {
  const colores = COLORES_ESTADO[pedido.estado] ?? COLORES_ESTADO.pendiente;
  const atrasado = estaAtrasado(pedido, ahora);
  const estado = ETIQUETAS_ESTADO[pedido.estado] ?? pedido.estado;
  const detalle = [pedido.especificaciones.relleno && `Relleno: ${pedido.especificaciones.relleno}`, pedido.especificaciones.diseno]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      style={styles.tarjeta}
      onPress={alPresionar ? () => alPresionar(pedido) : undefined}
      disabled={!alPresionar}
      accessibilityRole={alPresionar ? 'button' : undefined}
      accessibilityLabel={`Pedido ${pedido.codigo} de ${pedido.cliente.nombreCompleto}, ${estado}${atrasado ? ', atrasado' : ''}`}
    >
      <Text style={[styles.hora, atrasado && styles.atrasado]}>
        {atrasado ? 'Atrasado · ' : ''}{formatoEntrega(pedido.fechaEntrega, ahora)} · {pedido.codigo}
      </Text>
      <Text style={styles.cliente}>{pedido.cliente.nombreCompleto}</Text>
      <Text style={styles.producto}>{textoProducto(pedido)}</Text>
      {detalle ? <Text style={styles.detalle} numberOfLines={2}>{detalle}</Text> : null}
      <View style={styles.filaInferior}>
        <View style={[styles.etiqueta, { backgroundColor: colores.fondo }]}>
          <Text style={[styles.etiquetaTexto, { color: colores.texto }]}>{estado}</Text>
        </View>
        <Text style={styles.saldo}>{textoSaldo(pedido)}</Text>
      </View>
      <Text style={styles.registro}>Registró {pedido.registradoPor.nombre}</Text>
    </Pressable>
  );
}

export default memo(TarjetaPedido);

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8D9D3',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  hora: {
    fontSize: 13,
    color: '#7A6A64',
  },
  atrasado: {
    color: '#B3261E',
    fontWeight: '600',
  },
  cliente: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#3B2A25',
    marginTop: 8,
  },
  producto: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#3B2A25',
    marginTop: 10,
  },
  detalle: {
    fontSize: 15,
    color: '#7A6A64',
    marginTop: 6,
  },
  filaInferior: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  etiqueta: {
    borderRadius: 14,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  etiquetaTexto: {
    fontSize: 13,
  },
  saldo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#8E3B4D',
  },
  registro: {
    fontSize: 13,
    color: '#7A6A64',
    marginTop: 12,
  },
});
