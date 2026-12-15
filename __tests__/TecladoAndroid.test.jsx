import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { AppState, Keyboard, Platform } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import InputTexto from '../src/components/InputTexto';
import ConfigurarServidor from '../src/screens/ConfigurarServidor';

const mockEntrada = { focus: jest.fn(), blur: jest.fn() };
jest.mock('react-native/Libraries/Components/TextInput/TextInput', () => {
  const React = require('react');
  const Entrada = ({ ref, ...props }) => {
    React.useImperativeHandle(ref, () => mockEntrada);
    return React.createElement('TextInput', props);
  };
  return { __esModule: true, default: Entrada };
});

const sistema = Platform.OS;
const etiqueta = 'IP o dirección del servidor';
beforeEach(() => {
  Platform.OS = 'android';
  jest.clearAllMocks();
});
afterEach(() => {
  Platform.OS = sistema;
  jest.restoreAllMocks();
});

async function enfocar() {
  const vista = await render(<InputTexto etiquetaAccesible={etiqueta} valor="10.0." alCambiar={jest.fn()} placeholder="IP" />);
  const campo = vista.getByLabelText(etiqueta);
  await fireEvent(campo, 'focus');
  return { campo, vista };
}

test('Atrás y pasar a segundo plano liberan el foco sin borrar el texto', async () => {
  const soltarTeclado = jest.fn();
  const soltarApp = jest.fn();
  const teclado = jest.spyOn(Keyboard, 'addListener').mockReturnValue({ remove: soltarTeclado });
  const app = jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: soltarApp });
  const { campo } = await enfocar();
  const ocultar = teclado.mock.calls.find(([evento]) => evento === 'keyboardDidHide')[1];
  const cambiarEstado = app.mock.calls.find(([evento]) => evento === 'change')[1];
  await act(async () => cambiarEstado('active'));
  expect(mockEntrada.blur).not.toHaveBeenCalled();
  await act(async () => ocultar());
  expect(mockEntrada.blur).toHaveBeenCalledTimes(1);
  await fireEvent(campo, 'blur');
  expect(soltarTeclado).toHaveBeenCalledTimes(1);
  expect(soltarApp).toHaveBeenCalledTimes(1);
  await fireEvent(campo, 'focus');
  await act(async () => app.mock.calls.at(-1)[1]('background'));
  expect(mockEntrada.blur).toHaveBeenCalledTimes(2);
  expect(campo.props.value).toBe('10.0.');
});

test('un toque con el teclado oculto recupera el foco, mover el cursor con el teclado abierto no lo interrumpe', async () => {
  const visible = jest.spyOn(Keyboard, 'isVisible').mockReturnValue(true);
  const { campo } = await enfocar();
  await fireEvent.press(campo);
  expect(mockEntrada.blur).not.toHaveBeenCalled();
  visible.mockReturnValue(false);
  await fireEvent.press(campo);
  expect(mockEntrada.blur).toHaveBeenCalledTimes(1);
  expect(mockEntrada.focus).toHaveBeenCalledTimes(1);
});

test('tras un error se puede volver a escribir y enviar la IP corregida', async () => {
  const conectar = jest.fn().mockRejectedValueOnce(new Error('Servidor no disponible')).mockResolvedValueOnce(undefined);
  const volver = jest.fn();
  const vista = await render(<ConfigurarServidor servidor="" conectar={conectar} volver={volver} />);
  const campo = vista.getByLabelText(etiqueta);
  await fireEvent.changeText(campo, '10.0.2.2:3099');
  await fireEvent.press(vista.getByText('Probar y guardar'));
  expect(await vista.findByText('Servidor no disponible')).toBeTruthy();
  expect(campo.props.editable).toBe(true);
  await fireEvent(campo, 'focus');
  await fireEvent.changeText(campo, '10.0.2.2:3000');
  expect(vista.queryByText('Servidor no disponible')).toBeNull();
  await fireEvent.press(vista.getByText('Probar y guardar'));
  expect(conectar).toHaveBeenLastCalledWith('10.0.2.2:3000');
  expect(volver).toHaveBeenCalledTimes(1);
});
