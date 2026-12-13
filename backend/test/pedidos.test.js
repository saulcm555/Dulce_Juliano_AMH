import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { FUTURO, iniciarEntorno } from './apoyo.js';

let entorno;
beforeEach(async () => { entorno = await iniciarEntorno(); });
afterEach(() => entorno.cerrar());

describe('pedidos', () => {
  it('crea un pedido con anticipo y devuelve saldo, código y quién lo registró', async () => {
    const cliente = await entorno.crearCliente();
    const { status, body, headers } = await entorno.crearPedido({
      clienteId: cliente.id, relleno: 'Manjar', costoTotal: 45.5, anticipo: { monto: 20, metodo: 'efectivo' },
    });
    assert.equal(status, 201);
    assert.equal(headers.get('location'), '/pedidos/1');
    assert.equal(body.codigo, 'DJ-1001');
    assert.equal(body.fechaEntrega, '2027-01-10T19:00:00.000Z');
    assert.deepEqual(body.cliente, { id: cliente.id, nombreCompleto: 'María Zambrano', telefono: '0990000214' });
    assert.deepEqual(body.especificaciones, { tipoProducto: 'Pastel', sabor: 'Chocolate', relleno: 'Manjar', porciones: 20, diseno: 'Crema rosa' });
    assert.deepEqual([body.estado, body.costoTotal, body.montoPagado, body.saldoPendiente, body.estadoPago], ['pendiente', 45.5, 20, 25.5, 'parcial']);
    assert.deepEqual(body.registradoPor, { id: 1, nombre: 'Enny' });
    assert.deepEqual(body.imagenes, { referencia: null, comprobante: null });
    assert.equal(body.pagos.length, 1);
    assert.equal(body.pagos[0].tipo, 'anticipo');
  });

  it('valida campos, cliente existente, fecha futura y anticipo', async () => {
    const vacio = await entorno.api('POST', '/pedidos', {});
    assert.equal(vacio.status, 400);
    assert.deepEqual(Object.keys(vacio.body.errores).sort(),
      ['clienteId', 'costoTotal', 'diseno', 'fechaEntrega', 'porciones', 'sabor', 'tipoProducto']);
    assert.equal((await entorno.crearPedido({ clienteId: 999 })).body.errores.clienteId, 'El cliente no existe.');
    assert.ok((await entorno.crearPedido({ fechaEntrega: '2026-12-01T10:00:00-05:00' })).body.errores.fechaEntrega);
    assert.ok((await entorno.crearPedido({ porciones: 0 })).body.errores.porciones);
    assert.ok((await entorno.crearPedido({ costoTotal: 10.555 })).body.errores.costoTotal);
    const anticipoMalo = await entorno.crearPedido({ anticipo: { monto: -1, metodo: 'bitcoin' } });
    assert.deepEqual(Object.keys(anticipoMalo.body.errores).sort(), ['anticipo.metodo', 'anticipo.monto']);
    const anticipoAlto = await entorno.crearPedido({ costoTotal: 10, anticipo: { monto: 11, metodo: 'efectivo' } });
    assert.equal(anticipoAlto.status, 400);
    assert.equal((await entorno.api('GET', '/pedidos')).body.paginacion.total, 0, 'ningún intento dejó pedidos a medias');
  });

  it('filtra por estado, estado de pago, cliente, rango, búsqueda y código', async () => {
    const maria = await entorno.crearCliente({ nombreCompleto: 'María Zambrano', telefono: '0990000214' });
    const diana = await entorno.crearCliente({ nombreCompleto: 'Diana Vera', telefono: '0990000632' });
    await entorno.crearPedido({ clienteId: maria.id, fechaEntrega: '2027-01-12T10:00:00-05:00' });
    await entorno.crearPedido({ clienteId: diana.id, tipoProducto: 'Bocaditos', sabor: 'Salados', fechaEntrega: '2027-01-11T10:00:00-05:00', anticipo: { monto: 45, metodo: 'tarjeta' } });
    await entorno.crearPedido({ clienteId: maria.id, fechaEntrega: '2027-02-01T10:00:00-05:00' });
    await entorno.api('PATCH', '/pedidos/3/estado', { estado: 'cancelado' });

    const ids = async (query) => (await entorno.api('GET', `/pedidos${query}`)).body.datos.map((p) => p.id);
    assert.deepEqual(await ids(''), [2, 1, 3], 'ordenados por fecha de entrega');
    assert.deepEqual(await ids('?orden=desc'), [3, 1, 2]);
    assert.deepEqual(await ids('?estado=pendiente,en_proceso,listo'), [2, 1]);
    assert.deepEqual(await ids('?estadoPago=pagado'), [2]);
    assert.deepEqual(await ids(`?clienteId=${maria.id}`), [1, 3]);
    assert.deepEqual(await ids(`?desde=${encodeURIComponent('2027-01-12T00:00:00-05:00')}&hasta=${encodeURIComponent('2027-01-13T00:00:00-05:00')}`), [1]);
    assert.deepEqual(await ids('?busqueda=bocad'), [2]);
    assert.deepEqual(await ids('?busqueda=maria'), [1, 3]);
    assert.deepEqual(await ids('?busqueda=DJ-1003'), [3]);
    assert.equal((await entorno.api('GET', '/pedidos?estado=perdido')).status, 400);
    assert.equal((await entorno.api('GET', `/pedidos?desde=${encodeURIComponent(FUTURO)}&hasta=${encodeURIComponent(FUTURO)}`)).status, 400);
    assert.equal((await entorno.api('GET', '/pedidos?limite=1')).body.paginacion.total, 3);
  });

  it('actualiza datos del pedido sin bajar el costo por debajo de lo pagado', async () => {
    await entorno.crearPedido({ costoTotal: 50, anticipo: { monto: 30, metodo: 'efectivo' } });
    const editado = await entorno.api('PATCH', '/pedidos/1', { sabor: 'Vainilla', relleno: null, costoTotal: 60 });
    assert.equal(editado.status, 200);
    assert.equal(editado.body.especificaciones.sabor, 'Vainilla');
    assert.equal(editado.body.especificaciones.relleno, null);
    assert.equal(editado.body.saldoPendiente, 30);
    assert.equal((await entorno.api('PATCH', '/pedidos/1', { costoTotal: 20 })).status, 409);
    assert.equal((await entorno.api('PATCH', '/pedidos/1', { fechaEntrega: '2020-01-01T00:00:00Z' })).status, 400);
    assert.equal((await entorno.api('PATCH', '/pedidos/1', { codigo: 'DJ-9' })).status, 400);
    assert.equal((await entorno.api('PATCH', '/pedidos/99', { sabor: 'x' })).status, 404);
  });

  it('respeta las transiciones de estado y bloquea pedidos finalizados', async () => {
    await entorno.crearPedido({ costoTotal: 40 });
    const estado = (nuevo) => entorno.api('PATCH', '/pedidos/1/estado', { estado: nuevo });
    assert.equal((await estado('listo')).status, 409, 'no se salta pasos');
    assert.equal((await estado('en_proceso')).body.estado, 'en_proceso');
    assert.equal((await estado('listo')).body.estado, 'listo');
    assert.equal((await estado('listo')).status, 200, 'repetir el mismo estado no falla');
    const sinPagar = await estado('entregado');
    assert.equal(sinPagar.status, 409);
    assert.match(sinPagar.body.message, /saldo/);
    await entorno.api('POST', '/pedidos/1/pagos', { monto: 40, metodo: 'efectivo' });
    assert.equal((await estado('entregado')).body.estado, 'entregado');
    assert.equal((await estado('cancelado')).status, 409);
    assert.equal((await entorno.api('PATCH', '/pedidos/1', { sabor: 'x' })).status, 409);
    assert.equal((await estado('perdido')).status, 400);
  });

  it('un pedido cancelado no deja saldo pendiente', async () => {
    await entorno.crearPedido({ costoTotal: 40, anticipo: { monto: 10, metodo: 'efectivo' } });
    const cancelado = await entorno.api('PATCH', '/pedidos/1/estado', { estado: 'cancelado' });
    assert.equal(cancelado.body.saldoPendiente, 0);
    assert.equal(cancelado.body.montoPagado, 10);
  });
});
it('rechaza una edición desactualizada incluso si el reloj no avanzó', async () => {
  const { body } = await entorno.crearPedido();
  const editar = () => entorno.fetchCrudo('/pedidos/1', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', 'X-Revision': String(body.revision) },
    body: JSON.stringify({ sabor: 'Mora' }),
  });
  assert.equal((await editar()).status, 200);
  assert.equal((await editar()).status, 409);
});
it('conserva pedidos cancelados, cobros y pagos anulados', async () => {
  const eliminar = (id) => entorno.api('DELETE', `/pedidos/${id}`);
  await entorno.crearPedido({ anticipo: { monto: 20, metodo: 'efectivo' } });
  assert.equal((await eliminar(1)).status,409);
  assert.equal((await entorno.api('POST','/pedidos/1/pagos/1/anulacion',{ motivo:'Monto incorrecto' })).status,200);
  assert.equal((await eliminar(1)).status,409);
  await entorno.crearPedido();
  await entorno.api('PATCH','/pedidos/2/estado',{ estado:'cancelado' });
  assert.equal((await eliminar(2)).status,409);
  assert.equal((await eliminar(999)).status,404);
});

it('si cobro y eliminación coinciden solo se confirma una operación', async () => {
  await entorno.crearPedido();
  const [cobro,borrado] = await Promise.all([
    entorno.api('POST','/pedidos/1/pagos',{ monto:12, metodo:'efectivo' }),
    entorno.api('DELETE','/pedidos/1'),
  ]);
  if (cobro.status === 201) {
    assert.equal(borrado.status,409);
    assert.equal((await entorno.api('GET','/pedidos/1')).body.saldoPendiente,33);
  } else {
    assert.deepEqual([cobro.status,borrado.status],[404,204]);
  }
});
