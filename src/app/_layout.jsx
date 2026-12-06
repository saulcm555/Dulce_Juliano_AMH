import { Stack } from 'expo-router';
import { AccesoLocal } from '../contexto/AccesoLocal';

export const unstable_settings = { initialRouteName: 'index' };

export default function Layout() {
  return (
    <AccesoLocal>
      <Stack
        id="principal"
        screenOptions={{ headerTintColor: '#8E3B4D', headerStyle: { backgroundColor: '#FDF8F5' } }}
      >
        <Stack.Screen name="index" options={{ title: 'Hoy', headerShown: false }} />
        <Stack.Screen name="publicaciones" options={{ title: 'Guía de pedidos' }} />
      </Stack>
    </AccesoLocal>
  );
}
