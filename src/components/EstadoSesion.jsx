import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSesion } from '../contexto/AccesoLocal';
import BotonPrincipal from './BotonPrincipal';

export default function EstadoSesion() {
  const { estado, mensaje, validarSesion, cerrarSesion } = useSesion();
  const cargando = estado === 'cargando';
  return (
    <View style={styles.pantalla}>
      {cargando && <ActivityIndicator size="large" color="#8E3B4D" accessibilityLabel="Validando sesión" />}
      <Text style={styles.mensaje} accessibilityRole={cargando ? 'text' : 'alert'}>
        {cargando ? 'Validando tu sesión…' : mensaje}
      </Text>
      {!cargando && <BotonPrincipal texto="Reintentar" alPresionar={() => {
        void (estado === 'error-cierre' ? cerrarSesion() : validarSesion());
      }} />}
      {estado === 'error' && <BotonPrincipal texto="Cerrar sesión" estilo={styles.salir} alPresionar={cerrarSesion} />}
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: '#FDF8F5', padding: 24, justifyContent: 'center' },
  mensaje: { fontSize: 16, color: '#3B2A25', textAlign: 'center', marginVertical: 24 },
  salir: { marginTop: 16 },
});
