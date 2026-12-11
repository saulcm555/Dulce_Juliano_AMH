import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { iniciarEntorno } from './apoyo.js';

let entorno;
beforeEach(async () => { entorno = await iniciarEntorno(); });
afterEach(() => entorno.cerrar());

describe('clientes', () => {
  it('crea, consulta, actualiza y elimina un cliente', async () => {
    const creado = await entorno.api('POST', '/clientes', { nombreCompleto: '  José   Cedeño ', telefono: '099 000 0845', ubicacion: ' Av. Manabí ', notas: 'Prefiere WhatsApp' });
    assert.equal(creado.status, 201);
    assert.equal(creado.headers.get('location'), `/clientes/${creado.body.id}`);
    assert.deepEqual(
      { ...creado.body, creadoEn: undefined, actualizadoEn: undefined },
      { id: 1, nombreCompleto: 'José Cedeño', telefono: '0990000845', ubicacion: 'Av. Manabí', notas: 'Prefiere WhatsApp',
        pedidosActivos: 0, ultimaEntrega: null, creadoEn: undefined, actualizadoEn: undefined },
    );
    assert.equal((await entorno.api('GET', '/clientes/1')).body.nombreCompleto, 'José Cedeño');

    entorno.ahora = '2026-12-08T10:00:00.000Z';
    const editado = await entorno.api('PATCH', '/clientes/1', { notas: null, telefono: '0990000846' });
    assert.equal(editado.status, 200);
    assert.equal(editado.body.notas, null);
    assert.equal(editado.body.ubicacion, 'Av. Manabí', 'lo que no se envía se conserva');
    assert.equal(editado.body.telefono, '0990000846');
    assert.equal(editado.body.nombreCompleto, 'José Cedeño');
    assert.equal(editado.body.actualizadoEn, '2026-12-08T10:00:00.000Z');

    assert.equal((await entorno.api('DELETE', '/clientes/1')).status, 204);
    assert.equal((await entorno.api('GET', '/clientes/1')).status, 404);
  });

  it('la ubicación y la descripción son opcionales y se pueden borrar', async () => {
    const creado = await entorno.api('POST', '/clientes', { nombreCompleto: 'Ana Ruiz', telefono: '0990000100', ubicacion: '  ' });
    assert.equal(creado.status, 201);
    assert.deepEqual([creado.body.ubicacion, creado.body.notas], [null, null]);

    const ruta = `/clientes/${creado.body.id}`;
    assert.equal((await entorno.api('PATCH', ruta, { ubicacion: 'a'.repeat(200) })).body.ubicacion.length, 200);
    assert.equal((await entorno.api('PATCH', ruta, { ubicacion: null })).body.ubicacion, null);
    const larga = await entorno.api('PATCH', ruta, { ubicacion: 'a'.repeat(201) });
    assert.equal(larga.status, 400);
    assert.ok(larga.body.errores.ubicacion);
  });

  it('valida datos y no permite teléfonos repetidos', async () => {
    const invalido = await entorno.api('POST', '/clientes', { nombreCompleto: 'A', telefono: 'abc', rol: 'admin' });
    assert.equal(invalido.status, 400);
    assert.deepEqual(Object.keys(invalido.body.errores).sort(), ['nombreCompleto', 'rol', 'telefono']);
    assert.equal((await entorno.api('POST', '/clientes', '[1]')).status, 400);
    assert.equal((await entorno.api('POST', '/clientes', '{roto')).status, 400);

    await entorno.crearCliente({ telefono: '0990000214' });
    const repetido = await entorno.api('POST', '/clientes', { nombreCompleto: 'Otra persona', telefono: '099-000-0214' });
    assert.equal(repetido.status, 409);
    const otro = await entorno.crearCliente({ nombreCompleto: 'Diana Vera', telefono: '0990000632' });
    assert.equal((await entorno.api('PATCH', `/clientes/${otro.id}`, { telefono: '0990000214' })).status, 409);
    assert.equal((await entorno.api('PATCH', `/clientes/${otro.id}`, {})).status, 400);
  });

  it('busca sin importar tildes ni mayúsculas, por teléfono y con paginación', async () => {
    await entorno.crearCliente({ nombreCompleto: 'José Cedeño', telefono: '0990000845' });
    await entorno.crearCliente({ nombreCompleto: 'María Zambrano', telefono: '0990000214' });
    await entorno.crearCliente({ nombreCompleto: 'Diana Vera', telefono: '0990000632' });

    const porNombre = await entorno.api('GET', '/clientes?busqueda=JOSE%20cede');
    assert.deepEqual(porNombre.body.datos.map((c) => c.nombreCompleto), ['José Cedeño']);
    assert.equal((await entorno.api('GET', '/clientes?busqueda=0632')).body.datos[0].nombreCompleto, 'Diana Vera');
    assert.equal((await entorno.api('GET', '/clientes?busqueda=%25')).body.datos.length, 0, '% se trata como texto');

    const pagina = await entorno.api('GET', '/clientes?limite=2&pagina=2');
    assert.deepEqual(pagina.body.paginacion, { pagina: 2, limite: 2, total: 3 });
    assert.deepEqual(pagina.body.datos.map((c) => c.nombreCompleto), ['María Zambrano'], 'orden alfabético');
    assert.equal((await entorno.api('GET', '/clientes?limite=500')).status, 400);
  });

  it('resume pedidos activos y no elimina clientes con pedidos', async () => {
    const cliente = await entorno.crearCliente();
    await entorno.crearPedido({ clienteId: cliente.id });
    const detalle = (await entorno.api('GET', `/clientes/${cliente.id}`)).body;
    assert.equal(detalle.pedidosActivos, 1);
    assert.equal(detalle.ultimaEntrega, '2027-01-10T19:00:00.000Z');
    assert.equal((await entorno.api('DELETE', `/clientes/${cliente.id}`)).status, 409);
  });

  it('responde 404 o 400 para identificadores inexistentes o mal formados', async () => {
    assert.equal((await entorno.api('GET', '/clientes/999')).status, 404);
    assert.equal((await entorno.api('PATCH', '/clientes/999', { notas: 'x' })).status, 404);
    assert.equal((await entorno.api('DELETE', '/clientes/999')).status, 404);
    assert.equal((await entorno.api('GET', '/clientes/abc')).status, 400);
  });
});
