import { describe, expect, test } from '@jest/globals';
import { filtrosDePestana } from '../src/utils/filtrosPedidos';
import {
  claveDelDia, conMayuscula, contar, estaAtrasado, etiquetaPedido, fechaDeClave, formatoDia, formatoDinero, formatoEntrega,
  formatoFechaLarga, inicioDelDiaSiguiente,
  textoProducto, textoSaldo,
} from '../src/utils/formato';

const pedido = (cambios = {}) => /** @type {any} */ ({
  estado: 'pendiente', estadoPago: 'parcial', saldoPendiente: 15, fechaEntrega: '2027-01-10T19:00:00.000Z',
  especificaciones: { tipoProducto: 'Pastel', sabor: 'Chocolate', porciones: 20 },
  ...cambios,
});

describe('formatoDinero', () => {
  test.each([
    [15, '$15,00'], [0, '$0,00'], [1234.5, '$1.234,50'], [1000000, '$1.000.000,00'], [0.1 + 0.2, '$0,30'], [-5, '-$5,00'],
  ])('%p → %s', (monto, texto) => expect(formatoDinero(monto)).toBe(texto));
});

describe('fechas locales', () => {
  const ahora = new Date(2027, 0, 10, 9, 30);

  test('escribe la fecha completa para el saludo de Hoy', () => {
    expect(formatoFechaLarga(ahora)).toBe('Domingo 10 de enero');
    expect(formatoFechaLarga(new Date(2026, 11, 2))).toBe('Miércoles 2 de diciembre');
  });

  test('pone en mayúscula solo la primera letra', () => {
    expect(conMayuscula('sáb 12 dic')).toBe('Sáb 12 dic');
    expect(conMayuscula('')).toBe('');
  });

  test('el lector de pantalla escucha cuándo se entrega un pedido y si está atrasado', () => {
    const datos = { codigo: 'DJ-1001', cliente: { nombreCompleto: 'Ana Ruiz' }, fechaEntrega: new Date(2027, 0, 10, 9).toISOString() };
    expect(etiquetaPedido(pedido(datos), ahora)).toBe('Pedido DJ-1001 de Ana Ruiz, 09:00 · Hoy, Pendiente, atrasado');
    expect(etiquetaPedido(pedido({ ...datos, estado: 'entregado' }), ahora)).toBe('Pedido DJ-1001 de Ana Ruiz, 09:00 · Hoy, Entregado');
  });

  test('nombra los días cercanos y escribe los demás', () => {
    expect(formatoDia(new Date(2027, 0, 10, 23, 59), ahora)).toBe('Hoy');
    expect(formatoDia(new Date(2027, 0, 11, 0, 1), ahora)).toBe('Mañana');
    expect(formatoDia(new Date(2027, 0, 9, 8), ahora)).toBe('Ayer');
    expect(formatoDia(new Date(2027, 0, 12), ahora)).toBe('mar 12 ene');
    expect(formatoDia(new Date(2026, 11, 24), ahora)).toBe('jue 24 dic 2026');
  });

  test('formatoEntrega muestra hora y día', () => {
    expect(formatoEntrega(new Date(2027, 0, 10, 14, 5).toISOString(), ahora)).toBe('14:05 · Hoy');
  });

  test('la clave del día ida y vuelta da la medianoche local', () => {
    expect(claveDelDia(ahora)).toBe('2027-01-10');
    expect(fechaDeClave('2027-01-10')).toEqual(new Date(2027, 0, 10));
    expect(inicioDelDiaSiguiente(new Date(2027, 0, 31, 22))).toEqual(new Date(2027, 1, 1));
  });
});

describe('textos de pedido', () => {
  test('saldo, pagado y cancelado', () => {
    expect(textoSaldo(pedido())).toBe('Saldo $15,00');
    expect(textoSaldo(pedido({ estadoPago: 'pagado', saldoPendiente: 0 }))).toBe('Pagado');
    expect(textoSaldo(pedido({ estado: 'cancelado', saldoPendiente: 0 }))).toBe('Sin saldo');
  });

  test('producto en singular y plural', () => {
    expect(textoProducto(pedido())).toBe('Pastel · Chocolate · 20 porciones');
    expect(textoProducto(pedido({ especificaciones: { tipoProducto: 'Torta', sabor: 'Vainilla', porciones: 1 } })))
      .toBe('Torta · Vainilla · 1 porción');
  });

  test('atrasado solo si sigue activo y ya pasó la hora', () => {
    const despues = new Date('2027-01-10T20:00:00.000Z');
    expect(estaAtrasado(pedido(), despues)).toBe(true);
    expect(estaAtrasado(pedido({ estado: 'entregado' }), despues)).toBe(false);
    expect(estaAtrasado(pedido(), new Date('2027-01-10T18:00:00.000Z'))).toBe(false);
  });

  test('contar usa singular o plural', () => {
    expect(contar(1, 'pedido', 'pedidos')).toBe('1 pedido');
    expect(contar(0, 'pedido', 'pedidos')).toBe('0 pedidos');
  });
});

describe('filtros de las pestañas de Pedidos', () => {
  test('Activos pide los estados por entregar', () => {
    expect(filtrosDePestana('Activos', '2027-01-10', '')).toEqual({
      estado: ['pendiente', 'en_proceso', 'listo'], limite: 100, busqueda: undefined,
    });
  });

  test('Hoy va de la medianoche local a la siguiente, sin cancelados', () => {
    expect(filtrosDePestana('Hoy', '2027-01-10', '  ana ')).toEqual({
      estado: ['pendiente', 'en_proceso', 'listo', 'entregado'],
      desde: new Date(2027, 0, 10).toISOString(),
      hasta: new Date(2027, 0, 11).toISOString(),
      busqueda: 'ana',
      limite: 100,
    });
  });

  test('Historial muestra cerrados del más reciente al más antiguo', () => {
    expect(filtrosDePestana('Historial', '2027-01-10', 'DJ-1001')).toEqual(expect.objectContaining({
      estado: ['entregado', 'cancelado'], orden: 'desc', busqueda: 'DJ-1001',
    }));
  });
});
