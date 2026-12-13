import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import DetallePedidoScreen from '../../screens/admin/DetallePedidoScreen';
import { colores, espacio, tipografia } from '../../tema';

/** Ruta /pedido/{id}: detalle de un pedido. Solo existe con sesión (ver _layout.jsx). */
export default function RutaDetallePedido() {
  const { id } = useLocalSearchParams();
  const numero = Number(Array.isArray(id) ? id[0] : id);
  const valido = Number.isInteger(numero) && numero > 0;

  return (
    <>
      <Stack.Screen options={{ title: valido ? `Pedido DJ-${1000 + numero}` : 'Pedido' }} />
      {valido ? (
        <DetallePedidoScreen id={numero} alEliminar={() => {
          if (router.canGoBack()) router.back();
          else router.replace({ pathname: '/', params: { tab: 'Pedidos' } });
        }} />
      ) : (
        <View style={styles.centro}>
          <Text style={styles.texto}>El enlace del pedido no es válido.</Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: espacio.xl, backgroundColor: colores.fondo },
  texto: { ...tipografia.cuerpo, color: colores.textoSuave, textAlign: 'center' },
});
