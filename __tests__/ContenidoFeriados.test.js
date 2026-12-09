import { expect, test } from '@jest/globals';
import { contenidoFeriado, tiempoHastaFeriado } from '../src/utils/feriados';

test.each([
  ["New Year's Day", 'Año Nuevo'], ['Carnival', 'Carnaval'], ['Good Friday', 'Viernes Santo'],
  ["International Workers' Day", 'Día del Trabajo'], ['The Battle of Pichincha', 'Batalla de Pichincha'],
  ['Declaration of Independence of Quito', 'Primer Grito de Independencia'],
  ['Independence of Guayaquil', 'Independencia de Guayaquil'], ["All Souls’ Day", 'Día de los Difuntos'],
  ['Independence of Cuenca', 'Independencia de Cuenca'], ['Christmas Day', 'Navidad'],
])('presenta %s en español sin cambiar las fechas del calendario', (original, nombre) => {
  expect(contenidoFeriado(original).nombre).toBe(nombre);
  expect(contenidoFeriado(original).consejo.length).toBeGreaterThan(30);
});

test('un nombre desconocido no filtra inglés ni inventa un feriado', () => {
  expect(contenidoFeriado('Unknown holiday').nombre).toBe('Feriado nacional');
});

test('calcula cercanía al cambiar de mes y año', () => {
  expect(tiempoHastaFeriado('2027-01-01', '2027-01-01')).toBe('Hoy');
  expect(tiempoHastaFeriado('2027-01-01', '2026-12-31')).toBe('Mañana');
  expect(tiempoHastaFeriado('2027-01-01', '2026-12-30')).toBe('En 2 días');
});
