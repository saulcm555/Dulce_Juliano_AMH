import { afterEach, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';
import PublicacionesAPI from '../src/screens/PublicacionesAPI';

const publicaciones = Array.from({ length: 5 }, (_, i) => ({
  id: i + 1, title: `Título ${i + 1}`, body: `Contenido ${i + 1}`,
}));
const respuestaCorrecta = { ok: true, json: async () => publicaciones };

afterEach(() => jest.restoreAllMocks());

test('muestra los consejos en español y permite consultar los cinco registros originales', async () => {
  let completar;
  const consulta = jest.spyOn(globalThis, 'fetch').mockImplementationOnce(
    () => new Promise((resolve) => { completar = resolve; })
  );
  const vista = await render(<PublicacionesAPI />);
  expect(vista.getByText('Cargando la guía…')).toBeTruthy();
  expect(vista.getByRole('button', { name: 'Volver a consultar' })).toBeDisabled();
  expect(consulta).toHaveBeenCalledWith(
    'https://jsonplaceholder.typicode.com/posts?_limit=5', expect.objectContaining({ signal: expect.anything() })
  );
  await act(() => completar(respuestaCorrecta));
  expect(vista.getAllByRole('header')).toHaveLength(5);
  expect(vista.getByText('¿Para cuántas personas es el pastel?')).toBeTruthy();
  expect(vista.queryByText(publicaciones[0].title)).toBeNull();
  await fireEvent.press(vista.getByRole('button', { name: 'Ver publicaciones originales' }));
  for (const { title, body } of publicaciones) {
    expect(vista.getByText(title)).toBeTruthy();
    expect(vista.getByText(body)).toBeTruthy();
  }
  await fireEvent.press(vista.getByRole('button', { name: 'Volver a los consejos' }));
  expect(vista.getByText('Revisa el anticipo y el saldo')).toBeTruthy();
  expect(vista.queryByText(publicaciones[0].body)).toBeNull();
  expect(consulta).toHaveBeenCalledTimes(1);
});

test('respeta los registros recibidos aunque cambie el orden o aparezca un ID sin consejo', async () => {
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
    ok: true,
    json: async () => [publicaciones[3], { id: 99, title: 'Otro registro', body: 'Texto de origen' }],
  });
  const vista = await render(<PublicacionesAPI />);
  await vista.findByText('Revisa el anticipo y el saldo');
  const encabezados = vista.getAllByRole('header');
  expect(encabezados).toHaveLength(2);
  expect(encabezados[0]).toHaveTextContent('Revisa el anticipo y el saldo');
  expect(encabezados[1]).toHaveTextContent('Otro registro');
});

test.each(['red', 'HTTP'])('recupera cinco publicaciones sin duplicados tras un error de %s', async (tipo) => {
  const consulta = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuestaCorrecta);
  if (tipo === 'red') consulta.mockRejectedValueOnce(new TypeError('Sin conexión'));
  else consulta.mockResolvedValueOnce({ ok: false, status: 503 });
  consulta.mockResolvedValueOnce(respuestaCorrecta);

  const vista = await render(<PublicacionesAPI />);
  await vista.findByText('Confirma quién recibe el pedido');
  const boton = vista.getByRole('button', { name: 'Volver a consultar' });
  await fireEvent.press(boton);
  expect(await vista.findByRole('alert')).toBeTruthy();
  expect(vista.queryByText('Cargando la guía…')).toBeNull();
  await fireEvent.press(boton);
  await vista.findByText('Confirma quién recibe el pedido');
  expect(vista.getAllByRole('header')).toHaveLength(5);
  expect(vista.queryByRole('alert')).toBeNull();
  expect(consulta).toHaveBeenCalledTimes(3);
});
