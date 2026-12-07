import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { iniciarEntorno } from './apoyo.js';

let entorno;
beforeEach(async () => { entorno = await iniciarEntorno(); });
afterEach(() => entorno.cerrar());

const RUTAS_PRIVADAS = [
  ['GET', '/auth/me'], ['GET', '/clientes'], ['POST', '/clientes'], ['GET', '/clientes/1'], ['PATCH', '/clientes/1'],
  ['DELETE', '/clientes/1'], ['GET', '/pedidos'], ['POST', '/pedidos'], ['GET', '/pedidos/1'], ['PATCH', '/pedidos/1'],
  ['PATCH', '/pedidos/1/estado'], ['GET', '/pedidos/1/pagos'], ['POST', '/pedidos/1/pagos'],
  ['DELETE', '/pedidos/1/pagos/1'], ['PUT', '/pedidos/1/imagenes/referencia'], ['GET', '/pedidos/1/imagenes/referencia'],
  ['DELETE', '/pedidos/1/imagenes/referencia'], ['GET', '/finanzas/resumen'],
];

describe('seguridad de la API', () => {
  it('todas las rutas de negocio exigen token', async () => {
    for (const [metodo, ruta] of RUTAS_PRIVADAS) {
      for (const token of [null, 'invalido']) {
        const respuesta = await entorno.api(metodo, ruta, metodo === 'GET' || metodo === 'DELETE' ? undefined : {}, { token });
        assert.equal(respuesta.status, 401, `${metodo} ${ruta}`);
      }
    }
  });

  it('las rutas públicas siguen abiertas y una ruta inexistente con token da 404', async () => {
    assert.equal((await entorno.api('GET', '/health', undefined, { token: null })).status, 200);
    assert.equal((await entorno.api('GET', '/openapi.json', undefined, { token: null })).status, 200);
    assert.equal((await entorno.api('GET', '/pedido')).status, 404);
  });

  it('los textos se guardan literalmente: sin inyección SQL', async () => {
    const nombre = "Robert'); DROP TABLE clientes; --";
    const creado = await entorno.crearCliente({ nombreCompleto: nombre });
    assert.equal(creado.nombreCompleto, nombre);
    assert.equal((await entorno.api('GET', `/clientes?busqueda=${encodeURIComponent("' OR 1=1 --")}`)).body.datos.length, 0);
    assert.equal((await entorno.api('GET', '/clientes')).body.paginacion.total, 1);
  });

  it('los errores internos no exponen detalles', async () => {
    entorno.db.exec('DROP TABLE pagos');
    const respuesta = await entorno.api('GET', '/finanzas/resumen');
    assert.equal(respuesta.status, 500);
    assert.deepEqual(respuesta.body, { message: 'No se pudo procesar la solicitud.' });
  });
});
