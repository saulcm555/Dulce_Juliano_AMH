const errorResponse = (description) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
});

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'Dulce Juliano · API de autenticación', version: '1.0.0',
    description: 'Login del integrante y perfil protegido. La cuenta de laboratorio está en backend/.env. Copia accessToken en Authorize para probar /auth/me. Swagger no persiste la autorización al recargar.' },
  servers: [{ url: '/', description: 'Servidor actual (también desde teléfono/emulador)' }],
  tags: [{ name: 'Autenticación' }, { name: 'Estado' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: { type: 'object', required: ['message'], properties: { message: { type: 'string' } } },
      Perfil: { type: 'object', additionalProperties: false, required: ['id', 'nombre', 'correo'],
        properties: { id: { type: 'integer', example: 1 }, nombre: { type: 'string', example: 'Integrante de laboratorio' }, correo: { type: 'string', format: 'email', example: 'integrante@dulcejuliano.test' } } },
    },
  },
  paths: {
    '/health': { get: { tags: ['Estado'], summary: 'Comprobar conectividad', responses: {
      200: { description: 'Servidor disponible', content: { 'application/json': { schema: { type: 'object', properties: { status: { type: 'string', enum: ['ok'] } } } } } },
    } } },
    '/auth/login': { post: { tags: ['Autenticación'], summary: 'Ingresar con correo y contraseña',
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['correo', 'password'], properties: {
        correo: { type: 'string', format: 'email' }, password: { type: 'string', format: 'password', maxLength: 256 },
      } } } } },
      responses: {
        200: { description: 'Token firmado; consultar /auth/me antes de abrir el área privada', content: { 'application/json': { schema: { type: 'object', required: ['accessToken', 'tokenType', 'expiresIn'], properties: {
          accessToken: { type: 'string' }, tokenType: { type: 'string', enum: ['Bearer'] }, expiresIn: { type: 'integer', description: 'Vigencia en segundos' },
        } } } } },
        400: errorResponse('JSON o formato de credenciales inválido'),
        401: errorResponse('Correo o contraseña incorrectos (mensaje genérico)'),
        413: errorResponse('Cuerpo demasiado grande'),
        429: errorResponse('Demasiados intentos; volver a intentar más tarde'),
      },
    } },
    '/auth/me': { get: { tags: ['Autenticación'], summary: 'Obtener el perfil del integrante autorizado', security: [{ bearerAuth: [] }], responses: {
      200: { description: 'Únicamente id, nombre y correo', content: { 'application/json': { schema: { $ref: '#/components/schemas/Perfil' } } } },
      401: errorResponse('Token ausente, inválido, vencido o integrante inexistente'),
    } } },
  },
};
