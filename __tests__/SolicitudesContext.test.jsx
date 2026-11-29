import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, renderHook, waitFor } from '@testing-library/react-native';
import FormularioSolicitud from '../src/components/FormularioSolicitud';
import ListaSolicitudes from '../src/components/ListaSolicitudes';
import {
  SolicitudesProvider,
  useSolicitudes,
  validarDatosSolicitud,
} from '../src/contexto/SolicitudesContext';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('@react-native-vector-icons/ionicons', () => ({ Ionicons: () => null }));

const CLAVE = '@dulce_juliano/solicitudes';
const DATOS = { cliente: 'María Zambrano', descripcion: 'Pastel de chocolate, 20 porciones' };
const GUARDADA = {
  id: 'SOL-1',
  cliente: 'Luis Vera',
  descripcion: 'Bocaditos, 60 unidades',
  creadaEn: '2026-11-18T10:00:00.000Z',
};

beforeEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
});

async function leerGuardadas() {
  return JSON.parse(await AsyncStorage.getItem(CLAVE));
}

/** Monta el hook y espera a que termine la lectura inicial del almacenamiento. */
async function renderizarHook() {
  const hook = await renderHook(() => useSolicitudes(), { wrapper: SolicitudesProvider });
  await waitFor(() => expect(hook.result.current.cargando).toBe(false));
  return hook;
}

describe('validarDatosSolicitud', () => {
  test.each([
    [{ cliente: '', descripcion: 'Pastel' }, 'Ingresa el nombre del cliente.'],
    [{ cliente: '   ', descripcion: 'Pastel' }, 'Ingresa el nombre del cliente.'],
    [{ cliente: 'Ana', descripcion: '  ' }, 'Describe la solicitud.'],
    [{ cliente: undefined, descripcion: undefined }, 'Ingresa el nombre del cliente.'],
  ])('rechaza %j', (datos, mensaje) => {
    expect(validarDatosSolicitud(datos)).toBe(mensaje);
  });

  test('acepta datos completos', () => {
    expect(validarDatosSolicitud(DATOS)).toBeNull();
  });
});

describe('SolicitudesProvider', () => {
  test('empieza sin solicitudes', async () => {
    const { result } = await renderizarHook();

    expect(result.current.solicitudes).toEqual([]);
    expect(result.current.total).toBe(0);
  });

  test('agrega una solicitud con id, fecha y textos sin espacios sobrantes', async () => {
    const { result } = await renderizarHook();

    await act(() => {
      result.current.agregarSolicitud({ cliente: '  Ana  ', descripcion: ' Torta ' });
    });

    expect(result.current.total).toBe(1);
    expect(result.current.solicitudes[0]).toEqual({
      id: expect.any(String),
      cliente: 'Ana',
      descripcion: 'Torta',
      creadaEn: expect.any(String),
    });
  });

  test('genera ids distintos aunque se registren en el mismo instante', async () => {
    const { result } = await renderizarHook();

    await act(() => {
      result.current.agregarSolicitud(DATOS);
      result.current.agregarSolicitud(DATOS);
    });

    const [primera, segunda] = result.current.solicitudes;
    expect(result.current.total).toBe(2);
    expect(primera.id).not.toBe(segunda.id);
  });

  test('no guarda datos inválidos', async () => {
    const { result } = await renderizarHook();

    await expect(
      act(() => {
        result.current.agregarSolicitud({ cliente: '', descripcion: '' });
      })
    ).rejects.toThrow('Ingresa el nombre del cliente.');
    expect(result.current.total).toBe(0);
  });

  test('elimina solo la solicitud indicada', async () => {
    const { result } = await renderizarHook();
    await act(() => {
      result.current.agregarSolicitud({ cliente: 'Ana', descripcion: 'Torta' });
      result.current.agregarSolicitud({ cliente: 'Luis', descripcion: 'Bocaditos' });
    });
    const idAna = result.current.solicitudes.find((s) => s.cliente === 'Ana').id;

    await act(() => result.current.eliminarSolicitud(idAna));

    expect(result.current.total).toBe(1);
    expect(result.current.solicitudes[0].cliente).toBe('Luis');
  });

  test('eliminar un id inexistente no cambia la lista', async () => {
    const { result } = await renderizarHook();
    await act(() => {
      result.current.agregarSolicitud(DATOS);
    });

    await act(() => result.current.eliminarSolicitud('no-existe'));

    expect(result.current.total).toBe(1);
  });

  test('useSolicitudes fuera del Provider lanza un error claro', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(renderHook(() => useSolicitudes())).rejects.toThrow(
      'useSolicitudes debe usarse dentro de SolicitudesProvider.'
    );
  });
});

describe('formulario y lista comparten el estado', () => {
  async function renderizarPantalla() {
    const vista = await render(
      <SolicitudesProvider>
        <FormularioSolicitud />
        <ListaSolicitudes />
      </SolicitudesProvider>
    );
    await waitFor(() => expect(vista.queryByText('Cargando solicitudes guardadas…')).toBeNull());
    return vista;
  }

  test('registrar en el formulario actualiza la lista y el total', async () => {
    const vista = await renderizarPantalla();
    expect(vista.getByText('Total de solicitudes: 0')).toBeTruthy();
    expect(vista.getByText('Aún no hay solicitudes registradas.')).toBeTruthy();

    await fireEvent.changeText(vista.getByLabelText('Nombre del cliente'), DATOS.cliente);
    await fireEvent.changeText(vista.getByLabelText('Descripción de la solicitud'), DATOS.descripcion);
    await fireEvent.press(vista.getByText('Registrar solicitud'));

    expect(vista.getByText('Total de solicitudes: 1')).toBeTruthy();
    expect(vista.getByText(DATOS.cliente)).toBeTruthy();
    expect(vista.getByText(DATOS.descripcion)).toBeTruthy();
    expect(vista.getByLabelText('Nombre del cliente').props.value).toBe('');
  });

  test('eliminar desde la lista actualiza el total', async () => {
    const vista = await renderizarPantalla();
    await fireEvent.changeText(vista.getByLabelText('Nombre del cliente'), DATOS.cliente);
    await fireEvent.changeText(vista.getByLabelText('Descripción de la solicitud'), DATOS.descripcion);
    await fireEvent.press(vista.getByText('Registrar solicitud'));

    await fireEvent.press(vista.getByLabelText(`Eliminar solicitud de ${DATOS.cliente}`));

    expect(vista.getByText('Total de solicitudes: 0')).toBeTruthy();
    expect(vista.queryByText(DATOS.cliente)).toBeNull();
  });

  test('muestra el error de validación y no registra', async () => {
    const vista = await renderizarPantalla();

    await fireEvent.changeText(vista.getByLabelText('Nombre del cliente'), 'Ana');
    await fireEvent.press(vista.getByText('Registrar solicitud'));

    expect(vista.getByText('Describe la solicitud.')).toBeTruthy();
    expect(vista.getByText('Total de solicitudes: 0')).toBeTruthy();
  });
});

describe('persistencia con AsyncStorage', () => {
  test('carga las solicitudes guardadas al iniciar', async () => {
    await AsyncStorage.setItem(CLAVE, JSON.stringify([GUARDADA]));

    const { result } = await renderizarHook();

    expect(result.current.solicitudes).toEqual([GUARDADA]);
    expect(result.current.total).toBe(1);
  });

  test('guarda en el dispositivo al agregar y al eliminar', async () => {
    const { result } = await renderizarHook();

    await act(() => {
      result.current.agregarSolicitud(DATOS);
    });
    await waitFor(async () => expect(await leerGuardadas()).toHaveLength(1));
    expect((await leerGuardadas())[0]).toMatchObject(DATOS);

    await act(() => result.current.eliminarSolicitud(result.current.solicitudes[0].id));
    await waitFor(async () => expect(await leerGuardadas()).toEqual([]));
  });

  test('no sobrescribe lo guardado con la lista vacía inicial', async () => {
    await AsyncStorage.setItem(CLAVE, JSON.stringify([GUARDADA]));

    await renderizarHook();

    expect(await leerGuardadas()).toEqual([GUARDADA]);
  });

  test('conserva lo registrado mientras todavía se leía el almacenamiento', async () => {
    let terminarLectura;
    jest.spyOn(AsyncStorage, 'getItem').mockImplementationOnce(
      () => new Promise((resolver) => { terminarLectura = resolver; })
    );
    const { result } = await renderHook(() => useSolicitudes(), { wrapper: SolicitudesProvider });
    expect(result.current.cargando).toBe(true);

    await act(() => {
      result.current.agregarSolicitud(DATOS);
    });
    await act(async () => terminarLectura(JSON.stringify([GUARDADA])));

    await waitFor(() => expect(result.current.cargando).toBe(false));
    expect(result.current.solicitudes.map((s) => s.cliente)).toEqual([DATOS.cliente, GUARDADA.cliente]);
  });

  test('con datos guardados corruptos empieza vacío, avisa y no los sobrescribe', async () => {
    await AsyncStorage.setItem(CLAVE, '{no es json');
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const { result } = await renderizarHook();

    expect(result.current.solicitudes).toEqual([]);
    expect(result.current.errorAlmacenamiento).toBe(
      'No se pudieron recuperar las solicitudes guardadas. Los cambios no se guardarán.'
    );

    await act(() => {
      result.current.agregarSolicitud(DATOS);
    });
    expect(result.current.total).toBe(1);
    expect(await AsyncStorage.getItem(CLAVE)).toBe('{no es json');
  });

  test('si falla el guardado lo informa sin perder la solicitud en pantalla', async () => {
    const { result } = await renderizarHook();
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValue(new Error('Disco lleno'));
    jest.spyOn(console, 'error').mockImplementation(() => {});

    await act(() => {
      result.current.agregarSolicitud(DATOS);
    });

    await waitFor(() =>
      expect(result.current.errorAlmacenamiento).toBe(
        'No se pudieron guardar las solicitudes en el dispositivo.'
      )
    );
    expect(result.current.total).toBe(1);
  });
});
