import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MenuInferior from './src/components/MenuInferior';
import Titulo from './src/components/Titulo';
import ClientesScreen from './src/screens/admin/ClientesScreen';
import FinanzasScreen from './src/screens/admin/FinanzasScreen';
import InicioScreens from './src/screens/admin/InicioScreens';
import LoginScreens from './src/screens/LoginScreens';
import PedidosScreens from './src/screens/admin/PedidosScreens';

export default function App() {
  const [usuarioAutenticado, setUsuarioAutenticado] = useState(false);
  const [pantallaActual, setPantallaActual] = useState('Hoy');

  if (!usuarioAutenticado) {
    return <LoginScreens onLogin={() => setUsuarioAutenticado(true)} />;
  }

  let pantalla;
  if (pantallaActual === 'Hoy') {
    pantalla = <InicioScreens irAPedidos={() => setPantallaActual('Pedidos')} />;
  } else if (pantallaActual === 'Pedidos') {
    pantalla = <PedidosScreens />;
  } else if (pantallaActual === 'Clientes') {
    pantalla = <ClientesScreen />;
  } else if (pantallaActual === 'Finanzas') {
    pantalla = <FinanzasScreen />;
  } else {
    pantalla = (
      <View style={styles.pendiente}>
        <Titulo texto={pantallaActual} subtitulo="Próximamente" />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.contenedor,
        (pantallaActual === 'Clientes' || pantallaActual === 'Finanzas') && styles.contenedorCrema,
      ]}
    >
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
  contenedorCrema: {
    backgroundColor: '#FFF9F1',
  },
  pendiente: {
    flex: 1,
    padding: 16,
  },
});
