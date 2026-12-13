import assert from 'node:assert/strict';
import { afterEach, beforeEach, it } from 'node:test';
import { iniciarEntorno, FUTURO } from './apoyo.js';

let entorno;
beforeEach(async () => { entorno = await iniciarEntorno(); });
afterEach(() => entorno.cerrar());

async function enviar(ruta, datos, clave = 'intento-123') {
  const respuesta = await entorno.fetchCrudo(ruta, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': clave }, body: JSON.stringify(datos),
  });
  return { status: respuesta.status, body: await respuesta.json() };
}

it('recupera cliente y pedido con anticipo una sola vez incluso en paralelo', async () => {
  const cliente = { nombreCompleto:'Prueba', telefono:'0990000000' };
  const alta = await enviar('/clientes', cliente);
  assert.equal(alta.status, 201);
  assert.deepEqual(await enviar('/clientes', cliente), alta);
  const pedido = { clienteId: alta.body.id, tipoProducto:'Pastel', sabor:'Nuez', porciones:8, diseno:'Flores',
    fechaEntrega:FUTURO, costoTotal:45, anticipo:{ monto:5, metodo:'efectivo' } };
  const [a,b] = await Promise.all([enviar('/pedidos',pedido), enviar('/pedidos',pedido)]);
  assert.equal(a.status,201);
  assert.deepEqual(a,b);
  assert.equal(a.body.pagos.length,1);
  assert.equal((await enviar('/pedidos',{ ...pedido, costoTotal:55 })).status,409);
  assert.equal((await entorno.api('GET','/pedidos')).body.paginacion.total,1);
});

it('distingue el reintento de dos abonos voluntarios y revierte un fallo', async () => {
  await entorno.crearPedido();
  const datos = { monto:12, metodo:'efectivo' };
  const ruta = '/pedidos/1/pagos';
  assert.equal((await enviar(ruta,datos,'corta')).status,400);
  assert.equal((await enviar(ruta,{ ...datos, monto:90 })).status,409);
  const [a,b] = await Promise.all([enviar(ruta,datos), enviar(ruta,datos)]);
  assert.equal(a.status,201);
  assert.deepEqual(a,b);
  assert.equal((await entorno.api('GET','/pedidos/1')).body.saldoPendiente,33);
  assert.equal((await enviar(ruta,{ ...datos, monto:11 })).status,409);
  assert.equal((await enviar(ruta,datos,'intento-456')).status,201);
  assert.equal((await entorno.api('GET','/pedidos/1')).body.saldoPendiente,21);
});

it('no reasigna el identificador de un cliente eliminado ni lo recrea al reintentar', async () => {
  const datos = { nombreCompleto:'Prueba', telefono:'0990000000' };
  const primero = await enviar('/clientes', datos);
  await entorno.api('DELETE', '/clientes/1');
  const segundo = await enviar('/clientes', datos,'intento-456');
  assert.notEqual(primero.body.id, segundo.body.id);
  assert.equal((await enviar('/clientes', datos)).status,404);
});
