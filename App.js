import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import MenuInferior from './src/components/MenuInferior';
import NuevoPedidoModal from './src/components/NuevoPedidoModal';
import Titulo from './src/components/Titulo';
import { SolicitudesProvider } from './src/contexto/SolicitudesContext';
import { eliminarSesion, guardarSesion, obtenerSesion } from './src/servicios/almacenamientoLocal';
import ClientesScreen from './src/screens/admin/ClientesScreen';
import FinanzasScreen from './src/screens/admin/FinanzasScreen';
import InicioScreens from './src/screens/admin/InicioScreens';
import LoginScreens from './src/screens/LoginScreens';
import PedidosScreens from './src/screens/admin/PedidosScreens';
import SolicitudesScreen from './src/screens/admin/SolicitudesScreen';
import NotificacionesPush from './src/screens/NotificacionesPush';
import { configurarPresentacionNotificaciones } from './src/servicios/notificaciones';

export default function App() {
  const [usuarioAutenticado, setUsuarioAutenticado] = useState(null);
  const [pantallaActual, setPantallaActual] = useState('Hoy');
  const [registroAbierto, setRegistroAbierto] = useState(false);
  const pantallaNueva = pantallaActual === 'Clientes' || pantallaActual === 'Finanzas';

  useEffect(() => {
    configurarPresentacionNotificaciones();

    const cargarSesion = async () => {
      try {
        const sesion = await obtenerSesion();
        setUsuarioAutenticado(sesion ?? false);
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

  const cerrarSesion = async () => {
    try {
      await eliminarSesion();
      setRegistroAbierto(false);
      setPantallaActual('Hoy');
      setUsuarioAutenticado(false);
    } catch (error) {
      console.error('No se pudo eliminar la sesión local:', error);
      Alert.alert('Error', 'No se pudo cerrar la sesión en el dispositivo.');
    }
  };

  if (usuarioAutenticado === null) {
    return <View style={styles.cargando} />;
  }

  if (!usuarioAutenticado) {
    return <LoginScreens onLogin={iniciarSesion} />;
  }

  const abrirRegistro = () => setRegistroAbierto(true);

  let pantalla;
  if (pantallaActual === 'Hoy') {
    pantalla = (
      <InicioScreens
        irAPedidos={() => setPantallaActual('Pedidos')}
        alRegistrarPedido={abrirRegistro}
        alCerrarSesion={cerrarSesion}
      />
    );
  } else if (pantallaActual === 'Pedidos') {
    pantalla = <PedidosScreens alRegistrarPedido={abrirRegistro} alCerrarSesion={cerrarSesion} />;
  } else if (pantallaActual === 'Clientes') {
    pantalla = <ClientesScreen alCerrarSesion={cerrarSesion} />;
  } else if (pantallaActual === 'Finanzas') {
    pantalla = <FinanzasScreen alCerrarSesion={cerrarSesion} />;
  } else if (pantallaActual === 'Solicitudes') {
    pantalla = <SolicitudesScreen alCerrarSesion={cerrarSesion} />;
  } else if (pantallaActual === 'Notificaciones') {
    pantalla = <NotificacionesPush />;
  } else {
    pantalla = (
      <View style={styles.pendiente}>
        <Titulo texto={pantallaActual} subtitulo="Próximamente" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <SolicitudesProvider>
        <View style={[styles.contenedor, pantallaNueva && styles.contenedorCrema]}>
          <View style={styles.pantalla}>{pantalla}</View>
          <MenuInferior
            pantallaActual={pantallaActual}
            setPantallaActual={setPantallaActual}
            compacto={pantallaNueva}
          />
          {registroAbierto && <NuevoPedidoModal alCerrar={() => setRegistroAbierto(false)} />}
        </View>
      </SolicitudesProvider>
    </SafeAreaProvider>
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
  contenedorCrema: {
    backgroundColor: '#FFF9F1',
    paddingTop: 0,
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
