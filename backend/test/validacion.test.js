import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizarBusqueda, patronContiene } from '../src/compartido/texto.js';
import { ErrorHttp } from '../src/http/errores.js';
import {
  ErrorDeCampo, entero, fechaHora, idDeRuta, montoEnCentavos, opcional, paginacion, telefono, texto, validar,
} from '../src/http/validacion.js';

const mensajeDe = (regla, valor) => {
  try { regla(valor); } catch (error) { assert.ok(error instanceof ErrorDeCampo); return error.message; }
  assert.fail('se esperaba un error');
};

describe('reglas de validación', () => {
  it('convierte dólares a centavos sin errores de coma flotante', () => {
    const monto = montoEnCentavos();
    assert.equal(monto(0.1 + 0.2), 30);
    assert.equal(monto(45.5), 4550);
    assert.equal(monto(19.99), 1999);
    assert.match(mensajeDe(monto, 1.234), /2 decimales/);
    assert.match(mensajeDe(monto, 0), /mayor que 0/);
    assert.match(mensajeDe(monto, -5), /mayor que 0/);
    assert.match(mensajeDe(monto, '10'), /número/);
    assert.match(mensajeDe(monto, Number.NaN), /número/);
    assert.match(mensajeDe(monto, Infinity), /número/);
    assert.match(mensajeDe(monto, 100_001), /alto/);
  });

  it('exige fechas ISO con zona y las normaliza a UTC', () => {
    const fecha = fechaHora();
    assert.equal(fecha('2026-12-24T15:00:00-05:00'), '2026-12-24T20:00:00.000Z');
    assert.equal(fecha('2026-12-24T20:00Z'), '2026-12-24T20:00:00.000Z');
    assert.equal(fecha('2028-02-29T10:00:00Z'), '2028-02-29T10:00:00.000Z');
    for (const invalida of ['2026-12-24', '2026-12-24T15:00:00', 'mañana', 1735000000, '2026-13-01T10:00:00Z', '2026-02-30T10:00:00Z', '2027-02-29T10:00:00Z']) {
      assert.throws(() => fecha(invalida), ErrorDeCampo, String(invalida));
    }
  });

  it('limpia texto y teléfono, y rechaza vacíos o largos', () => {
    assert.equal(texto({ max: 20 })('  María   Zambrano '), 'María Zambrano');
    assert.match(mensajeDe(texto({ max: 5 }), 'demasiado'), /máximo 5/);
    assert.match(mensajeDe(texto({ max: 5 }), '   '), /obligatorio/);
    assert.equal(telefono()('(099) 000-0214'), '0990000214');
    assert.equal(telefono()('+593 99 000 0214'), '+593990000214');
    assert.throws(() => telefono()('12ab'), ErrorDeCampo);
    assert.equal(opcional(texto({ max: 5 }))(''), null);
    assert.equal(opcional(texto({ max: 5 }))(undefined), null);
    assert.throws(() => entero({ min: 1, max: 3 })(1.5), ErrorDeCampo);
  });

  it('acumula errores por campo y rechaza campos desconocidos', () => {
    try {
      validar({ nombre: '', extra: 1 }, { nombre: texto({ max: 10 }), edad: entero({ min: 0, max: 9 }) });
      assert.fail('se esperaba un error');
    } catch (error) {
      assert.ok(error instanceof ErrorHttp);
      assert.equal(error.status, 400);
      assert.deepEqual(Object.keys(error.errores).sort(), ['edad', 'extra', 'nombre']);
    }
    assert.throws(() => validar([], {}), ErrorHttp);
    assert.throws(() => validar(null, {}), ErrorHttp);
    assert.throws(() => validar({}, { nombre: texto({ max: 3 }) }, { parcial: true }), /Revisa/);
    assert.deepEqual(validar({ nombre: 'Ana' }, { nombre: texto({ max: 3 }), edad: entero({ min: 0, max: 9 }) }, { parcial: true }), { nombre: 'Ana' });
  });

  it('valida identificadores de ruta y paginación', () => {
    assert.equal(idDeRuta('42'), 42);
    for (const invalido of ['0', '-1', '1.5', 'abc', '01', '9'.repeat(16)]) assert.throws(() => idDeRuta(invalido), ErrorHttp);
    assert.deepEqual(paginacion({}), { pagina: 1, limite: 20, desplazamiento: 0 });
    assert.deepEqual(paginacion({ pagina: '3', limite: '10' }), { pagina: 3, limite: 10, desplazamiento: 20 });
    for (const query of [{ limite: '101' }, { pagina: '0' }, { pagina: 'x' }, { pagina: ['1', '2'] }]) {
      assert.throws(() => paginacion(query), ErrorHttp);
    }
  });

  it('normaliza búsquedas y escapa comodines de LIKE', () => {
    assert.equal(normalizarBusqueda('  JOSÉ   Cedeño '), 'jose cedeno');
    assert.equal(patronContiene('50%_off\\'), '%50\\%\\_off\\\\%');
  });
});
