import { describe, expect, test } from '@jest/globals';
import { validarPedido, valoresIniciales } from '../src/utils/formularioPedido';
import { erroresDePaso, PASOS, primerPasoConErrores, resumenPasos } from '../src/utils/pasosPedido';

const SIN_FOTOS = { referencia: null, comprobante: null };
const resumen = (cambios = {}, imagenes = SIN_FOTOS) => resumenPasos({ ...valoresIniciales(), ...cambios }, imagenes);

describe('errores por paso', () => {
  test('todo error del formulario se muestra en algún paso', () => {
    const conClienteNuevo = { ...valoresIniciales(), clienteEsNuevo: true, descripcionClienteNuevo: 'x'.repeat(501), notas: 'x'.repeat(501), anticipo: '-1' };
    for (const valores of [valoresIniciales(), conClienteNuevo]) {
      const errores = validarPedido(valores);
      const repartidos = Object.assign({}, ...PASOS.map(({ id }) => erroresDePaso(errores, id)));
      expect(repartidos).toEqual(errores);
    }
  });

  test('las notas del cliente y las del pedido no se confunden', () => {
    const errores = { 'cliente.notas': 'a', notas: 'b' };
    expect(erroresDePaso(errores, 'cliente')).toEqual({ 'cliente.notas': 'a' });
    expect(erroresDePaso(errores, 'notas')).toEqual({ notas: 'b' });
  });

  test('encuentra el primer paso por corregir, en el orden del formulario', () => {
    expect(primerPasoConErrores({ 'anticipo.monto': 'x', sabor: 'x' })).toBe('producto');
    expect(primerPasoConErrores({})).toBeNull();
    expect(primerPasoConErrores({ desconocido: 'x' })).toBeNull();
  });
});

describe('resumen de cada paso', () => {
  test('sin datos no dice nada', () => {
    expect(Object.values(resumen())).toEqual(['', '', '', '', '', '']);
  });

  test('distingue un cliente nuevo y cuenta una sola porción', () => {
    expect(resumen({ clienteEsNuevo: true, nombreClienteNuevo: ' Ana ' }).cliente).toBe('Ana · cliente nuevo');
    expect(resumen({ sabor: 'Coco', porciones: '1' }).producto).toBe('Pastel · Coco · 1 porción');
  });

  test('avisa qué fotos hay y no muestra montos inválidos', () => {
    const conFotos = resumen({ sabor: 'Coco', porciones: '2', costoTotal: 'abc' }, { referencia: {}, comprobante: {} });
    expect(conFotos.producto).toBe('Pastel · Coco · 2 porciones · con foto');
    expect(conFotos.comprobante).toBe('Foto adjunta');
    expect(conFotos.pago).toBe('');
  });
});
