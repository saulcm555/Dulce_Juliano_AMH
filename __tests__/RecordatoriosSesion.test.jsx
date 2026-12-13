import React from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';
import { beforeEach, expect, jest, test } from '@jest/globals';
import { useSesion } from '../src/contexto/AccesoLocal';
import { RecordatoriosProvider } from '../src/contexto/RecordatoriosContext';
import { useConsulta } from '../src/hooks/useConsulta';
import { useBandejaNotificaciones } from '../src/hooks/useBandejaNotificaciones';

jest.mock('../src/contexto/AccesoLocal', () => ({ useSesion: jest.fn() }));
jest.mock('../src/hooks/useConsulta', () => ({ useConsulta: jest.fn() }));
jest.mock('../src/hooks/useBandejaNotificaciones', () => ({ useBandejaNotificaciones: jest.fn() }));
jest.mock('../src/servicios/pedidos', () => ({ listarPedidos: jest.fn(), ESTADOS_ACTIVOS: [] }));
jest.mock('../src/servicios/notificaciones', () => ({ sincronizarRecordatorios: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('expo-notifications', () => ({ getLastNotificationResponse: () => null, addNotificationResponseReceivedListener: () => ({ remove: jest.fn() }) }));
beforeEach(() => {
 jest.clearAllMocks();
 useConsulta.mockReturnValue({ datos: null, reintentar: jest.fn() });
 useBandejaNotificaciones.mockReturnValue({ borradas: {}, marcarLeidas: jest.fn(), cargando: true });
});
const vista = () => <RecordatoriosProvider><Text>Pantalla privada</Text></RecordatoriosProvider>;
test('no monta consultas ni pantallas privadas si la sesión aún dice autenticado pero el perfil es null', async () => {
 useSesion.mockReturnValue({ estado: 'autenticado', usuario: null });
 const resultado = await render(vista());
 expect(resultado.queryByText('Pantalla privada')).toBeNull();
 expect(useConsulta).not.toHaveBeenCalled();
});
test('desmonta los recordatorios cuando desaparece el usuario durante la limpieza de sesión', async () => {
 useSesion.mockReturnValue({ estado: 'autenticado', usuario: { id: 1 } });
 const resultado = await render(vista());
 expect(resultado.getByText('Pantalla privada')).toBeTruthy();
 expect(useBandejaNotificaciones).toHaveBeenCalledWith(1, null, expect.any(Number), 0);
 useSesion.mockReturnValue({ estado: 'autenticado', usuario: null });
 await resultado.rerender(vista());
 expect(resultado.queryByText('Pantalla privada')).toBeNull();
 useSesion.mockReturnValue({ estado: 'sin-sesion', usuario: null });
 await resultado.rerender(vista());
 expect(resultado.getByText('Pantalla privada')).toBeTruthy();
});
