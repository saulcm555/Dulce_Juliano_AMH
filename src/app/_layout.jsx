import { Stack } from 'expo-router';
import { AccesoLocal, useSesion } from '../contexto/AccesoLocal';
import { NegocioProvider } from '../contexto/NegocioContext';
import { RecordatoriosProvider } from '../contexto/RecordatoriosContext';
import EstadoSesion from '../components/EstadoSesion';

export const unstable_settings = { initialRouteName: 'index' };

export default function Layout() {
  return (
    <AccesoLocal>
      {/* Aquí y no en App.js: las rutas privadas (Hoy y el detalle de un pedido) comparten las consultas. */}
      <NegocioProvider>
        <RecordatoriosProvider><Navegacion /></RecordatoriosProvider>
      </NegocioProvider>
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
        <Stack.Screen name="publicaciones" options={{ title: 'Feriados de Ecuador' }} />
        <Stack.Screen name="pedido/[id]" options={{ title: 'Pedido' }} />
      </Stack.Protected>
      <Stack.Protected guard={estado === 'sin-sesion'}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}
