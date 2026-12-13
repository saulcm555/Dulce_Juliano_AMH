import { ESTADOS_PAGO, ESTADOS_PEDIDO, METODOS_PAGO } from './compartido/estados.js';

// Ayudantes para no repetir la misma estructura en cada endpoint.
const json = (schema) => ({ content: { 'application/json': { schema } } });
const ref = (nombre) => ({ $ref: `#/components/schemas/${nombre}` });
const error = (description) => ({ description, ...json(ref('Error')) });
const cuerpo = (schema) => ({ required: true, ...json(schema) });
const ok = (description, schema) => ({ description, ...json(schema) });
const sinContenido = { description: 'Hecho, sin contenido' };
const revision = { name: 'X-Revision', in: 'header', description: 'Revisión del pedido al abrir el formulario. Si cambió devuelve 409.',
  schema: { type: 'integer', minimum: 1 } };
const claveOperacion = { name: 'Idempotency-Key', in: 'header', required: false,
  description: 'Reutilizar únicamente al repetir la misma operación. Con datos diferentes responde 409.',
  schema: { type: 'string', pattern: '^[A-Za-z0-9_-]{8,128}$' } };
const privado = { security: [{ bearerAuth: [] }] };
const parametroId = (name, description) => ({ name, in: 'path', required: true, description, schema: { type: 'integer', minimum: 1 } });
const consulta = (name, description, schema) => ({ name, in: 'query', required: false, description, schema });
const errores = {
  400: error('Datos inválidos: `errores` indica el mensaje de cada campo'),
  401: error('Token ausente, inválido o vencido'),
};
const noExiste = { 404: error('No existe') };
const paginado = (item) => ({
  type: 'object', required: ['datos', 'paginacion'],
  properties: { datos: { type: 'array', items: ref(item) }, paginacion: ref('Paginacion') },
});
const PAGINACION = [
  consulta('pagina', 'Página, desde 1', { type: 'integer', minimum: 1, default: 1 }),
  consulta('limite', 'Elementos por página', { type: 'integer', minimum: 1, maximum: 100, default: 20 }),
];

const dinero = (description) => ({ type: 'number', multipleOf: 0.01, minimum: 0.01, maximum: 100000, description });
const fecha = (description, example) => ({ type: 'string', format: 'date-time', description, example });
const nulo = (schema) => ({ ...schema, nullable: true });

const datosPedido = {
  clienteId: { type: 'integer', minimum: 1, example: 1 },
  tipoProducto: { type: 'string', maxLength: 60, example: 'Pastel' },
  sabor: { type: 'string', maxLength: 60, example: 'Chocolate' },
  relleno: nulo({ type: 'string', maxLength: 60, example: 'Manjar' }),
  porciones: { type: 'integer', minimum: 1, maximum: 1000, example: 20 },
  diseno: { type: 'string', maxLength: 500, example: 'Crema rosa; "Feliz cumple, Ana"' },
  fechaEntrega: fecha('ISO 8601 con zona. Debe ser futura.', '2027-01-10T14:00:00-05:00'),
  costoTotal: dinero('Dólares, máximo 2 decimales'),
  notas: nulo({ type: 'string', maxLength: 500 }),
};
const datosCliente = {
  nombreCompleto: { type: 'string', minLength: 2, maxLength: 120, example: 'María Zambrano' },
  telefono: { type: 'string', description: '7 a 15 dígitos; se quitan espacios, guiones y paréntesis. Único.', example: '0990000214' },
  ubicacion: nulo({ type: 'string', maxLength: 200, example: 'Av. Manabí y calle Córdova' }),
  notas: nulo({ type: 'string', maxLength: 500, description: 'Descripción de la persona' }),
};
const nuevoPago = {
  monto: dinero('No puede superar el saldo pendiente'),
  metodo: { type: 'string', enum: METODOS_PAGO },
};
const tipoImagen = { name: 'tipo', in: 'path', required: true, schema: { type: 'string', enum: ['referencia', 'comprobante'] } };

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'Dulce Juliano · API',
    version: '2.0.0',
    description: [
      'API de la pastelería: autenticación, clientes, pedidos, pagos, imágenes y finanzas.',
      '1. Ejecuta `POST /auth/login` con la cuenta de `backend/.env`.',
      '2. Copia `accessToken` en **Authorize** (solo el valor, sin escribir `Bearer`).',
      'Montos en dólares con 2 decimales. Fechas ISO 8601 con zona; las respuestas vienen en UTC.',
      'Errores: `{ "message": "...", "errores": { "campo": "..." } }`; `errores` solo aparece en los 400 de validación.',
      'Swagger no guarda la autorización al recargar.',
    ].join('\n\n'),
  },
  servers: [{ url: '/', description: 'Servidor actual (también desde teléfono o emulador)' }],
  tags: [
    { name: 'Autenticación' }, { name: 'Clientes' }, { name: 'Pedidos' },
    { name: 'Pagos' }, { name: 'Imágenes', description: 'Foto de referencia y comprobante de pago de cada pedido' },
    { name: 'Finanzas' }, { name: 'Estado' },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: {
        type: 'object', required: ['message'],
        properties: { message: { type: 'string' }, errores: { type: 'object', additionalProperties: { type: 'string' } } },
      },
      Perfil: {
        type: 'object', additionalProperties: false, required: ['id', 'nombre', 'correo', 'rol'],
        properties: { id: { type: 'integer', example: 1 }, nombre: { type: 'string', example: 'Integrante de laboratorio' }, rol: { type: 'string', enum: ['admin', 'personal'] }, correo: { type: 'string', format: 'email', example: 'integrante@dulcejuliano.test' } },
      },
      Paginacion: {
        type: 'object', required: ['pagina', 'limite', 'total'],
        properties: { pagina: { type: 'integer' }, limite: { type: 'integer' }, total: { type: 'integer', description: 'Total con los filtros aplicados' } },
      },
      Integrante: { type: 'object', properties: { id: { type: 'integer' }, nombre: { type: 'string' } } },
      NuevoCliente: { type: 'object', additionalProperties: false, required: ['nombreCompleto', 'telefono'], properties: datosCliente },
      CambiosCliente: { type: 'object', additionalProperties: false, minProperties: 1, properties: datosCliente },
      Cliente: {
        type: 'object',
        properties: {
          id: { type: 'integer' }, ...datosCliente,
          pedidosActivos: { type: 'integer', description: 'Pedidos pendientes, en proceso o listos' },
          ultimaEntrega: nulo(fecha('Fecha de entrega más reciente de sus pedidos')),
          creadoEn: fecha(), actualizadoEn: fecha(),
        },
      },
      NuevoPedido: {
        type: 'object', additionalProperties: false,
        required: ['clienteId', 'tipoProducto', 'sabor', 'porciones', 'diseno', 'fechaEntrega', 'costoTotal'],
        properties: {
          ...datosPedido,
          anticipo: {
            type: 'object', nullable: true, additionalProperties: false, required: ['monto', 'metodo'],
            description: 'Opcional. Se guarda junto con el pedido: o se guardan los dos o ninguno.',
            properties: nuevoPago,
          },
        },
      },
      CambiosPedido: {
        type: 'object', additionalProperties: false, minProperties: 1, properties: datosPedido,
        description: 'Solo si el pedido no está entregado ni cancelado. El costo no puede quedar por debajo de lo pagado.',
      },
      Pedido: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          codigo: { type: 'string', example: 'DJ-1001' }, revision: { type: 'integer', minimum: 1 },
          cliente: { type: 'object', properties: { id: { type: 'integer' }, nombreCompleto: { type: 'string' }, telefono: { type: 'string' } } },
          especificaciones: {
            type: 'object',
            properties: {
              tipoProducto: datosPedido.tipoProducto, sabor: datosPedido.sabor, relleno: datosPedido.relleno,
              porciones: datosPedido.porciones, diseno: datosPedido.diseno,
            },
          },
          fechaEntrega: fecha(),
          estado: { type: 'string', enum: ESTADOS_PEDIDO },
          costoTotal: { type: 'number', example: 45.5 },
          montoPagado: { type: 'number', example: 20 },
          saldoPendiente: { type: 'number', example: 25.5, description: '0 si el pedido está cancelado' },
          estadoPago: { type: 'string', enum: ESTADOS_PAGO },
          notas: nulo({ type: 'string' }),
          imagenes: {
            type: 'object', description: 'Ruta relativa a la URL de la API, o null. Descargar con el token.',
            properties: { referencia: nulo({ type: 'string', example: '/pedidos/1/imagenes/referencia' }), comprobante: nulo({ type: 'string' }) },
          },
          registradoPor: ref('Integrante'),
          creadoEn: fecha(), actualizadoEn: fecha(),
        },
      },
      DetallePedido: { allOf: [ref('Pedido'), { type: 'object', properties: { pagos: { type: 'array', items: ref('Pago') } } }] },
      NuevoPago: {
        type: 'object', additionalProperties: false, required: ['monto', 'metodo'],
        properties: {
          ...nuevoPago,
          fechaPago: fecha('Opcional; por defecto, ahora. No puede ser futura.'),
          notas: nulo({ type: 'string', maxLength: 300 }),
        },
      },
      Pago: {
        type: 'object',
        properties: {
          id: { type: 'integer' }, pedidoId: { type: 'integer' }, monto: { type: 'number' },
          metodo: { type: 'string', enum: METODOS_PAGO },
          tipo: nulo({ type: 'string', enum: ['anticipo', 'abono', 'liquidacion'], description: 'Se deduce del orden de los pagos vigentes: el primero es anticipo y el que completa el costo, liquidación. null si está anulado.' }),
          fechaPago: fecha(), notas: nulo({ type: 'string' }), recibidoPor: ref('Integrante'),
          anulacion: {
            type: 'object', nullable: true, description: 'null si el pago está vigente',
            required: ['fecha', 'motivo', 'anuladoPor'],
            properties: { fecha: fecha(), motivo: { type: 'string', minLength: 3, maxLength: 300 }, anuladoPor: ref('Integrante') },
          },
        },
      },
      ResumenFinanzas: {
        type: 'object',
        properties: {
          mesActual: { type: 'string', example: '2026-12' },
          cobradoMesActual: { type: 'number' },
          saldoPendiente: { type: 'number', description: 'Suma de saldos de pedidos pendientes, en proceso o listos' },
          pedidosActivos: { type: 'integer' },
          pedidosConSaldo: { type: 'integer' },
          ingresosMensuales: {
            type: 'array', description: 'Del mes más antiguo al actual, incluidos los meses sin pagos',
            items: { type: 'object', properties: { mes: { type: 'string', example: '2026-12' }, ingresoTotal: { type: 'number' }, cantidadPagos: { type: 'integer' } } },
          },
        },
      },
    },
  },
  paths: {
    '/health': { get: { tags: ['Estado'], summary: 'Comprobar conectividad', responses: {
      200: ok('Servidor disponible', { type: 'object', properties: { status: { type: 'string', enum: ['ok'] } } }),
    } } },
    '/auth/registro': { post: {
      tags: ['Autenticación'], summary: 'Dar de alta al personal mediante invitación',
      requestBody: cuerpo({ type: 'object', additionalProperties: false, required: ['nombre','correo','password','codigo'], properties: {
        nombre: { type: 'string', maxLength: 100 }, correo: { type: 'string', format: 'email' },
        password: { type: 'string', format: 'password', minLength: 12, maxLength: 256 },
        codigo: { type: 'string', format: 'password', maxLength: 256 },
      } }),
      responses: { 201: ok('Personal registrado', ref('Perfil')), 400: error('Datos inválidos'), 403: error('Invitación inválida o registro cerrado'),
        409: error('Correo ocupado'), 429: error('Demasiados intentos') },
    } },
    '/auth/login': { post: {
      tags: ['Autenticación'], summary: 'Ingresar con correo y contraseña',
      requestBody: cuerpo({ type: 'object', required: ['correo', 'password'], properties: {
        correo: { type: 'string', format: 'email' }, password: { type: 'string', format: 'password', maxLength: 256 },
      } }),
      responses: {
        200: ok('Token firmado; consultar /auth/me antes de abrir el área privada', { type: 'object', required: ['accessToken', 'tokenType', 'expiresIn'], properties: {
          accessToken: { type: 'string' }, tokenType: { type: 'string', enum: ['Bearer'] }, expiresIn: { type: 'integer', description: 'Vigencia en segundos' },
        } }),
        400: error('JSON o formato de credenciales inválido'),
        401: error('Correo o contraseña incorrectos (mensaje genérico)'),
        413: error('Cuerpo demasiado grande'),
        429: error('Demasiados intentos; volver a intentar más tarde'),
      },
    } },
    '/auth/me': { patch: {
      tags: ['Autenticación'], summary: 'Actualizar la cuenta propia', ...privado,
      description: 'Correo y contraseña requieren passwordActual. Al cambiar credenciales invalida tokens anteriores y devuelve uno nuevo.',
      requestBody: cuerpo({ type: 'object', additionalProperties: false, properties: {
        nombre: { type: 'string', minLength: 1, maxLength: 100 }, correo: { type: 'string', format: 'email', maxLength: 254 },
        passwordActual: { type: 'string', format: 'password', maxLength: 256 }, nuevaPassword: { type: 'string', format: 'password', minLength: 12, maxLength: 256 },
      } }),
      responses: { 200: ok('Cuenta actualizada y token vigente', { type: 'object', properties: { usuario: ref('Perfil'), accessToken: { type: 'string' } } }),
        400: error('Datos inválidos o contraseña actual incorrecta'), 401: error('Sesión vencida'), 409: error('Correo ocupado o edición simultánea'), 429: error('Demasiados intentos') },
    }, get: { tags: ['Autenticación'], summary: 'Obtener el perfil del integrante autorizado', ...privado, responses: {
      200: ok('Perfil público y rol', ref('Perfil')),
      401: error('Token ausente, inválido, vencido o integrante inexistente'),
    } } },

    '/clientes': {
      get: {
        tags: ['Clientes'], summary: 'Listar clientes en orden alfabético', ...privado,
        parameters: [consulta('busqueda', 'Nombre (sin importar tildes) o parte del teléfono', { type: 'string', maxLength: 100 }), ...PAGINACION],
        responses: { 200: ok('Página de clientes', paginado('Cliente')), ...errores },
      },
      post: {
        parameters: [claveOperacion], tags: ['Clientes'], summary: 'Registrar un cliente', ...privado, requestBody: cuerpo(ref('NuevoCliente')),
        responses: { 201: ok('Creado; encabezado Location con su URL', ref('Cliente')), ...errores, 409: error('Teléfono ya registrado') },
      },
    },
    '/clientes/{id}': {
      parameters: [parametroId('id', 'Id del cliente')],
      get: { tags: ['Clientes'], summary: 'Consultar un cliente', ...privado, responses: { 200: ok('Cliente', ref('Cliente')), ...errores, ...noExiste } },
      patch: {
        tags: ['Clientes'], summary: 'Actualizar campos de un cliente', ...privado, requestBody: cuerpo(ref('CambiosCliente')),
        responses: { 200: ok('Cliente actualizado', ref('Cliente')), ...errores, ...noExiste, 409: error('Teléfono de otro cliente') },
      },
      delete: {
        tags: ['Clientes'], summary: 'Eliminar un cliente sin pedidos', ...privado,
        responses: { 204: sinContenido, 403: error('Solo administración'), ...errores, ...noExiste, 409: error('Tiene pedidos registrados') },
      },
    },

    '/pedidos': {
      get: {
        tags: ['Pedidos'], summary: 'Listar pedidos por fecha de entrega', ...privado,
        description: 'Ejemplos: activos → `estado=pendiente,en_proceso,listo`; hoy → `desde` y `hasta` con el inicio de hoy y de mañana; historial → `estado=entregado,cancelado&orden=desc`.',
        parameters: [
          consulta('estado', 'Uno o varios separados por coma', { type: 'string', example: 'pendiente,en_proceso,listo' }),
          consulta('estadoPago', 'Filtrar por estado de pago', { type: 'string', enum: ESTADOS_PAGO }),
          consulta('clienteId', 'Pedidos de un cliente', { type: 'integer', minimum: 1 }),
          consulta('desde', 'Entrega desde (incluida)', { type: 'string', format: 'date-time' }),
          consulta('hasta', 'Entrega antes de (excluida)', { type: 'string', format: 'date-time' }),
          consulta('busqueda', 'Cliente, producto, sabor o código (DJ-1001)', { type: 'string', maxLength: 100 }),
          consulta('orden', 'Por fecha de entrega', { type: 'string', enum: ['asc', 'desc'], default: 'asc' }),
          ...PAGINACION,
        ],
        responses: { 200: ok('Página de pedidos', paginado('Pedido')), ...errores },
      },
      post: {
        parameters: [claveOperacion], tags: ['Pedidos'], summary: 'Registrar un pedido, con anticipo opcional', ...privado, requestBody: cuerpo(ref('NuevoPedido')),
        responses: { 201: ok('Creado con sus pagos; encabezado Location', ref('DetallePedido')), ...errores, 409: error('Clave reutilizada con otros datos') },
      },
    },
    '/pedidos/{id}': {
      delete: {
        tags: ['Pedidos'], summary: 'Eliminar un pedido activo sin historial de pagos', ...privado, parameters: [revision],
        responses: { 204: sinContenido, ...errores, ...noExiste, 403: error('Solo administración'),
          409: error('Hay pagos, el pedido terminó o cambió desde la consulta') },
      },
      parameters: [parametroId('id', 'Id del pedido')],
      get: { tags: ['Pedidos'], summary: 'Consultar un pedido con sus pagos', ...privado, responses: { 200: ok('Pedido', ref('DetallePedido')), ...errores, ...noExiste } },
      patch: {
        parameters: [revision], tags: ['Pedidos'], summary: 'Actualizar datos del pedido', ...privado, requestBody: cuerpo(ref('CambiosPedido')),
        responses: { 200: ok('Pedido actualizado', ref('DetallePedido')), ...errores, ...noExiste, 409: error('Pedido finalizado o costo menor que lo pagado') },
      },
    },
    '/pedidos/{id}/estado': {
      parameters: [parametroId('id', 'Id del pedido')],
      patch: {
        tags: ['Pedidos'], summary: 'Cambiar el estado del pedido', ...privado,
        description: 'pendiente → en_proceso → listo → entregado. Se puede retroceder un paso y cancelar mientras no esté entregado. Para entregar, el saldo debe ser 0. Entregado y cancelado son finales.',
        requestBody: cuerpo({ type: 'object', additionalProperties: false, required: ['estado'], properties: { estado: { type: 'string', enum: ESTADOS_PEDIDO } } }),
        responses: { 200: ok('Pedido con el nuevo estado', ref('DetallePedido')), ...errores, ...noExiste, 409: error('Transición no permitida o saldo pendiente') },
      },
    },
    '/pedidos/{id}/pagos': {
      parameters: [parametroId('id', 'Id del pedido')],
      get: { tags: ['Pagos'], summary: 'Listar pagos del pedido en orden', ...privado, responses: { 200: ok('Pagos', { type: 'array', items: ref('Pago') }), ...errores, ...noExiste } },
      post: {
        parameters: [claveOperacion], tags: ['Pagos'], summary: 'Registrar un abono', ...privado, requestBody: cuerpo(ref('NuevoPago')),
        responses: { 201: ok('Pago registrado', ref('Pago')), ...errores, ...noExiste, 409: error('Supera el saldo o el pedido está finalizado') },
      },
    },
    '/pedidos/{id}/pagos/{pagoId}/anulacion': {
      parameters: [parametroId('id', 'Id del pedido'), parametroId('pagoId', 'Id del pago')],
      post: {
        tags: ['Pagos'], summary: 'Anular un pago registrado por error', ...privado,
        description: 'Los pagos no se borran. El pago anulado sigue en el historial con `anulacion` (fecha, motivo y quién lo anuló), deja de sumar al monto pagado y a Finanzas, y no tiene `tipo`. La anulación es definitiva; para corregir un monto, anula y registra otro pago.',
        requestBody: cuerpo({ type: 'object', additionalProperties: false, required: ['motivo'], properties: { motivo: { type: 'string', minLength: 3, maxLength: 300, example: 'Monto digitado por error' } } }),
        responses: { 403: error('Solo administración'), 200: ok('Pago anulado', ref('Pago')), ...errores, ...noExiste, 409: error('Ya estaba anulado o el pedido está finalizado') },
      },
    },
    '/pedidos/{id}/imagenes/{tipo}': {
      parameters: [parametroId('id', 'Id del pedido'), tipoImagen],
      put: {
        tags: ['Imágenes'], summary: 'Subir o reemplazar la imagen', ...privado,
        description: 'multipart/form-data con un único archivo en el campo `imagen`. JPG, PNG o WEBP (se comprueba el contenido real) de hasta MAX_IMAGEN_MB (5 MB por defecto).',
        requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', required: ['imagen'], properties: { imagen: { type: 'string', format: 'binary' } } } } } },
        responses: { 204: sinContenido, ...errores, ...noExiste, 413: error('Imagen demasiado grande'), 415: error('No es JPG, PNG ni WEBP') },
      },
      get: {
        tags: ['Imágenes'], summary: 'Descargar la imagen', ...privado,
        responses: { 200: { description: 'Imagen', content: { 'image/jpeg': {}, 'image/png': {}, 'image/webp': {} } }, ...errores, ...noExiste },
      },
      delete: { tags: ['Imágenes'], summary: 'Quitar la imagen', ...privado, responses: { 403: error('Solo administración'), 204: sinContenido, ...errores, ...noExiste } },
    },
    '/finanzas/resumen': { get: {
      tags: ['Finanzas'], summary: 'Cobrado del mes, saldo pendiente e ingresos mensuales', ...privado,
      description: 'Los meses se cortan con OFFSET_ZONA_HORARIA (Ecuador: -05:00).',
      parameters: [consulta('meses', 'Meses del gráfico, incluido el actual', { type: 'integer', minimum: 1, maximum: 24, default: 6 })],
      responses: { 200: ok('Resumen', ref('ResumenFinanzas')), ...errores },
    } },
  },
};
