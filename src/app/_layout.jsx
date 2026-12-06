import { Stack } from 'expo-router';
import { AccesoLocal, useSesion } from '../contexto/AccesoLocal';
import EstadoSesion from '../components/EstadoSesion';

export const unstable_settings = { initialRouteName: 'index' };

export default function Layout() {
  return (
    <AccesoLocal>
      <Navegacion />
    </AccesoLocal>
  );
}

export function Navegacion() {
  const { estado } = useSesion();
  if (estado === 'cargando' || estado === 'error' || estado === 'error-cierre') return <EstadoSesion />;
  return (
    <Stack
      id="principal"
      screenOptions={{ headerTintColor: '#8E3B4D', headerStyle: { backgroundColor: '#FDF8F5' } }}
    >
      <Stack.Protected guard={estado === 'autenticado'}>
        <Stack.Screen name="index" options={{ title: 'Hoy', headerShown: false }} />
        <Stack.Screen name="publicaciones" options={{ title: 'Guía de pedidos' }} />
      </Stack.Protected>
      <Stack.Protected guard={estado === 'sin-sesion'}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}
