import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MenuInferior from './src/components/MenuInferior';
import NuevoPedidoModal from './src/components/NuevoPedidoModal';
import Titulo from './src/components/Titulo';
import InicioScreens from './src/screens/admin/InicioScreens';
import LoginScreens from './src/screens/LoginScreens';
import PedidosScreens from './src/screens/admin/PedidosScreens';

export default function App() {
  const [usuarioAutenticado, setUsuarioAutenticado] = useState(false);
  const [pantallaActual, setPantallaActual] = useState('Hoy');
  const [registroAbierto, setRegistroAbierto] = useState(false);

  if (!usuarioAutenticado) {
    return <LoginScreens onLogin={() => setUsuarioAutenticado(true)} />;
  }

  let pantalla;
  if (pantallaActual === 'Hoy') {
    pantalla = (
      <InicioScreens
        irAPedidos={() => setPantallaActual('Pedidos')}
        alRegistrarPedido={() => setRegistroAbierto(true)}
      />
    );
  } else if (pantallaActual === 'Pedidos') {
    pantalla = <PedidosScreens alRegistrarPedido={() => setRegistroAbierto(true)} />;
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
      {registroAbierto && <NuevoPedidoModal alCerrar={() => setRegistroAbierto(false)} />}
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
});
