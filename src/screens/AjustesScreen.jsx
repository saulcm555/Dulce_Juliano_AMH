import { useState } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Boton from '../components/Boton';
import { useSesion } from '../contexto/AccesoLocal';
import { useRecordatorios } from '../contexto/RecordatoriosContext';
import { activarAvisosDispositivo } from '../servicios/notificaciones';
import { colores, contenidoPantalla, espacio, tipografia } from '../tema';

export default function Ajustes() {
 const { usuario, cerrarSesion } = useSesion();
 const { habilitados, cambiarHabilitados, dispositivo, error, refrescar } = useRecordatorios();
 const [ocupado, setOcupado] = useState(false);
 const [fallo, setFallo] = useState('');
 const ejecutar = async (accion) => {
  setOcupado(true); setFallo('');
  try { await accion(); refrescar(); }
  catch { setFallo('No se pudo completar la acción. Inténtalo de nuevo.'); }
  finally { setOcupado(false); }
 };
 const salir = () => {
  if (Platform.OS === 'web') { void cerrarSesion(); return; }
  Alert.alert('Cerrar sesión', '¿Quieres salir de tu cuenta en este dispositivo?', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Cerrar sesión', style: 'destructive', onPress: () => { void cerrarSesion(); } }]);
 };
 const permitido = dispositivo.permiso?.granted || dispositivo.permiso?.status === 'granted';
 return <ScrollView contentContainerStyle={styles.contenido}>
  <Text accessibilityRole="header" style={styles.encabezado}>Ajustes</Text>
  <View style={styles.seccion}>
   <Text accessibilityRole="header" style={styles.titulo}>Cuenta</Text>
   <Text style={styles.texto}>{usuario?.nombre}</Text><Text style={styles.suave}>{usuario?.correo}</Text>
  </View>
  <View style={styles.seccion}>
   <Text accessibilityRole="header" style={styles.titulo}>Notificaciones</Text>
   <Text style={styles.texto}>{habilitados === false ? 'Recordatorios pausados' : permitido ? 'Avisos permitidos' : 'Avisos sin permiso del dispositivo'}</Text>
   {Platform.OS !== 'web' && <>
    <Boton texto="Activar avisos" variante="secundario" deshabilitado={ocupado} alPresionar={() => { void ejecutar(async () => { if (!await activarAvisosDispositivo()) { setFallo('Permite las notificaciones en los ajustes del dispositivo.'); return; } await cambiarHabilitados(true); }); }} />
    <Boton texto="Abrir ajustes del dispositivo" variante="texto" deshabilitado={ocupado} alPresionar={() => { void ejecutar(() => Linking.openSettings()); }} />
    <Boton texto={habilitados ? 'Pausar recordatorios' : 'Reanudar recordatorios'} variante="texto" deshabilitado={ocupado} alPresionar={() => { void ejecutar(() => cambiarHabilitados(!habilitados)); }} />
   </>}
   {!!(fallo || error) && <Text style={styles.error} accessibilityRole="alert">{fallo || error}</Text>}
   <Boton texto="Actualizar avisos" variante="texto" alPresionar={refrescar} />
  </View>
  <Boton texto="Cerrar sesión" variante="peligro" alPresionar={salir} />
 </ScrollView>;
}
const styles = StyleSheet.create({ encabezado: { ...tipografia.titular, color: colores.texto }, contenido: { ...contenidoPantalla, paddingVertical: espacio.xl, gap: espacio.xl }, seccion: { gap: espacio.m, paddingBottom: espacio.xl, borderBottomWidth: 1, borderColor: colores.borde }, titulo: { ...tipografia.seccion, color: colores.texto }, texto: { ...tipografia.cuerpo, color: colores.texto }, suave: { ...tipografia.apoyo, color: colores.textoSuave }, error: { ...tipografia.apoyo, color: colores.peligro } });
