import { colores, espacio, radio, tipografia, ALTO_TACTIL } from '../tema';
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
        <View style={styles.icono}><Ionicons name="time-outline" size={22} color={colores.acento} /></View>
        <View style={styles.textos}>
          <View style={styles.titular}>
            <Text style={[styles.titulo, !aviso.leida && styles.destacado]}>{aviso.minutos ? 'Entrega en una hora' : 'Hora de entrega'}</Text>
            {!aviso.leida && <View style={styles.punto} />}
          </View>
          <Text style={styles.detalle}>{aviso.codigo} · {formatoEntrega(aviso.fechaEntrega)}</Text>
        </View>
      </Pressable>
      <Pressable onPress={borrar} style={styles.borrar} accessibilityRole="button" accessibilityLabel={`Borrar aviso ${aviso.codigo}, ${aviso.minutos ? 'una hora antes' : 'hora de entrega'}`}>
        <Ionicons name="trash-outline" size={19} color={colores.textoSuave} />
      </Pressable>
    </View>
  );
  if (Platform.OS === 'web') return contenido;
  return <Swipeable overshootRight={false} rightThreshold={72} friction={1}
    renderRightActions={() => <Pressable accessibilityRole="button" accessibilityLabel="Borrar notificación" onPress={borrar} style={styles.accion}><Ionicons name="trash-outline" size={24} color={colores.sobreAcento} /><Text style={styles.accionTexto}>Borrar</Text></Pressable>}
    onSwipeableOpen={borrar}>{contenido}</Swipeable>;
}

export default memo(FilaNotificacion);

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', backgroundColor: colores.fondo, borderBottomWidth: 1, borderColor: colores.borde },
  sinLeer: { backgroundColor: colores.superficie },
  abrir: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: espacio.m, paddingVertical: 18, paddingLeft: 20 },
  icono: { padding: 10, backgroundColor: colores.acentoSuave, borderRadius: radio.m },
  textos: { flex: 1, gap: 4, minWidth: 0 },
  titular: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  titulo: { flexShrink: 1, ...tipografia.cuerpo, color: colores.texto, fontFamily: tipografia.cuerpoFuerte.fontFamily },
  destacado: { fontFamily: tipografia.cuerpoFuerte.fontFamily },
  punto: { width: 6, height: 6, borderRadius: 3, backgroundColor: colores.acento },
  detalle: { ...tipografia.apoyo, color: colores.textoSuave },
  borrar: { width: ALTO_TACTIL, minHeight: ALTO_TACTIL, alignItems: 'center', justifyContent: 'center' },
  accion: { width: 88, backgroundColor: colores.peligro, alignItems: 'center', justifyContent: 'center', gap: 6 },
  accionTexto: { ...tipografia.apoyo, color: colores.sobreAcento, fontFamily: tipografia.apoyoFuerte.fontFamily },
});
