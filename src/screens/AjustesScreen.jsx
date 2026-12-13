import { router } from 'expo-router';
import { useState } from 'react';
import { Ionicons } from '@react-native-vector-icons/ionicons';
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
    setOcupado(true);
    setFallo('');
    try { await accion(); refrescar(); }
    catch (error) { setFallo(error instanceof Error ? error.message : 'No se pudo completar la acción.'); }
    finally { setOcupado(false); }
  };
  const salir = () => {
    if (Platform.OS === 'web') { void cerrarSesion(); return; }
    Alert.alert('Cerrar sesión', '¿Quieres salir de tu cuenta en este dispositivo?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: () => { void cerrarSesion(); } },
    ]);
  };
  const permitido = dispositivo.permiso?.granted || dispositivo.permiso?.status === 'granted';
  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <Text accessibilityRole="header" style={styles.encabezado}>Ajustes</Text>
      <View style={styles.seccion}>
        <Text accessibilityRole="header" style={styles.titulo}>Cuenta</Text>
        <Dato icono="person-outline" etiqueta="Nombre" valor={usuario?.nombre} />
        <Dato icono="mail-outline" etiqueta="Correo electrónico" valor={usuario?.correo} />
        <Dato icono="people-outline" etiqueta="Permisos" valor={usuario?.rol === 'admin' ? 'Administración' : 'Personal'} />
        <Boton texto="Editar perfil" icono="create-outline" variante="texto" estilo={styles.accion} alPresionar={() => router.push('/cuenta')} />
        <Boton texto="Cambiar contraseña" icono="lock-closed-outline" variante="texto" estilo={styles.accion} alPresionar={() => router.push('/cuenta?modo=clave')} />
      </View>
      <View style={styles.seccion}>
        <Text accessibilityRole="header" style={styles.titulo}>Notificaciones</Text>
        <Dato icono="notifications-outline" etiqueta="Recordatorios de entrega" valor={habilitados === null ? 'Cargando…' : habilitados ? 'Activados' : 'Pausados'} />
        {Platform.OS !== 'web' && <>
          {!permitido && <Boton texto="Permitir notificaciones" icono="notifications-outline" variante="secundario" deshabilitado={ocupado || habilitados === null} alPresionar={() => {
            void ejecutar(async () => {
              if (!await activarAvisosDispositivo()) { setFallo('Permite las notificaciones en los ajustes del dispositivo.'); return; }
              await cambiarHabilitados(true);
            });
          }} />}
          <Boton texto={habilitados ? 'Pausar recordatorios' : 'Reanudar recordatorios'} icono={habilitados ? 'pause-outline' : 'play-outline'} variante="texto" deshabilitado={ocupado || habilitados === null} estilo={styles.accion} alPresionar={() => { void ejecutar(() => cambiarHabilitados(!habilitados)); }} />
          <Boton texto="Permisos y sonido" icono="options-outline" variante="texto" deshabilitado={ocupado} estilo={styles.accion} alPresionar={() => { void ejecutar(() => Linking.openSettings()); }} />
        </>}
        {!!(fallo || error) && <Text style={styles.error} accessibilityRole="alert">{fallo || error}</Text>}
      </View>
      <View style={styles.sesion}>
        <Text accessibilityRole="header" style={styles.titulo}>Sesión</Text>
        <Boton texto="Cerrar sesión" icono="log-out-outline" variante="peligro" estilo={styles.accion} alPresionar={salir} />
      </View>
    </ScrollView>
  );
}

/** @param {{ icono: import('react').ComponentProps<typeof Ionicons>['name'], etiqueta: string, valor?: string }} props */
function Dato({ icono, etiqueta, valor }) {
  return <View style={styles.dato}>
    <Ionicons name={icono} size={22} color={colores.textoSuave} accessible={false} aria-hidden />
    <View style={styles.textos}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <Text style={styles.valor} selectable>{valor ?? '—'}</Text>
    </View>
  </View>;
}
const styles = StyleSheet.create({
  contenido: { ...contenidoPantalla, paddingVertical: espacio.xl, gap: espacio.xxl },
  encabezado: { ...tipografia.titular, color: colores.texto },
  seccion: { gap: espacio.l, paddingBottom: espacio.xl, borderBottomWidth: 1, borderColor: colores.borde },
  titulo: { ...tipografia.seccion, color: colores.texto },
  dato: { flexDirection: 'row', alignItems: 'center', gap: espacio.l, paddingVertical: espacio.xs },
  textos: { flex: 1, minWidth: 0, gap: espacio.xs },
  etiqueta: { ...tipografia.apoyo, color: colores.textoSuave },
  valor: { ...tipografia.cuerpo, color: colores.texto },
  accion: { justifyContent: 'flex-start', paddingHorizontal: 0 },
  sesion: { gap: espacio.m },
  error: { ...tipografia.apoyo, color: colores.peligro },
});
