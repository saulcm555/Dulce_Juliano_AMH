import { Stack } from 'expo-router';
import { View } from 'react-native';
import { AccesoLocal, useSesion } from '../contexto/AccesoLocal';
import { NegocioProvider } from '../contexto/NegocioContext';
import { RecordatoriosProvider } from '../contexto/RecordatoriosContext';
import EstadoSesion from '../components/EstadoSesion';
import { useFuentes } from '../hooks/useFuentes';
import { colores, tipografia } from '../tema';

export const unstable_settings = { initialRouteName: 'index' };

/** Barra superior de las pantallas que se abren sobre las pestañas. */
const BARRA = {
  headerTintColor: colores.acento,
  headerStyle: { backgroundColor: colores.fondo },
  headerShadowVisible: false,
  headerTitleStyle: { fontFamily: tipografia.seccion.fontFamily, fontSize: tipografia.seccion.fontSize, color: colores.texto },
  contentStyle: { backgroundColor: colores.fondo },
};

export default function Layout() {
  const fuentesListas = useFuentes();
  // El mismo fondo de la app mientras cargan las fuentes: así el texto no cambia de letra a la vista.
  if (!fuentesListas) return <View style={{ flex: 1, backgroundColor: colores.fondo }} />;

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
  const { estado, servidor } = useSesion();
  if (estado === 'cargando' || estado === 'error' || estado === 'error-cierre') return <EstadoSesion />;
  return (
    <Stack id="principal" screenOptions={BARRA}>
      <Stack.Protected guard={estado === 'autenticado'}>
        <Stack.Screen name="index" options={{ title: 'Hoy', headerShown: false }} />
        <Stack.Screen name="notificaciones" options={{ title: 'Notificaciones', headerBackTitle: 'Volver' }} />
        <Stack.Screen name="cuenta" options={{ title: 'Cuenta' }} />
        <Stack.Screen name="ajustes" options={{ title: 'Ajustes' }} />
        <Stack.Screen name="publicaciones" options={{ title: 'Feriados de Ecuador' }} />
        <Stack.Screen name="pedido/[id]" options={{ title: 'Pedido' }} />
      </Stack.Protected>
      <Stack.Protected guard={estado === 'sin-sesion'}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Protected guard={Boolean(servidor)}>
          <Stack.Screen name="registro" options={{ title: 'Crear cuenta' }} />
        </Stack.Protected>
      </Stack.Protected>
    </Stack>
  );
}
