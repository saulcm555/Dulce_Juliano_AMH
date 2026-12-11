import { Ionicons } from '@react-native-vector-icons/ionicons';
import { memo } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { formatoEntrega } from '../utils/formato';

/** @param {{ aviso: any, alAbrir: (aviso: any) => void, alBorrar: (aviso: any) => void, alLeer: (aviso: any) => void }} props */
function FilaNotificacion({ aviso, alAbrir, alBorrar, alLeer }) {
  const borrar = () => alBorrar(aviso);
  const contenido = (
    <View style={[styles.fila, !aviso.leida && styles.sinLeer]}>
      <Pressable style={styles.abrir} onPress={() => alAbrir(aviso)} accessibilityRole="button"
        accessibilityLabel={`${!aviso.leida ? 'Sin leer. ' : ''}${aviso.minutos ? 'Entrega en una hora' : 'Hora de entrega'}. ${aviso.codigo}`}
        accessibilityHint="Abre el pedido. Desliza a la izquierda para borrar el aviso."
        accessibilityActions={[{ name: 'delete', label: 'Borrar notificación' }, { name: 'marcarLeida', label: 'Marcar como leída' }]}
        onAccessibilityAction={(evento) => evento.nativeEvent.actionName === 'delete' ? borrar() : alLeer(aviso)}>
        <View style={styles.icono}><Ionicons name="time-outline" size={22} color="#722F37" /></View>
        <View style={styles.textos}>
          <View style={styles.titular}>
            <Text style={[styles.titulo, !aviso.leida && styles.destacado]}>{aviso.minutos ? 'Entrega en una hora' : 'Hora de entrega'}</Text>
            {!aviso.leida && <View style={styles.punto} />}
          </View>
          <Text style={styles.detalle}>{aviso.codigo} · {formatoEntrega(aviso.fechaEntrega)}</Text>
        </View>
      </Pressable>
      <Pressable onPress={borrar} style={styles.borrar} accessibilityRole="button" accessibilityLabel={`Borrar aviso ${aviso.codigo}, ${aviso.minutos ? 'una hora antes' : 'hora de entrega'}`}>
        <Ionicons name="trash-outline" size={19} color="#78645D" />
      </Pressable>
    </View>
  );
  if (Platform.OS === 'web') return contenido;
  return <Swipeable overshootRight={false} rightThreshold={72} friction={1}
    renderRightActions={() => <Pressable accessibilityRole="button" accessibilityLabel="Borrar notificación" onPress={borrar} style={styles.accion}><Ionicons name="trash-outline" size={24} color="white" /><Text style={styles.accionTexto}>Borrar</Text></Pressable>}
    onSwipeableOpen={borrar}>{contenido}</Swipeable>;
}

export default memo(FilaNotificacion);

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', backgroundColor: '#FFF9F1', borderBottomWidth: 1, borderColor: '#E6DDD2' },
  sinLeer: { backgroundColor: '#FFFFFF' },
  abrir: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 18, paddingLeft: 20 },
  icono: { padding: 10, backgroundColor: '#F7E9E9', borderRadius: 12 },
  textos: { flex: 1, gap: 4, minWidth: 0 },
  titular: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titulo: { flexShrink: 1, fontSize: 16, lineHeight: 22, color: '#38271F', fontWeight: '500' },
  destacado: { fontWeight: '700' },
  punto: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#722F37' },
  detalle: { fontSize: 14, lineHeight: 21, color: '#625049' },
  borrar: { width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  accion: { width: 88, backgroundColor: '#A22D3B', alignItems: 'center', justifyContent: 'center', gap: 6 },
  accionTexto: { fontSize: 13, color: 'white', fontWeight: '600' },
});
