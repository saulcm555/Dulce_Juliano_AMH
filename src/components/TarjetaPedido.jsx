import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function TarjetaPedido({ pedido }) {
  const estiloEtiqueta = pedido.estado === 'Listo' ? styles.etiquetaListo : styles.etiquetaPendiente;
  const estiloTextoEtiqueta = pedido.estado === 'Listo' ? styles.textoListo : styles.textoPendiente;

  return (
    <Pressable style={styles.tarjeta}>
      <Text style={styles.hora}>
        {pedido.hora} · {pedido.id}
      </Text>
      <Text style={styles.cliente}>{pedido.cliente}</Text>
      <Text style={styles.producto}>{pedido.producto}</Text>
      <Text style={styles.detalle}>{pedido.detalle}</Text>
      <View style={styles.filaInferior}>
        <View style={[styles.etiqueta, estiloEtiqueta]}>
          <Text style={[styles.etiquetaTexto, estiloTextoEtiqueta]}>{pedido.estado}</Text>
        </View>
        <Text style={styles.saldo}>{pedido.saldo}</Text>
      </View>
      <Text style={styles.registro}>{pedido.registro}</Text>
    </Pressable>
  );
}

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
  etiquetaPendiente: {
    backgroundColor: '#FCEBCB',
  },
  etiquetaListo: {
    backgroundColor: '#DCEFE0',
  },
  etiquetaTexto: {
    fontSize: 13,
  },
  textoPendiente: {
    color: '#7A5A12',
  },
  textoListo: {
    color: '#2E6B3F',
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
