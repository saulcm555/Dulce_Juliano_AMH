import React from 'react';
import { expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { useRecordatorios } from '../src/contexto/RecordatoriosContext';
import Encabezado from '../src/components/Encabezado';
jest.mock('../src/contexto/RecordatoriosContext', () => ({ useRecordatorios: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@react-native-vector-icons/ionicons', () => ({ Ionicons: () => null }));
test('la campana muestra un punto solo si hay avisos sin leer', async () => {
 useRecordatorios.mockReturnValue({ bandeja: { avisos: [{ leida: false }] } });
 const vista = await render(<Encabezado titulo="Hoy" alCerrarSesion={jest.fn()} />);
 expect(screen.getByTestId('punto-notificaciones')).toBeTruthy();
 useRecordatorios.mockReturnValue({ bandeja: { avisos: [{ leida: true }] } });
 await vista.rerender(<Encabezado titulo="Hoy" alCerrarSesion={jest.fn()} />);
 expect(screen.queryByTestId('punto-notificaciones')).toBeNull();
});
