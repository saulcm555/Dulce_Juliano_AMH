import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, renderHook } from '@testing-library/react-native';
import FeriadosScreen from '../src/screens/FeriadosScreen';
import AvisoFeriado from '../src/components/AvisoFeriado';
import { useFeriados } from '../src/hooks/useFeriados';
import { consultarFeriados } from '../src/servicios/feriados';

jest.mock('../src/servicios/feriados', () => ({
  ...jest.requireActual('../src/servicios/feriados'), consultarFeriados: jest.fn(),
}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

beforeEach(() => {
  consultarFeriados.mockReset();
});
afterEach(() => jest.restoreAllMocks());

test('ofrece próximos feriados del año actual y del siguiente sin mostrar los pasados', async () => {
  const anio = new Date().getFullYear();
  consultarFeriados.mockResolvedValueOnce([
    { fecha: `${anio - 1}-01-01`, nombre: 'Pasado' }, { fecha: `${anio}-12-31`, nombre: 'Christmas Day' },
  ]).mockResolvedValueOnce([{ fecha: `${anio + 1}-01-01`, nombre: "New Year's Day" }]);
  const vista = await render(<FeriadosScreen />);
  expect(await vista.findByText('Navidad')).toBeTruthy();
  expect(vista.queryByText('Pasado')).toBeNull();
  await fireEvent.press(vista.getByRole('tab', { name: `Feriados de ${anio + 1}` }));
  expect(await vista.findByText('Año Nuevo')).toBeTruthy();
  expect(vista.queryByText('Navidad')).toBeNull();
  expect(consultarFeriados).toHaveBeenLastCalledWith(anio + 1, expect.anything());
});

test('muestra carga, error, reintento y lista vacía', async () => {
  let fallar;
  consultarFeriados.mockImplementationOnce(() => new Promise((_r, reject) => { fallar = reject; }))
    .mockResolvedValueOnce([]);
  const vista = await render(<FeriadosScreen />);
  expect(vista.getByText('Buscando las próximas fechas…')).toBeTruthy();
  expect(vista.getByRole('button', { name: 'Actualizar feriados' })).toBeDisabled();
  await act(() => fallar(new Error('No se pudieron consultar los feriados.')));
  expect(vista.getByText('No se pudieron consultar los feriados.')).toBeTruthy();
  await fireEvent.press(vista.getByRole('button', { name: 'Reintentar' }));
  expect(await vista.findByText(/Ya no quedan feriados este año/)).toBeTruthy();
});

test('muestra solo tres fechas, permite ampliar sin consultar y reinicia al cambiar de año', async () => {
  const anio = new Date().getFullYear() + 1;
  const datos = ['New Year\'s Day', 'Carnival', 'Good Friday', 'Christmas Day', 'Independence of Cuenca']
    .map((nombre, i) => ({ nombre, fecha: `${anio}-12-${20 + i}` }));
  consultarFeriados.mockResolvedValue(datos);
  const vista = await render(<FeriadosScreen />);
  await fireEvent.press(vista.getByRole('tab', { name: `Feriados de ${anio}` }));
  expect(await vista.findByText('Mostrando 3 de 5 próximas fechas')).toBeTruthy();
  expect(vista.queryByText('Navidad')).toBeNull();
  await fireEvent.press(vista.getByRole('button', { name: 'Ver 2 fechas más' }));
  expect(await vista.findByText('Navidad')).toBeTruthy();
  expect(vista.getByText('Mostrando 5 de 5 próximas fechas')).toBeTruthy();
  expect(consultarFeriados).toHaveBeenCalledTimes(2);
  await fireEvent.press(vista.getByRole('tab', { name: `Feriados de ${anio - 1}` }));
  expect(await vista.findByText('Mostrando 3 de 5 próximas fechas')).toBeTruthy();
  expect(vista.queryByText(/Nager|API|HTTPS|v4/)).toBeNull();
});

test('no consulta hasta tener fecha; usa el día local incluso cerca de medianoche', async () => {
  consultarFeriados.mockResolvedValue([{ fecha: '2027-01-01', nombre: "New Year's Day" }]);
  const vista = await render(<AvisoFeriado fecha={null} />);
  expect(consultarFeriados).not.toHaveBeenCalled();
  await vista.rerender(<AvisoFeriado fecha={new Date(2027, 0, 1, 23, 59)} />);
  expect(await vista.findByText('La entrega coincide con un feriado nacional')).toBeTruthy();
  await vista.rerender(<AvisoFeriado fecha={new Date(2027, 0, 2, 0, 1)} />);
  expect(vista.queryByText('La entrega coincide con un feriado nacional')).toBeNull();
  expect(vista.getByText(/No hay un feriado nacional registrado/)).toBeTruthy();
  expect(consultarFeriados).toHaveBeenCalledTimes(1);
});

test('si falla la comprobación no afirma que la fecha no sea feriado y ofrece reintento', async () => {
  consultarFeriados.mockRejectedValueOnce(new Error('Sin conexión.')).mockResolvedValueOnce([]);
  const vista = await render(<AvisoFeriado fecha={new Date(2027, 0, 1)} />);
  expect(await vista.findByText(/La fecha no pudo verificarse/)).toBeTruthy();
  expect(vista.queryByText(/No hay un feriado nacional registrado/)).toBeNull();
  await fireEvent.press(vista.getByRole('button', { name: 'Reintentar' }));
  expect(await vista.findByText(/No hay un feriado nacional registrado/)).toBeTruthy();
});

test('al cambiar de año cancela la consulta e ignora respuestas tardías; al salir cancela también', async () => {
  let completar;
  consultarFeriados.mockImplementationOnce(() => new Promise((resolve) => { completar = resolve; }))
    .mockResolvedValueOnce([{ fecha: '2028-01-01', nombre: 'Año nuevo 2028' }]);
  const vista = await renderHook(({ anio }) => useFeriados(anio), { initialProps: { anio: 2027 } });
  const primera = consultarFeriados.mock.calls[0][1].signal;
  await vista.rerender({ anio: 2028 });
  expect(primera.aborted).toBe(true);
  await act(() => completar([{ fecha: '2027-01-01', nombre: 'Viejo' }]));
  expect(vista.result.current.datos[0].nombre).toBe('Año nuevo 2028');
  const segunda = consultarFeriados.mock.calls[1][1].signal;
  await vista.unmount();
  expect(segunda.aborted).toBe(true);
});
