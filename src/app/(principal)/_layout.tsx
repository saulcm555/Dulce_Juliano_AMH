import { Tabs } from 'expo-router';

import { colores } from '@nucleo/tema';

export default function LayoutPrincipal() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colores.primario }}>
      <Tabs.Screen name="pedidos" options={{ title: 'Pedidos' }} />
      <Tabs.Screen name="clientes" options={{ title: 'Clientes' }} />
      <Tabs.Screen name="finanzas" options={{ title: 'Finanzas' }} />
    </Tabs>
  );
}
