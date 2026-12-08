import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { ImageManipulator } from 'expo-image-manipulator';
import { COMPRESION, medidasReducidas, prepararImagen } from '../src/servicios/imagenes';

jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: { manipulate: jest.fn() },
}));

/** Contexto simulado de ImageManipulator que registra las llamadas. */
function contextoSimulado(resultado = { uri: 'file:///reducida.jpg', width: 1600, height: 1200 }) {
  const guardar = jest.fn(async () => resultado);
  const contexto = {
    resize: jest.fn(() => contexto),
    renderAsync: jest.fn(async () => ({ saveAsync: guardar })),
  };
  return { contexto, guardar };
}

beforeEach(() => jest.clearAllMocks());

describe('medidasReducidas', () => {
  test.each([
    [4000, 3000, { width: 1600 }],
    [3000, 4000, { height: 1600 }],
    [1600, 900, null],
    [800, 600, null],
    [0, 0, null],
  ])('%p × %p → %p', (ancho, alto, esperado) => expect(medidasReducidas(ancho, alto)).toEqual(esperado));
});

describe('prepararImagen', () => {
  test('reduce una foto grande y la guarda en JPEG comprimido', async () => {
    const { contexto, guardar } = contextoSimulado();
    ImageManipulator.manipulate.mockReturnValueOnce(contexto);
    const resultado = await prepararImagen({ uri: 'file:///foto.heic', width: 4032, height: 3024, mimeType: 'image/heic', fileName: 'IMG_1.heic' });
    expect(ImageManipulator.manipulate).toHaveBeenCalledWith('file:///foto.heic');
    expect(contexto.resize).toHaveBeenCalledWith({ width: 1600 });
    expect(guardar).toHaveBeenCalledWith({ format: 'jpeg', compress: COMPRESION });
    expect(resultado).toEqual({ uri: 'file:///reducida.jpg', mimeType: 'image/jpeg', fileName: null });
  });

  test('una imagen pequeña solo se comprime, sin cambiar su tamaño', async () => {
    const { contexto, guardar } = contextoSimulado();
    ImageManipulator.manipulate.mockReturnValueOnce(contexto);
    await prepararImagen({ uri: 'file:///chica.png', width: 800, height: 600, mimeType: 'image/png' });
    expect(contexto.resize).not.toHaveBeenCalled();
    expect(guardar).toHaveBeenCalled();
  });

  test('si no se puede procesar devuelve la original', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    ImageManipulator.manipulate.mockImplementationOnce(() => { throw new Error('formato desconocido'); });
    const original = { uri: 'file:///rara.bmp', width: 10, height: 10 };
    await expect(prepararImagen(original)).resolves.toBe(original);
  });
});
