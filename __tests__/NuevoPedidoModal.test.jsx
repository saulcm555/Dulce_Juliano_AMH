import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import { isRunningInExpoGo } from 'expo';
import { Alert, Platform } from 'react-native';
import NuevoPedidoModal, { mensajeGuardado } from '../src/components/NuevoPedidoModal';
import RegistroPedido from '../src/components/RegistroPedido';
import { NegocioProvider } from '../src/contexto/NegocioContext';
import NotificacionesPush from '../src/screens/NotificacionesPush';
import { ErrorApi } from '../src/servicios/api';
import { crearCliente, listarClientes } from '../src/servicios/clientes';
import { crearPedido, subirImagen } from '../src/servicios/pedidos';
import { consultarFeriados } from '../src/servicios/feriados';

jest.mock('expo', () => ({ ...jest.requireActual('expo'), isRunningInExpoGo: jest.fn() }));
jest.mock('../src/servicios/feriados', () => ({ consultarFeriados: jest.fn() }));

/** Día (10 de mayo de 2099) y hora (15:30) que "elige" el selector nativo simulado. */
const ENTREGA = new Date(2099, 4, 10, 15, 30);

jest.mock('@react-native-vector-icons/ionicons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default
);
// El selector de @expo/ui es nativo; en la prueba es un botón que devuelve una fecha fija.
jest.mock('@expo/ui/community/datetime-picker', () => {
  const { Pressable, Text } = require('react-native');
  return {
    DateTimePicker: ({ mode, onValueChange }) => (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Selector nativo ${mode}`}
        onPress={() => onValueChange({}, mode === 'date' ? new Date(2099, 4, 10) : new Date(2000, 0, 1, 15, 30))}
      >
        <Text>{mode}</Text>
      </Pressable>
    ),
  };
});
jest.mock('../src/contexto/AccesoLocal', () => ({ useSesion: () => ({ validarSesion: jest.fn() }) }));
jest.mock('../src/servicios/clientes', () => ({ listarClientes: jest.fn(), crearCliente: jest.fn() }));
jest.mock('../src/servicios/pedidos', () => ({
  ...jest.requireActual('../src/servicios/pedidos'),
  crearPedido: jest.fn(),
  subirImagen: jest.fn(),
}));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { eas: { projectId: 'proyecto-prueba' } } } },
}));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { MAX: 5 },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
}));

const cliente = { id: 4, nombreCompleto: 'María Zambrano', telefono: '0991234214', pedidosActivos: 0 };

beforeEach(() => {
  jest.clearAllMocks();
  consultarFeriados.mockResolvedValue([]);
  isRunningInExpoGo.mockReturnValue(false);
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  listarClientes.mockResolvedValue({ datos: [cliente], paginacion: { pagina: 1, limite: 5, total: 1 } });
  Notifications.getPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Notifications.setNotificationChannelAsync.mockResolvedValue(null);
  Notifications.scheduleNotificationAsync.mockResolvedValue('notificacion-1');
  Notifications.getExpoPushTokenAsync.mockResolvedValue({ data: 'ExponentPushToken[prueba]' });
  ImagePicker.launchImageLibraryAsync.mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file:///pastel.jpg', width: 100, height: 100 }],
  });
});

afterEach(() => jest.restoreAllMocks());

/** @param {Partial<{ alCerrar: () => void, alGuardar: (...args: any[]) => Promise<any> }>} [props] */
function abrir(props = {}) {
  return render(
    <NegocioProvider alSesionVencida={jest.fn()}>
      <NuevoPedidoModal alCerrar={jest.fn()} {...props} />
    </NegocioProvider>
  );
}

const continuar = () => fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
const abrirPaso = (titulo) => fireEvent.press(screen.getByRole('button', { name: new RegExp(`^Paso \\d: ${titulo}`) }));

/** Producto, entrega y pago; deja el formulario listo para guardar. */
async function llenarDesdeProducto({ abono, metodo, conFoto } = {}) {
  await fireEvent.changeText(screen.getByLabelText('Sabor'), 'Chocolate');
  await fireEvent.changeText(screen.getByLabelText('Porciones'), '20');
  await fireEvent.changeText(screen.getByLabelText('Diseño o decoración'), 'Crema rosa');
  if (conFoto) await fireEvent.press(screen.getByLabelText('Elegir de galería: Referencia del pastel'));
  await continuar();
  if (Platform.OS === 'web') {
    await fireEvent.changeText(screen.getByLabelText('Fecha de entrega, año-mes-día'), '2099-05-10');
    await fireEvent.changeText(screen.getByLabelText('Hora de entrega, horas y minutos'), '15:30');
  } else {
    await fireEvent.press(screen.getByLabelText('Fecha de entrega: Elegir fecha'));
    await fireEvent.press(screen.getByLabelText('Selector nativo date'));
    await fireEvent.press(screen.getByLabelText('Hora de entrega: 10:00'));
    await fireEvent.press(screen.getByLabelText('Selector nativo time'));
  }
  await continuar();
  await fireEvent.changeText(screen.getByLabelText('Costo total (USD)'), '35');
  if (abono) await fireEvent.changeText(screen.getByLabelText('Abono inicial (opcional)'), abono);
  if (metodo) await fireEvent.press(screen.getByRole('radio', { name: metodo }));
  await continuar();
}

/** Llena los campos obligatorios con un cliente existente y una entrega el 10 de mayo de 2099 a las 15:30. */
async function llenarFormulario(opciones) {
  await fireEvent.press(await screen.findByLabelText('Elegir a María Zambrano'));
  await continuar();
  await llenarDesdeProducto(opciones);
}

const pedidoEsperado = {
  clienteId: 4,
  tipoProducto: 'Pastel',
  sabor: 'Chocolate',
  porciones: 20,
  diseno: 'Crema rosa',
  fechaEntrega: ENTREGA.toISOString(),
  costoTotal: 35,
};

describe('formulario', () => {
  test('empieza en Cliente y no deja avanzar sin completarlo', async () => {
    await abrir();
    await screen.findByLabelText('Elegir a María Zambrano');
    expect(screen.getByRole('button', { name: /^Paso 2: Producto/ })).toBeDisabled();
    expect(screen.queryByLabelText('Sabor')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Guardar pedido' })).toBeNull();

    await continuar();

    expect(screen.getByText('Elige un cliente o registra uno nuevo.')).toBeTruthy();
    expect(screen.queryByLabelText('Sabor')).toBeNull();
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  test('al completar un paso lo cierra con un resumen y abre el siguiente', async () => {
    await abrir();
    await fireEvent.press(await screen.findByLabelText('Elegir a María Zambrano'));
    await continuar();

    expect(screen.getByRole('button', { name: 'Paso 1: Cliente. Completo. María Zambrano' })).toBeCollapsed();
    expect(screen.getByRole('button', { name: /^Paso 2: Producto/ })).toBeExpanded();

    await continuar();
    expect(screen.getByText('Describe el diseño o la decoración.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Diseño o decoración'), 'Flores');
    expect(screen.queryByText('Describe el diseño o la decoración.')).toBeNull();
  });

  test('se puede volver a un paso anterior sin perder lo escrito', async () => {
    await abrir();
    await llenarFormulario({ abono: '15' });
    await abrirPaso('Producto');
    expect(screen.getByLabelText('Sabor').props.value).toBe('Chocolate');
    await abrirPaso('Producto');
    expect(screen.queryByLabelText('Sabor')).toBeNull();
    expect(screen.getByText('Pastel · Chocolate · 20 porciones')).toBeTruthy();
    expect(screen.getByText('$35,00 · saldo $20,00')).toBeTruthy();
  });

  test('la referencia va en Producto y el comprobante, solo, en el último paso', async () => {
    await abrir();
    await llenarFormulario({ conFoto: true });
    expect(screen.getByText('Pastel · Chocolate · 20 porciones · con foto')).toBeTruthy();
    await abrirPaso('Comprobante');
    expect(screen.getByLabelText('Elegir de galería: Comprobante de pago')).toBeTruthy();
    expect(screen.queryByLabelText('Elegir de galería: Referencia del pastel')).toBeNull();
    await abrirPaso('Producto');
    expect(screen.getByLabelText('Vista previa: Referencia del pastel')).toBeTruthy();
  });

  test('si después se borra un dato no guarda: abre ese paso y lo marca', async () => {
    const guardar = jest.fn();
    await abrir({ alGuardar: guardar });
    await llenarFormulario();
    await abrirPaso('Producto');
    await fireEvent.changeText(screen.getByLabelText('Sabor'), '');
    await abrirPaso('Pago');

    await fireEvent.press(screen.getByRole('button', { name: 'Guardar pedido' }));

    expect(guardar).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith('Revisa el pedido', expect.stringContaining('campos marcados'));
    expect(screen.getByLabelText('Sabor')).toBeTruthy();
    expect(screen.getByText('Es obligatorio.')).toBeTruthy();
  });

  test('el selector une el día y la hora elegidos', async () => {
    await abrir();
    await llenarFormulario();
    await abrirPaso('Entrega');
    await fireEvent.press(screen.getByLabelText(/^Fecha de entrega: /));
    await fireEvent.press(screen.getByLabelText('Selector nativo date'));
    expect(screen.getByLabelText(/^Fecha de entrega: \S+ 10 may 2099$/)).toBeTruthy();
    expect(screen.queryByLabelText('Selector nativo date')).toBeNull();
    await fireEvent.press(screen.getByLabelText(/^Hora de entrega: /));
    await fireEvent.press(screen.getByLabelText('Selector nativo time'));
    expect(screen.getByLabelText('Hora de entrega: 15:30')).toBeTruthy();
    expect(screen.getByLabelText(/^Fecha de entrega: \S+ 10 may 2099$/)).toBeTruthy();
  });

  test('muestra el saldo que quedará y avisa si el abono supera el costo', async () => {
    const guardar = jest.fn();
    await abrir({ alGuardar: guardar });
    await llenarFormulario({ abono: '15,50' });
    expect(screen.getByText('Saldo pendiente: $19,50')).toBeTruthy();

    await abrirPaso('Pago');
    await fireEvent.changeText(screen.getByLabelText('Abono inicial (opcional)'), '40');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar pedido' }));
    expect(screen.getByText('El abono no puede superar el costo total.')).toBeTruthy();
    expect(guardar).not.toHaveBeenCalled();
  });
});

describe('guardado', () => {
  test('avisa que la entrega cae en feriado y permite guardar el pedido real', async () => {
    consultarFeriados.mockResolvedValue([{ fecha: '2099-05-10', nombre: 'Feriado de prueba' }]);
    const guardar = jest.fn().mockResolvedValue({ status: 201 });
    await abrir({ alGuardar: guardar });
    await llenarFormulario();
    expect(await screen.findByText('La entrega coincide con un feriado nacional')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar pedido' }));
    expect(guardar).toHaveBeenCalledWith(expect.objectContaining({ pedido: pedidoEsperado }), expect.anything());
  });

  test('permite guardar si la API externa falla y explica que no pudo verificar la fecha', async () => {
    consultarFeriados.mockRejectedValue(new Error('Sin conexión.'));
    const guardar = jest.fn().mockResolvedValue({ status: 201 });
    await abrir({ alGuardar: guardar });
    await llenarFormulario();
    await abrirPaso('Entrega');
    expect(await screen.findByText(/La fecha no pudo verificarse/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar pedido' }));
    expect(guardar).toHaveBeenCalledTimes(1);
  });

  test('entrega a alGuardar el pedido con anticipo, el cliente y las imágenes', async () => {
    const guardar = jest.fn().mockResolvedValue({ status: 201 });
    await abrir({ alGuardar: guardar });
    await llenarFormulario({ abono: '15', metodo: 'Transferencia', conFoto: true });

    await fireEvent.press(screen.getByRole('button', { name: 'Guardar pedido' }));

    expect(guardar).toHaveBeenCalledWith({
      clienteNuevo: null,
      pedido: { ...pedidoEsperado, anticipo: { monto: 15, metodo: 'transferencia' } },
      imagenes: { referencia: { uri: 'file:///pastel.jpg', width: 100, height: 100 }, comprobante: null },
    }, { alCrearCliente: expect.any(Function) });
    expect(Alert.alert).toHaveBeenLastCalledWith('Pedido guardado', expect.any(String), expect.any(Array), { cancelable: false });
  });

  test('con un cliente nuevo envía sus datos para crearlo', async () => {
    const guardar = jest.fn().mockResolvedValue({ status: 201 });
    await abrir({ alGuardar: guardar });
    await fireEvent.press(await screen.findByLabelText('Registrar cliente nuevo'));
    await fireEvent.changeText(screen.getByLabelText('Nombre del cliente nuevo'), 'Ana Ruiz');
    await fireEvent.changeText(screen.getByLabelText('Teléfono del cliente nuevo'), '099 123 4567');
    await fireEvent.changeText(screen.getByLabelText('Ubicación del cliente nuevo'), 'Av. Manabí');
    await fireEvent.changeText(screen.getByLabelText('Descripción del cliente nuevo'), 'Clienta frecuente');
    await continuar();
    await llenarDesdeProducto();

    await fireEvent.press(screen.getByRole('button', { name: 'Guardar pedido' }));

    expect(guardar).toHaveBeenCalledWith(expect.objectContaining({
      clienteNuevo: {
        nombreCompleto: 'Ana Ruiz', telefono: '0991234567', ubicacion: 'Av. Manabí', notas: 'Clienta frecuente',
      },
      pedido: { ...pedidoEsperado, clienteId: null },
    }), expect.anything());
  });

  test('muestra en cada campo los errores que devuelve la API', async () => {
    const guardar = jest.fn().mockRejectedValue(new ErrorApi('Revisa los datos enviados.', 400, {
      fechaEntrega: 'La fecha de entrega debe ser posterior al momento actual.',
      'anticipo.monto': 'Debe ser mayor que 0.',
    }));
    await abrir({ alGuardar: guardar });
    await llenarFormulario({ abono: '5' });

    await fireEvent.press(screen.getByRole('button', { name: 'Guardar pedido' }));

    expect(screen.getByText('La fecha de entrega debe ser posterior al momento actual.')).toBeTruthy();
    await abrirPaso('Pago');
    expect(screen.getByText('Debe ser mayor que 0.')).toBeTruthy();
    expect(Alert.alert).toHaveBeenLastCalledWith('No se pudo guardar el pedido', expect.stringContaining('campos marcados'));
    expect(screen.getByRole('button', { name: 'Guardar pedido' })).toBeEnabled();
  });

  test('un guardado fallido conserva los datos y los adjuntos para intentarlo de nuevo', async () => {
    const guardar = jest.fn().mockResolvedValue({ status: 500 });
    await abrir({ alGuardar: guardar });
    await llenarFormulario({ conFoto: true });

    await fireEvent.press(screen.getByRole('button', { name: 'Guardar pedido' }));

    expect(Alert.alert).toHaveBeenLastCalledWith(
      'No se pudo guardar el pedido', expect.stringContaining('El servidor no confirmó')
    );
    await abrirPaso('Producto');
    expect(screen.getByLabelText('Vista previa: Referencia del pastel')).toBeTruthy();
    expect(screen.getByLabelText('Sabor').props.value).toBe('Chocolate');
    expect(screen.getByRole('button', { name: 'Guardar pedido' })).toBeEnabled();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  test('bloquea otro envío, los campos y el cierre mientras espera al servidor', async () => {
    let confirmar;
    const respuestaPendiente = new Promise((resolve) => { confirmar = resolve; });
    const guardar = jest.fn().mockReturnValue(respuestaPendiente);
    const cerrar = jest.fn();
    const vista = await abrir({ alCerrar: cerrar, alGuardar: guardar });
    await llenarFormulario();
    await abrirPaso('Producto');
    const usuario = userEvent.setup();

    await usuario.press(screen.getByRole('button', { name: 'Guardar pedido' }));

    expect(guardar).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Guardar pedido' })).toBeDisabled();
    expect(screen.getByLabelText('Cerrar registro de pedido')).toBeDisabled();
    expect(screen.getByLabelText('Elegir de galería: Referencia del pastel')).toBeDisabled();
    expect(screen.getByLabelText('Sabor').props.editable).toBe(false);
    await fireEvent(vista.root, 'requestClose');
    expect(cerrar).not.toHaveBeenCalled();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();

    await act(async () => { confirmar({ status: 201 }); });

    expect(screen.getByRole('button', { name: 'Pedido guardado' })).toBeDisabled();
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(guardar).toHaveBeenCalledTimes(1);
    const botones = Alert.alert.mock.calls.at(-1)[2];
    await act(() => botones[0].onPress());
    expect(cerrar).toHaveBeenCalledTimes(1);
  });

  test('informa por separado el fallo de notificación después de guardar', async () => {
    Notifications.scheduleNotificationAsync.mockRejectedValue(new Error('Sin servicio'));
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const guardar = jest.fn().mockResolvedValue({ status: 201 });
    await abrir({ alGuardar: guardar });
    await llenarFormulario();

    await fireEvent.press(screen.getByRole('button', { name: 'Guardar pedido' }));

    expect(Alert.alert).toHaveBeenLastCalledWith(
      'Pedido guardado',
      expect.stringContaining('No se pudo mostrar la notificación local'),
      expect.any(Array),
      { cancelable: false }
    );
    expect(screen.getByRole('button', { name: 'Pedido guardado' })).toBeDisabled();
    expect(guardar).toHaveBeenCalledTimes(1);
  });
});

describe('guardado real', () => {
  /** Igual que llenarFormulario, pero con un cliente nuevo. */
  async function llenarConClienteNuevo() {
    await fireEvent.press(await screen.findByLabelText('Registrar cliente nuevo'));
    await fireEvent.changeText(screen.getByLabelText('Nombre del cliente nuevo'), 'Ana Ruiz');
    await fireEvent.changeText(screen.getByLabelText('Teléfono del cliente nuevo'), '0991234567');
    await continuar();
    await llenarDesdeProducto();
  }

  test('RegistroPedido crea el pedido en la API, sube la imagen y muestra el código', async () => {
    crearPedido.mockResolvedValueOnce({ id: 9, codigo: 'DJ-1009', pagos: [] });
    subirImagen.mockResolvedValueOnce(undefined);
    await render(
      <NegocioProvider alSesionVencida={jest.fn()}>
        <RegistroPedido alCerrar={jest.fn()} />
      </NegocioProvider>
    );
    await llenarFormulario({ abono: '15', conFoto: true });

    await fireEvent.press(screen.getByRole('button', { name: 'Guardar pedido' }));

    expect(crearPedido).toHaveBeenCalledWith({ ...pedidoEsperado, anticipo: { monto: 15, metodo: 'efectivo' } });
    expect(subirImagen).toHaveBeenCalledWith(9, 'referencia', { uri: 'file:///pastel.jpg', width: 100, height: 100 });
    expect(Alert.alert).toHaveBeenLastCalledWith(
      'Pedido guardado', expect.stringContaining('El pedido DJ-1009 se guardó correctamente.'), expect.any(Array), { cancelable: false }
    );
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });

  test('un teléfono repetido se marca en el campo y no crea el pedido', async () => {
    crearCliente.mockRejectedValueOnce(new ErrorApi('Ya existe un cliente con ese teléfono.', 409));
    await render(
      <NegocioProvider alSesionVencida={jest.fn()}>
        <RegistroPedido alCerrar={jest.fn()} />
      </NegocioProvider>
    );
    await llenarConClienteNuevo();

    await fireEvent.press(screen.getByRole('button', { name: 'Guardar pedido' }));

    expect(screen.getByText('Ya existe un cliente con ese teléfono.')).toBeTruthy();
    expect(crearPedido).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenLastCalledWith('No se pudo guardar el pedido', expect.stringContaining('Ya existe un cliente'));
  });

  test('si el pedido falla después de crear el cliente, el reintento usa ese cliente', async () => {
    crearCliente.mockResolvedValueOnce({ id: 12, nombreCompleto: 'Ana Ruiz', telefono: '0991234567', pedidosActivos: 0 });
    crearPedido
      .mockRejectedValueOnce(new ErrorApi('No pudimos conectar con el servidor. Revisa tu conexión y reintenta.'))
      .mockResolvedValueOnce({ id: 10, codigo: 'DJ-1010', pagos: [] });
    await render(
      <NegocioProvider alSesionVencida={jest.fn()}>
        <RegistroPedido alCerrar={jest.fn()} />
      </NegocioProvider>
    );
    await llenarConClienteNuevo();

    await fireEvent.press(screen.getByRole('button', { name: 'Guardar pedido' }));
    expect(Alert.alert).toHaveBeenLastCalledWith('No se pudo guardar el pedido', expect.stringContaining('No pudimos conectar'));
    await abrirPaso('Cliente');
    expect(screen.getByLabelText('Cambiar cliente')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Guardar pedido' }));
    expect(crearCliente).toHaveBeenCalledTimes(1);
    expect(crearPedido).toHaveBeenLastCalledWith({ ...pedidoEsperado, clienteId: 12 });
    expect(Alert.alert).toHaveBeenLastCalledWith(
      'Pedido guardado', expect.stringContaining('DJ-1010'), expect.any(Array), { cancelable: false }
    );
  });

  test('el mensaje final avisa qué imagen no se pudo subir', () => {
    expect(mensajeGuardado({
      status: 201,
      pedido: { codigo: 'DJ-1009' },
      imagenesFallidas: [{ tipo: 'comprobante', mensaje: 'Formato de imagen no admitido. Usa JPG, PNG o WEBP.' }],
    }, 'enviada')).toBe('El pedido DJ-1009 se guardó correctamente.\n\n'
      + 'No se pudo subir el comprobante de pago: Formato de imagen no admitido. Usa JPG, PNG o WEBP.');
  });
});

describe('selector de fecha en web', () => {
  test('acepta la fecha y la hora escritas', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const guardar = jest.fn().mockResolvedValue({ status: 201 });
    await abrir({ alGuardar: guardar });
    await fireEvent.press(await screen.findByLabelText('Elegir a María Zambrano'));
    await continuar();
    await llenarDesdeProducto();

    await fireEvent.press(screen.getByRole('button', { name: 'Guardar pedido' }));

    expect(guardar).toHaveBeenCalledWith(expect.objectContaining({ pedido: pedidoEsperado }), expect.anything());
  });
});

describe('notificaciones push', () => {
  test('el botón de Saul sigue generando el token con el canal compartido', async () => {
    const vista = await render(<NotificacionesPush />);

    await fireEvent.press(vista.getByText('Generar token'));

    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'proyecto-prueba' });
    expect(vista.getByText('ExponentPushToken[prueba]')).toBeTruthy();
    expect(vista.getByText('Token generado correctamente.')).toBeTruthy();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  test('en Expo Go para Android explica que se necesita el APK, sin tocar las notificaciones', async () => {
    isRunningInExpoGo.mockReturnValue(true);
    const errorConsola = jest.spyOn(console, 'error').mockImplementation(() => {});
    const vista = await render(<NotificacionesPush />);

    await fireEvent.press(vista.getByText('Generar token'));

    expect(vista.getByText(/Expo Go no permite generar el token en Android/)).toBeTruthy();
    expect(Notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
    expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
    expect(errorConsola).not.toHaveBeenCalled();
  });

  test('el botón de notificación local envía un aviso y dice cómo terminó', async () => {
    const vista = await render(<NotificacionesPush />);

    await fireEvent.press(vista.getByRole('button', { name: 'Enviar notificación local' }));

    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(await vista.findByText(/Aviso enviado/)).toBeTruthy();
  });

  test('si el aviso local falla, lo dice y permite reintentar', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    Notifications.scheduleNotificationAsync.mockRejectedValue(new Error('sin servicio'));
    const vista = await render(<NotificacionesPush />);

    await fireEvent.press(vista.getByRole('button', { name: 'Enviar notificación local' }));

    expect(await vista.findByText(/No se pudo mostrar el aviso/)).toBeTruthy();
    expect(vista.getByRole('button', { name: 'Enviar notificación local' })).toBeEnabled();
  });

  test('en web el panel no intenta generar un token nativo', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const vista = await render(<NotificacionesPush />);

    await fireEvent.press(vista.getByText('Generar token'));

    expect(vista.getByText('La generación de tokens está disponible en Android y iOS.')).toBeTruthy();
    expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
    expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
  });
});
