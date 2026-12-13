import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { iniciarEntorno } from './apoyo.js';

let entorno;
beforeEach(async () => { entorno = await iniciarEntorno(); });
afterEach(() => entorno.cerrar());

// Rutas tal como aparecen en OpenAPI; para llamarlas se reemplazan los parámetros.
const RUTAS_PRIVADAS = [
  ['GET', '/auth/me'], ['GET', '/clientes'], ['POST', '/clientes'], ['GET', '/clientes/{id}'], ['PATCH', '/clientes/{id}'],
  ['DELETE', '/clientes/{id}'], ['GET', '/pedidos'], ['POST', '/pedidos'], ['GET', '/pedidos/{id}'], ['PATCH', '/pedidos/{id}'],
  ['PATCH', '/pedidos/{id}/estado'], ['GET', '/pedidos/{id}/pagos'], ['POST', '/pedidos/{id}/pagos'],
  ['POST', '/pedidos/{id}/pagos/{pagoId}/anulacion'], ['PUT', '/pedidos/{id}/imagenes/{tipo}'], ['GET', '/pedidos/{id}/imagenes/{tipo}'],
  ['DELETE', '/pedidos/{id}/imagenes/{tipo}'], ['GET', '/finanzas/resumen'],
];
const concreta = (ruta) => ruta.replace('{tipo}', 'referencia').replace(/\{\w+\}/g, '1');

describe('seguridad de la API', () => {
  it('todas las rutas de negocio exigen token', async () => {
    for (const [metodo, plantilla] of RUTAS_PRIVADAS) {
      const ruta = concreta(plantilla);
      for (const token of [null, 'invalido']) {
        const respuesta = await entorno.api(metodo, ruta, metodo === 'GET' || metodo === 'DELETE' ? undefined : {}, { token });
        assert.equal(respuesta.status, 401, `${metodo} ${ruta}`);
      }
    }
  });

  it('Swagger documenta cada ruta privada con autenticación Bearer', async () => {
    const contrato = (await entorno.api('GET', '/openapi.json', undefined, { token: null })).body;
    for (const [metodo, ruta] of RUTAS_PRIVADAS) {
      const operacion = contrato.paths[ruta]?.[metodo.toLowerCase()];
      assert.ok(operacion, `${metodo} ${ruta} falta en OpenAPI`);
      assert.deepEqual(operacion.security, [{ bearerAuth: [] }], `${metodo} ${ruta}`);
      assert.ok(operacion.responses[401], `${metodo} ${ruta} documenta 401`);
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
