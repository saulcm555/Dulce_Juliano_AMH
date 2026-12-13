import { afterEach, expect, jest, test } from '@jest/globals';
import { consultarFeriados, ERROR_CONEXION_FERIADOS, ERROR_TIEMPO_FERIADOS, TIEMPO_LIMITE_FERIADOS_MS } from '../src/servicios/feriados';

const feriado = (cambios = {}) => ({
  date: '2027-01-01', name: "New Year's Day", countryCode: 'EC', nationalHoliday: true,
  subdivisionCodes: null, holidayTypes: ['Public'], ...cambios,
});
const respuesta = (datos) => ({ ok: true, json: async () => datos });
afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });

test('consulta v4 sin credenciales; normaliza, ordena y excluye feriados regionales y no públicos', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta([
    feriado({ date: '2027-12-25', name: 'Christmas Day' }), feriado(), feriado(),
    feriado({ nationalHoliday: false, subdivisionCodes: ['EC-P'] }),
    feriado({ holidayTypes: ['Observance'] }),
  ]));
  await expect(consultarFeriados(2027)).resolves.toEqual([
    { fecha: '2027-01-01', nombre: "New Year's Day" }, { fecha: '2027-12-25', nombre: 'Christmas Day' },
  ]);
  expect(fetch).toHaveBeenCalledWith('https://nagerholidays.com/api/v4/Holidays/EC/2027', {
    signal: expect.anything(), headers: { Accept: 'application/json' }, credentials: 'omit',
  });
});

test.each([
  {}, [feriado({ date: '2027-02-30' })], [feriado({ date: '2026-01-01' })],
  [feriado({ countryCode: 'US' })], [feriado({ name: '' })], [feriado({ nationalHoliday: 'true' })],
  [feriado({ holidayTypes: null })], [null],
])('rechaza datos inesperados: %j', async (datos) => {
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta(datos));
  await expect(consultarFeriados(2027)).rejects.toThrow('datos inesperados');
});

test('distingue una lista vacía válida', async () => {
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta([]));
  await expect(consultarFeriados(2027)).resolves.toEqual([]);
});

test.each(['red', 'HTTP', 'JSON'])('ofrece un error recuperable de %s', async (tipo) => {
  const fetch = jest.spyOn(globalThis, 'fetch');
  if (tipo === 'red') fetch.mockRejectedValue(new TypeError('network'));
  else if (tipo === 'HTTP') fetch.mockResolvedValue({ ok: false, status: 503 });
  else fetch.mockResolvedValue({ ok: true, json: async () => { throw new Error('JSON inválido'); } });
  await expect(consultarFeriados(2027)).rejects.toThrow(ERROR_CONEXION_FERIADOS);
});

test.each(['cabeceras', 'cuerpo'])('corta la espera también al leer %s y limpia el temporizador', async (etapa) => {
  jest.useFakeTimers();
  let signal;
  jest.spyOn(globalThis, 'fetch').mockImplementation((_url, opciones) => {
    signal = opciones.signal;
    const pendiente = () => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('abort'))));
    return etapa === 'cuerpo' ? Promise.resolve({ ok: true, json: pendiente }) : pendiente();
  });
  const consulta = consultarFeriados(2027);
  const comprobacion = expect(consulta).rejects.toThrow(ERROR_TIEMPO_FERIADOS);
  await jest.advanceTimersByTimeAsync(TIEMPO_LIMITE_FERIADOS_MS);
  await comprobacion;
  expect(signal.aborted).toBe(true);
  expect(jest.getTimerCount()).toBe(0);
});

test('cancela desde la pantalla sin confundir la cancelación con un fallo de red', async () => {
  const controlador = new AbortController();
  jest.spyOn(globalThis, 'fetch').mockImplementation((_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('abort')));
  }));
  const consulta = consultarFeriados(2027, { signal: controlador.signal });
  controlador.abort();
  await expect(consulta).rejects.toMatchObject({ name: 'AbortError' });
});

test('no consulta años inválidos', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch');
  await expect(consultarFeriados(NaN)).rejects.toThrow('año');
  expect(fetch).not.toHaveBeenCalled();
});
