import { createContext, useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import LoginScreens from '../screens/LoginScreens';
import { eliminarSesion, guardarSesion, obtenerSesion } from '../servicios/almacenamientoLocal';
import { configurarPresentacionNotificaciones } from '../servicios/notificaciones';

export const CierreSesionContext = createContext(/** @type {(() => void) | undefined} */ (undefined));

/** @param {{ children: import('react').ReactNode }} props */
export function AccesoLocal({ children }) {
  const [usuarioAutenticado, setUsuarioAutenticado] = useState(null);

  useEffect(() => {
    configurarPresentacionNotificaciones();
    obtenerSesion()
      .then((sesion) => setUsuarioAutenticado(sesion ?? false))
      .catch((error) => {
        console.error('No se pudo cargar la sesión local:', error);
        Alert.alert('Error', 'No se pudo recuperar la sesión guardada.');
        setUsuarioAutenticado(false);
      });
  }, []);

  const iniciarSesion = async (usuario) => {
    try {
      await guardarSesion(usuario);
      setUsuarioAutenticado(usuario);
    } catch (error) {
      console.error('No se pudo guardar la sesión local:', error);
      Alert.alert('Error', 'No se pudo guardar la sesión en el dispositivo.');
    }
  };

  const cerrarSesion = async () => {
    try {
      await eliminarSesion();
      setUsuarioAutenticado(false);
    } catch (error) {
      console.error('No se pudo eliminar la sesión local:', error);
      Alert.alert('Error', 'No se pudo cerrar la sesión en el dispositivo.');
    }
  };

  if (usuarioAutenticado === null) return <View style={styles.cargando} />;
  if (!usuarioAutenticado) return <LoginScreens onLogin={iniciarSesion} />;

  return <CierreSesionContext.Provider value={cerrarSesion}>{children}</CierreSesionContext.Provider>;
}

const styles = StyleSheet.create({
  cargando: { flex: 1, backgroundColor: '#FDF8F5' },
});
