import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSesion } from '../contexto/AccesoLocal';
import { colores, espacio, tipografia } from '../tema';
import Boton from './Boton';

export default function EstadoSesion() {
  const { estado, mensaje, validarSesion, cerrarSesion, servidor, configurarServidor } = useSesion();
  const cargando = estado === 'cargando';
  return (
    <View style={styles.pantalla}>
      {cargando && <ActivityIndicator size="large" color={colores.acento} accessibilityLabel="Validando sesión" />}
      <Text style={styles.mensaje} accessibilityRole={cargando ? 'text' : 'alert'}>
        {cargando ? 'Validando tu sesión…' : mensaje}
      </Text>
      {estado === 'error' && configurarServidor && servidor ? (
        <Text style={styles.mensaje}>Para cambiar de servidor, cierra la sesión y pulsa «Cambiar servidor» en el inicio de sesión.</Text>
      ) : null}
      {!cargando && <Boton texto="Reintentar" icono="refresh" alPresionar={() => {
        void (estado === 'error-cierre' ? cerrarSesion() : validarSesion());
      }} />}
      {estado === 'error' && <Boton texto="Cerrar sesión" variante="secundario" alPresionar={cerrarSesion} />}
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo, padding: espacio.xl, justifyContent: 'center', gap: espacio.l },
  mensaje: { ...tipografia.cuerpo, color: colores.texto, textAlign: 'center' },
});
