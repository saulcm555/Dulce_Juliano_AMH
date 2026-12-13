import { describe, expect, test } from '@jest/globals';
import {
  armarDatosPedido, conDia, conHora, leerFechaHora, parsearMonto, validarPedido, valoresIniciales,
} from '../src/utils/formularioPedido';

const ahora = new Date(2027, 0, 10, 9, 0);
const cliente = { id: 4, nombreCompleto: 'María Zambrano', telefono: '0991234567' };

/** Formulario completo y válido; cada prueba cambia lo que necesita. */
const completo = (cambios = {}) => ({
  ...valoresIniciales(),
  cliente,
  sabor: '  Chocolate   negro ',
  porciones: '20',
  diseno: ' Crema rosa\n"Feliz cumple, Ana" ',
  fechaEntrega: new Date(2027, 0, 12, 15, 30),
  costoTotal: '35,50',
  ...cambios,
});

describe('parsearMonto', () => {
  test.each([
    ['35', 35], ['35,5', 35.5], ['35.50', 35.5], ['1.234,56', 1234.56], [' $ 20 ', 20], ['0', 0],
  ])('%p → %p', (texto, monto) => expect(parsearMonto(texto)).toBe(monto));

  test.each(['', 'abc', '35,555', '-5', '1,2,3', '3e2'])('rechaza %p', (texto) => {
    expect(parsearMonto(texto)).toBeNaN();
  });
});

describe('validarPedido', () => {
  test('un formulario completo no tiene errores', () => {
    expect(validarPedido(completo(), ahora)).toEqual({});
  });

  test('un formulario vacío marca cada campo obligatorio', () => {
    expect(validarPedido(valoresIniciales(), ahora)).toEqual({
      clienteId: 'Elige un cliente o registra uno nuevo.',
      sabor: 'Es obligatorio.',
      porciones: 'Es obligatorio.',
      diseno: 'Describe el diseño o la decoración.',
      fechaEntrega: 'Elige la fecha y la hora de entrega.',
      costoTotal: 'Escribe un monto válido, por ejemplo 35 o 35,50.',
    });
  });

  test('el cliente nuevo exige nombre y un teléfono de 7 a 15 dígitos', () => {
    const errores = validarPedido(completo({
      cliente: null, clienteEsNuevo: true, nombreClienteNuevo: 'A', telefonoClienteNuevo: '12-34',
    }), ahora);
    expect(errores).toEqual({
      'cliente.nombreCompleto': 'Debe tener al menos 2 caracteres.',
      'cliente.telefono': 'Ingresa un teléfono de 7 a 15 dígitos.',
    });
    expect(validarPedido(completo({
      cliente: null, clienteEsNuevo: true, nombreClienteNuevo: 'Ana Ruiz', telefonoClienteNuevo: '099 123 4567',
    }), ahora)).toEqual({});
  });

  test('la ubicación y la descripción del cliente nuevo son opcionales, con un máximo', () => {
    const errores = validarPedido(completo({
      cliente: null, clienteEsNuevo: true, nombreClienteNuevo: 'Ana Ruiz', telefonoClienteNuevo: '0991234567',
      ubicacionClienteNuevo: 'a'.repeat(201), descripcionClienteNuevo: 'a'.repeat(501),
    }), ahora);
    expect(errores).toEqual({
      'cliente.ubicacion': 'Debe tener como máximo 200 caracteres.',
      'cliente.notas': 'Debe tener como máximo 500 caracteres.',
    });
  });

  test.each([['0'], ['1001'], ['2,5'], ['diez']])('porciones %p no es válido', (porciones) => {
    expect(validarPedido(completo({ porciones }), ahora).porciones).toMatch(/entero entre 1 y 1000/);
  });

  test('la entrega debe ser futura', () => {
    expect(validarPedido(completo({ fechaEntrega: new Date(2027, 0, 10, 8, 0) }), ahora).fechaEntrega)
      .toMatch(/después de este momento/);
  });

  test('el abono es opcional, positivo y no mayor que el costo', () => {
    expect(validarPedido(completo({ anticipo: '' }), ahora)).toEqual({});
    expect(validarPedido(completo({ anticipo: '0' }), ahora)['anticipo.monto']).toBe('Debe ser mayor que 0.');
    expect(validarPedido(completo({ anticipo: '40' }), ahora)['anticipo.monto']).toMatch(/no puede superar el costo/);
    expect(validarPedido(completo({ anticipo: '35,50' }), ahora)).toEqual({});
  });

  test('respeta los límites de texto del backend', () => {
    const errores = validarPedido(completo({ sabor: 'x'.repeat(61), diseno: 'x'.repeat(501), notas: 'x'.repeat(501) }), ahora);
    expect(errores).toEqual({
      sabor: 'Debe tener como máximo 60 caracteres.',
      diseno: 'Debe tener como máximo 500 caracteres.',
      notas: 'Debe tener como máximo 500 caracteres.',
    });
  });
});

describe('armarDatosPedido', () => {
  test('arma el cuerpo de POST /pedidos sin campos opcionales vacíos', () => {
    expect(armarDatosPedido(completo())).toEqual({
      clienteNuevo: null,
      pedido: {
        clienteId: 4,
        tipoProducto: 'Pastel',
        sabor: 'Chocolate negro',
        porciones: 20,
        diseno: 'Crema rosa\n"Feliz cumple, Ana"',
        fechaEntrega: new Date(2027, 0, 12, 15, 30).toISOString(),
        costoTotal: 35.5,
      },
    });
  });

  test('incluye relleno, notas y el anticipo con su forma de pago', () => {
    const { pedido } = armarDatosPedido(completo({
      relleno: ' Manjar ', notas: 'Puerta lateral', anticipo: '15', metodoAnticipo: 'transferencia',
    }));
    expect(pedido).toEqual(expect.objectContaining({
      relleno: 'Manjar', notas: 'Puerta lateral', anticipo: { monto: 15, metodo: 'transferencia' },
    }));
  });

  test('con cliente nuevo devuelve sus datos y deja el id para después', () => {
    const datos = armarDatosPedido(completo({
      cliente: null, clienteEsNuevo: true, nombreClienteNuevo: ' Ana   Ruiz ', telefonoClienteNuevo: '(099) 123-4567',
    }));
    expect(datos.clienteNuevo).toEqual({ nombreCompleto: 'Ana Ruiz', telefono: '0991234567' });
    expect(datos.pedido.clienteId).toBeNull();
  });

  test('envía la ubicación y la descripción del cliente nuevo si se escribieron', () => {
    const { clienteNuevo } = armarDatosPedido(completo({
      cliente: null, clienteEsNuevo: true, nombreClienteNuevo: 'Ana Ruiz', telefonoClienteNuevo: '0991234567',
      ubicacionClienteNuevo: ' Av.  Manabí ', descripcionClienteNuevo: ' Clienta\nfrecuente ',
    }));
    expect(clienteNuevo).toEqual({
      nombreCompleto: 'Ana Ruiz', telefono: '0991234567', ubicacion: 'Av. Manabí', notas: 'Clienta\nfrecuente',
    });
  });
});

describe('fecha y hora de entrega', () => {
  test('cambiar el día conserva la hora y cambiar la hora conserva el día', () => {
    const elegida = new Date(2027, 0, 12, 15, 30);
    expect(conDia(new Date(2027, 1, 3, 0, 0), elegida)).toEqual(new Date(2027, 1, 3, 15, 30));
    expect(conHora(new Date(2000, 0, 1, 9, 45), elegida)).toEqual(new Date(2027, 0, 12, 9, 45));
  });

  test('sin valor previo usa las 10:00 o el día de mañana', () => {
    expect(conDia(new Date(2027, 1, 3), null)).toEqual(new Date(2027, 1, 3, 10, 0));
    expect(conHora(new Date(2000, 0, 1, 16, 0), null, ahora)).toEqual(new Date(2027, 0, 11, 16, 0));
  });

  test('lee la fecha y la hora escritas en web', () => {
    expect(leerFechaHora('2027-01-12', '9:05')).toEqual(new Date(2027, 0, 12, 9, 5));
    expect(leerFechaHora('2027-02-30', '10:00')).toBeNull();
    expect(leerFechaHora('2027-01-12', '24:00')).toBeNull();
    expect(leerFechaHora('12/01/2027', '10:00')).toBeNull();
    expect(leerFechaHora('2027-01-12', '')).toBeNull();
  });
});
