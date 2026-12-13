import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useContext, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import MenuInferior, { validarPestana } from './src/components/MenuInferior';
import RegistroPedido from './src/components/RegistroPedido';
import { CierreSesionContext, useSesion } from './src/contexto/AccesoLocal';
import ClientesScreen from './src/screens/admin/ClientesScreen';
import FinanzasScreen from './src/screens/admin/FinanzasScreen';
import InicioScreens from './src/screens/admin/InicioScreens';
import PedidosScreens from './src/screens/admin/PedidosScreens';
import AjustesScreen from './src/screens/AjustesScreen';
import { colores } from './src/tema';

export default function App() {
  const cerrarSesion = useContext(CierreSesionContext);
  const { usuario } = useSesion();
  const { tab } = useLocalSearchParams();
  const pantallaActual = validarPestana(tab);
  const setPantallaActual = (pantalla) => router.setParams({ tab: pantalla });
  const [registroAbierto, setRegistroAbierto] = useState(false);

  const abrirRegistro = () => setRegistroAbierto(true);
  const abrirPedido = useCallback((/** @type {{ id: number }} */ pedido) => router.push(`/pedido/${pedido.id}`), []);

  let pantalla;
  if (pantallaActual === 'Hoy') {
    pantalla = (
      <InicioScreens
        nombre={usuario.nombre}
        irAPedidos={() => setPantallaActual('Pedidos')}
        alAbrirPedido={abrirPedido}
        alCerrarSesion={cerrarSesion}
      />
    );
  } else if (pantallaActual === 'Pedidos') {
    pantalla = (
      <PedidosScreens alRegistrarPedido={abrirRegistro} alAbrirPedido={abrirPedido} alCerrarSesion={cerrarSesion} />
    );
  } else if (pantallaActual === 'Clientes') {
    pantalla = <ClientesScreen alCerrarSesion={cerrarSesion} />;
  } else if (pantallaActual === 'Finanzas') {
    pantalla = (
      <FinanzasScreen alCerrarSesion={cerrarSesion} irAPedidos={() => setPantallaActual('Pedidos')} />
    );
  } else {
    pantalla = <AjustesScreen />;
  }

  return (
    <SafeAreaProvider>
      <View style={styles.contenedor}>
        <SafeAreaView edges={['top', 'left', 'right']} style={styles.pantalla}>{pantalla}</SafeAreaView>
        <MenuInferior pantallaActual={pantallaActual} setPantallaActual={setPantallaActual} />
        {registroAbierto && <RegistroPedido alCerrar={() => setRegistroAbierto(false)} />}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: colores.fondo,
  },
  pantalla: {
    flex: 1,
  },
});
