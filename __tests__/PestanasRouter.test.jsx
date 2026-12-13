import { expect, jest, test } from '@jest/globals';
import { fireEvent, renderRouter, screen, testRouter } from 'expo-router/testing-library';
import App from '../App';

jest.mock('../src/contexto/AccesoLocal', () => ({
  useSesion: () => ({ usuario: { id: 1, nombre: 'Ana' } }),
  CierreSesionContext: require('react').createContext(undefined),
}));
jest.mock('../src/screens/admin/InicioScreens', () => () => null);
jest.mock('../src/screens/admin/FinanzasScreen', () => () => null);
jest.mock('../src/screens/admin/ClientesScreen', () => () => null);
jest.mock('../src/screens/admin/PedidosScreens', () => () => null);
jest.mock('../src/screens/AjustesScreen', () => () => null);
jest.mock('../src/components/RegistroPedido', () => () => null);

test('la barra lee y actualiza la ruta y conserva la pestaña al volver del detalle', async () => {
  await renderRouter({ index: App, 'pedido/[id]': () => null }, { initialUrl: '/?tab=Clientes' });
  expect(screen.getByRole('tab', { name: 'Clientes', selected: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole('tab', { name: 'Pedidos' }));
  expect(screen).toHavePathnameWithParams('/?tab=Pedidos');
  await testRouter.push('/pedido/1');
  await testRouter.back();
  expect(screen.getByRole('tab', { name: 'Pedidos', selected: true })).toBeTruthy();
});
