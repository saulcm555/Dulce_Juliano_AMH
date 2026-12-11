import { router } from 'expo-router';
import { useCallback, useContext, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import MenuInferior from './src/components/MenuInferior';
import RegistroPedido from './src/components/RegistroPedido';
import Titulo from './src/components/Titulo';
import { SolicitudesProvider } from './src/contexto/SolicitudesContext';
import { CierreSesionContext, useSesion } from './src/contexto/AccesoLocal';
import ClientesScreen from './src/screens/admin/ClientesScreen';
import FinanzasScreen from './src/screens/admin/FinanzasScreen';
import InicioScreens from './src/screens/admin/InicioScreens';
import PedidosScreens from './src/screens/admin/PedidosScreens';
import SolicitudesScreen from './src/screens/admin/SolicitudesScreen';
import NotificacionesPush from './src/screens/NotificacionesPush';

export default function App() {
  const cerrarSesion = useContext(CierreSesionContext);
  const { usuario } = useSesion();
  const [pantallaActual, setPantallaActual] = useState('Hoy');
  const [registroAbierto, setRegistroAbierto] = useState(false);
  const pantallaNueva = pantallaActual === 'Clientes' || pantallaActual === 'Finanzas';

  const abrirRegistro = () => setRegistroAbierto(true);
  const abrirPedido = useCallback((/** @type {{ id: number }} */ pedido) => router.push(`/pedido/${pedido.id}`), []);

  let pantalla;
  if (pantallaActual === 'Hoy') {
    pantalla = (
      <InicioScreens
        nombre={usuario.nombre}
        irAPedidos={() => setPantallaActual('Pedidos')}
        alRegistrarPedido={abrirRegistro}
        alAbrirPedido={abrirPedido}
        alCerrarSesion={cerrarSesion}
      />
    );
  } else if (pantallaActual === 'Pedidos') {
    pantalla = (
      <PedidosScreens alRegistrarPedido={abrirRegistro} alAbrirPedido={abrirPedido} alCerrarSesion={cerrarSesion} />
    );
  } else if (pantallaActual === 'Clientes') {
    pantalla = <ClientesScreen alCerrarSesion={cerrarSesion} alRegistrarPedido={abrirRegistro} />;
  } else if (pantallaActual === 'Finanzas') {
    pantalla = (
      <FinanzasScreen alCerrarSesion={cerrarSesion} irAPedidos={() => setPantallaActual('Pedidos')} />
    );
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
          {registroAbierto && <RegistroPedido alCerrar={() => setRegistroAbierto(false)} />}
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
});
