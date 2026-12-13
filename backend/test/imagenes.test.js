import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { iniciarEntorno } from './apoyo.js';

const PNG = Buffer.from('89504e470d0a1a0a0000000d494844520000000100000001', 'hex');
const JPG = Buffer.from('ffd8ffe000104a46494600010100000100010000', 'hex');

let entorno;
beforeEach(async () => { entorno = await iniciarEntorno(); await entorno.crearPedido(); });
afterEach(() => entorno.cerrar());

const subir = (buffer, { tipo = 'referencia', campo = 'imagen', mime = 'image/png', pedido = 1 } = {}) => {
  const formulario = new FormData();
  formulario.append(campo, new Blob([buffer], { type: mime }), 'foto.png');
  return entorno.fetchCrudo(`/pedidos/${pedido}/imagenes/${tipo}`, { method: 'PUT', body: formulario });
};
const archivosEnDisco = () => readdirSync(entorno.imagenesPath);

describe('imágenes del pedido', () => {
  it('sube, descarga, reemplaza y quita la imagen de referencia', async () => {
    assert.equal((await subir(PNG)).status, 204);
    const pedido = (await entorno.api('GET', '/pedidos/1')).body;
    assert.deepEqual(pedido.imagenes, { referencia: '/pedidos/1/imagenes/referencia', comprobante: null });

    const descarga = await entorno.fetchCrudo('/pedidos/1/imagenes/referencia');
    assert.equal(descarga.status, 200);
    assert.equal(descarga.headers.get('content-type'), 'image/png');
    assert.equal(descarga.headers.get('cache-control'), 'no-store');
    assert.ok(Buffer.from(await descarga.arrayBuffer()).equals(PNG));
    const [primero] = archivosEnDisco();
    assert.match(primero, /^[0-9a-f-]{36}\.png$/, 'nombre aleatorio, nunca el original');

    assert.equal((await subir(JPG, { mime: 'image/png' })).status, 204, 'el formato se detecta por contenido');
    assert.equal((await entorno.fetchCrudo('/pedidos/1/imagenes/referencia')).headers.get('content-type'), 'image/jpeg');
    assert.equal(archivosEnDisco().length, 1, 'la imagen anterior se borra');

    assert.equal((await entorno.fetchCrudo('/pedidos/1/imagenes/referencia', { method: 'DELETE' })).status, 204);
    assert.equal(archivosEnDisco().length, 0);
    assert.equal((await entorno.fetchCrudo('/pedidos/1/imagenes/referencia')).status, 404);
    assert.equal((await entorno.fetchCrudo('/pedidos/1/imagenes/referencia', { method: 'DELETE' })).status, 404);
  });

  it('guarda referencia y comprobante por separado', async () => {
    await subir(PNG, { tipo: 'referencia' });
    await subir(JPG, { tipo: 'comprobante' });
    assert.equal(archivosEnDisco().length, 2);
    assert.equal((await entorno.api('GET', '/pedidos/1')).body.imagenes.comprobante, '/pedidos/1/imagenes/comprobante');
  });

  it('rechaza archivos que no son imágenes, grandes, sin archivo o en otro campo', async () => {
    const falso = await subir(Buffer.from('<script>alert(1)</script>'), { mime: 'image/png' });
    assert.equal(falso.status, 415);
    assert.equal((await subir(Buffer.concat([PNG, Buffer.alloc(2048)]))).status, 413);
    assert.equal((await subir(PNG, { campo: 'foto' })).status, 400);
    const sinArchivo = await entorno.fetchCrudo('/pedidos/1/imagenes/referencia', { method: 'PUT' });
    assert.equal(sinArchivo.status, 400);
    assert.equal(archivosEnDisco().length, 0, 'nada se escribió en disco');
  });

  it('valida tipo, pedido y autenticación', async () => {
    assert.equal((await subir(PNG, { tipo: 'perfil' })).status, 400);
    assert.equal((await subir(PNG, { pedido: 99 })).status, 404);
    assert.equal((await subir(PNG, { tipo: '..%2F..%2Fsecreto' })).status, 400);
    await subir(PNG);
    const sinToken = await entorno.api('GET', '/pedidos/1/imagenes/referencia', undefined, { token: null });
    assert.equal(sinToken.status, 401);
  });
});
it('al eliminar un pedido retira las dos imágenes y no reutiliza su código', async () => {
  await subir(PNG);
  await subir(JPG, { tipo: 'comprobante' });
  assert.equal((await entorno.api('DELETE','/pedidos/1')).status,204);
  assert.deepEqual(archivosEnDisco(), []);
  assert.equal((await entorno.api('GET','/pedidos/1')).status,404);
  assert.equal((await entorno.crearPedido()).body.codigo,'DJ-1002');
});
