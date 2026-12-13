import { expect, jest, test } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { usePaginacion } from '../src/hooks/usePaginacion';

jest.mock('../src/contexto/NegocioContext', () => ({ useNegocio: () => ({ revisarErrorSesion: jest.fn() }) }));

const pagina = (numero) => ({
  datos: Array.from({ length: numero === 3 ? 5 : 100 }, (_, i) => ({ id: (numero - 1) * 100 + i + 1 })),
  paginacion: { pagina: numero, total: 205, limite: 100 },
});

test('205 registros se recorren una sola vez y una nueva consulta descarta páginas anteriores', async () => {
  const listar = jest.fn(async ({ pagina: numero }) => pagina(numero));
  const { result, rerender } = await renderHook((base) => usePaginacion({ datos: base }, {}, listar), { initialProps: pagina(1) });
  await act(async () => { await Promise.all([result.current.cargar(), result.current.cargar()]); });
  expect(result.current.datos).toHaveLength(200);
  await act(() => result.current.cargar());
  expect(result.current.datos).toHaveLength(205);
  expect(result.current.hayMas).toBe(false);
  expect(listar).toHaveBeenCalledTimes(2);
  await rerender(pagina(1));
  expect(result.current.datos).toHaveLength(100);
});
