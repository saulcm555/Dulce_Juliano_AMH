import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { Directory, File } from 'expo-file-system';
import { Platform } from 'react-native';
import { API_URL } from '../src/config/api';
import { limpiarFotosDescargadas, obtenerFotoLocal } from '../src/servicios/fotosPedido';

// Sistema de archivos simulado: recuerda qué archivos "existen" y qué carpetas se borraron.
jest.mock('expo-file-system', () => {
  const existentes = new Set();
  class Directory {
    constructor(base, nombre) { this.uri = `${base.uri ?? base}/${nombre}`; }
    create() {}
    get exists() { return existentes.has(this.uri); }
    delete() { existentes.delete(this.uri); Directory.borradas.push(this.uri); }
  }
  Directory.borradas = [];
  class File {
    constructor(carpeta, nombre) { this.uri = `${carpeta.uri}/${nombre}`; }
    get exists() { return existentes.has(this.uri); }
  }
  File.downloadFileAsync = jest.fn(async (_url, destino) => { existentes.add(destino.uri); return destino; });
  return { Directory, File, Paths: { cache: { uri: 'file:///cache' } }, __existentes: existentes };
});

const { __existentes: existentes } = jest.requireMock('expo-file-system');
const pedido = {
  id: 19, imagenes: { referencia: '/pedidos/19/imagenes/referencia', comprobante: null }, actualizadoEn: '2026-12-08T03:39:11.992Z',
};

beforeEach(() => {
  jest.clearAllMocks();
  existentes.clear();
  Directory.borradas = [];
});
afterEach(() => jest.restoreAllMocks());

test('descarga la foto con el token a la caché y devuelve su URI local', async () => {
  const uri = await obtenerFotoLocal(pedido, 'referencia', 'token-prueba');
  expect(File.downloadFileAsync).toHaveBeenCalledWith(
    `${API_URL}/pedidos/19/imagenes/referencia`,
    expect.objectContaining({ uri: uri }),
    { headers: { Authorization: 'Bearer token-prueba' }, idempotent: true },
  );
  expect(uri).toBe('file:///cache/fotos-pedidos/pedido-19-referencia-20261208T033911992Z');
});

test('si ya la descargó no la vuelve a pedir', async () => {
  await obtenerFotoLocal(pedido, 'referencia', 't');
  await obtenerFotoLocal(pedido, 'referencia', 't');
  expect(File.downloadFileAsync).toHaveBeenCalledTimes(1);
});

test('si la foto cambió (otra fecha de actualización) descarga la nueva', async () => {
  await obtenerFotoLocal(pedido, 'referencia', 't');
  const nueva = await obtenerFotoLocal({ ...pedido, actualizadoEn: '2026-12-08T05:00:00.000Z' }, 'referencia', 't');
  expect(File.downloadFileAsync).toHaveBeenCalledTimes(2);
  expect(nueva).toContain('20261208T050000000Z');
});

test('sin foto devuelve null sin descargar', async () => {
  await expect(obtenerFotoLocal(pedido, 'comprobante', 't')).resolves.toBeNull();
  expect(File.downloadFileAsync).not.toHaveBeenCalled();
});

test('un error de descarga llega a quien llama', async () => {
  File.downloadFileAsync.mockRejectedValueOnce(new Error('HTTP 401'));
  await expect(obtenerFotoLocal(pedido, 'referencia', 'vencido')).rejects.toThrow('HTTP 401');
});

test('en web descarga como Blob con el token', async () => {
  jest.replaceProperty(Platform, 'OS', 'web');
  const blob = { tipo: 'blob' };
  const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: true, status: 200, blob: async () => blob });
  const crear = jest.fn(() => 'blob:http://localhost/foto');
  const original = URL.createObjectURL;
  URL.createObjectURL = crear;
  try {
    await expect(obtenerFotoLocal(pedido, 'referencia', 't')).resolves.toBe('blob:http://localhost/foto');
    expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/pedidos/19/imagenes/referencia`, { headers: { Authorization: 'Bearer t' } });
    expect(crear).toHaveBeenCalledWith(blob);
  } finally {
    URL.createObjectURL = original;
    fetchMock.mockRestore();
  }
});

test('al limpiar borra la carpeta de fotos descargadas', async () => {
  existentes.add('file:///cache/fotos-pedidos');
  limpiarFotosDescargadas();
  expect(Directory.borradas).toEqual(['file:///cache/fotos-pedidos']);
});
