import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import DetallePedidoScreen from '../../screens/admin/DetallePedidoScreen';

/** Ruta /pedido/{id}: detalle de un pedido. Solo existe con sesión (ver _layout.jsx). */
export default function RutaDetallePedido() {
  const { id } = useLocalSearchParams();
  const numero = Number(Array.isArray(id) ? id[0] : id);
  const valido = Number.isInteger(numero) && numero > 0;

  return (
    <>
      <Stack.Screen options={{ title: valido ? `Pedido DJ-${1000 + numero}` : 'Pedido' }} />
      {valido ? (
        <DetallePedidoScreen id={numero} />
      ) : (
        <View style={styles.centro}>
          <Text style={styles.texto}>El enlace del pedido no es válido.</Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#FDF8F5' },
  texto: { fontSize: 15, color: '#7A6A64', textAlign: 'center' },
});
