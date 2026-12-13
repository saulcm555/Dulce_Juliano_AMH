import React from 'react';
import { beforeEach, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import Ajustes from '../src/screens/AjustesScreen';
import { useSesion } from '../src/contexto/AccesoLocal';
import { useRecordatorios } from '../src/contexto/RecordatoriosContext';
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('../src/contexto/AccesoLocal', () => ({ useSesion: jest.fn() }));
jest.mock('../src/contexto/RecordatoriosContext', () => ({ useRecordatorios: jest.fn() }));
jest.mock('../src/servicios/notificaciones', () => ({ activarAvisosDispositivo: jest.fn() }));
jest.mock('@react-native-vector-icons/ionicons', () => ({ Ionicons: () => null }));
let cambiar;
beforeEach(() => {
 jest.clearAllMocks(); cambiar=jest.fn().mockResolvedValue();
 useSesion.mockReturnValue({usuario:{nombre:'Enny',correo:'enny@example.test'},cerrarSesion:jest.fn()});
 useRecordatorios.mockReturnValue({habilitados:true,cambiarHabilitados:cambiar,dispositivo:{permiso:{granted:true}},error:'',refrescar:jest.fn()});
});
test('separa cuenta, avisos y sesión con edición de perfil y contraseña sin pruebas', async () => {
 await render(<Ajustes />);
 for(const texto of ['Cuenta','Nombre','Enny','Correo electrónico','enny@example.test','Notificaciones','Sesión']) expect(screen.getByText(texto)).toBeTruthy();
 expect(screen.queryByText('Comprobar recepción')).toBeNull();
 expect(screen.getByText('Cambiar contraseña')).toBeTruthy();
 expect(screen.getByText('Editar perfil')).toBeTruthy();
 expect(screen.queryByText('Permitir notificaciones')).toBeNull();
});
test('pausar sigue guardando la preferencia', async () => {
 await render(<Ajustes />);
 await fireEvent.press(screen.getByRole('button',{name:'Pausar recordatorios'}));
 expect(cambiar).toHaveBeenCalledWith(false);
});
