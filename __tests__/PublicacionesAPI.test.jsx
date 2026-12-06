import { afterEach, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';
import PublicacionesAPI from '../src/screens/PublicacionesAPI';

const publicaciones = Array.from({ length: 5 }, (_, i) => ({
  id: i + 1, title: `Título ${i + 1}`, body: `Contenido ${i + 1}`,
}));
const respuestaCorrecta = { ok: true, json: async () => publicaciones };

afterEach(() => jest.restoreAllMocks());

test('muestra la carga y después los cinco títulos con sus contenidos', async () => {
  let completar;
  const consulta = jest.spyOn(globalThis, 'fetch').mockImplementationOnce(
    () => new Promise((resolve) => { completar = resolve; })
  );
  const vista = await render(<PublicacionesAPI />);
  expect(vista.getByText('Cargando publicaciones…')).toBeTruthy();
  expect(vista.getByRole('button', { name: 'Volver a consultar' })).toBeDisabled();
  expect(consulta).toHaveBeenCalledWith(
    'https://jsonplaceholder.typicode.com/posts?_limit=5', expect.objectContaining({ signal: expect.anything() })
  );
  await act(() => completar(respuestaCorrecta));
  for (const { title, body } of publicaciones) {
    expect(vista.getByText(title)).toBeTruthy();
    expect(vista.getByText(body)).toBeTruthy();
  }
  expect(vista.queryByText('Cargando publicaciones…')).toBeNull();
});

test.each(['red', 'HTTP'])('recupera cinco publicaciones sin duplicados tras un error de %s', async (tipo) => {
  const consulta = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuestaCorrecta);
  if (tipo === 'red') consulta.mockRejectedValueOnce(new TypeError('Sin conexión'));
  else consulta.mockResolvedValueOnce({ ok: false, status: 503 });
  consulta.mockResolvedValueOnce(respuestaCorrecta);

  const vista = await render(<PublicacionesAPI />);
  await vista.findByText('Título 5');
  const boton = vista.getByRole('button', { name: 'Volver a consultar' });
  await fireEvent.press(boton);
  expect(await vista.findByRole('alert')).toBeTruthy();
  expect(vista.queryByText('Cargando publicaciones…')).toBeNull();
  await fireEvent.press(boton);
  await vista.findByText('Título 5');
  expect(vista.getAllByRole('header')).toHaveLength(5);
  expect(vista.queryByRole('alert')).toBeNull();
  expect(consulta).toHaveBeenCalledTimes(3);
});
