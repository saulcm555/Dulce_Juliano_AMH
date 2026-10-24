import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import MenuInferior from './src/components/MenuInferior';
import Titulo from './src/components/Titulo';
import { guardarSesion, obtenerSesion } from './src/servicios/almacenamientoLocal';
import InicioScreens from './src/screens/admin/InicioScreens';
import LoginScreens from './src/screens/LoginScreens';
import PedidosScreens from './src/screens/admin/PedidosScreens';

export default function App() {
  const [usuarioAutenticado, setUsuarioAutenticado] = useState(null);
  const [pantallaActual, setPantallaActual] = useState('Hoy');

  useEffect(() => {
    const cargarSesion = async () => {
      try {
        const sesion = await obtenerSesion();
        setUsuarioAutenticado(sesion);
      } catch (error) {
        console.error('No se pudo cargar la sesión local:', error);
        Alert.alert('Error', 'No se pudo recuperar la sesión guardada.');
        setUsuarioAutenticado(false);
      }
    };

    cargarSesion();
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

  if (usuarioAutenticado === null) {
    return <View style={styles.cargando} />;
  }

  if (!usuarioAutenticado) {
    return <LoginScreens onLogin={iniciarSesion} />;
  }

  let pantalla;
  if (pantallaActual === 'Hoy') {
    pantalla = <InicioScreens irAPedidos={() => setPantallaActual('Pedidos')} />;
  } else if (pantallaActual === 'Pedidos') {
    pantalla = <PedidosScreens />;
  } else {
    pantalla = (
      <View style={styles.pendiente}>
        <Titulo texto={pantallaActual} subtitulo="Próximamente" />
      </View>
    );
  }

  return (
    <View style={styles.contenedor}>
      <View style={styles.pantalla}>{pantalla}</View>
      <MenuInferior pantallaActual={pantallaActual} setPantallaActual={setPantallaActual} />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: '#FDF8F5',
    paddingTop: 48,
  },
  pantalla: {
    flex: 1,
  },
  pendiente: {
    flex: 1,
    padding: 16,
  },
  cargando: {
    flex: 1,
    backgroundColor: '#FDF8F5',
  },
});
