import { ErrorApi, MENSAJE_SIN_CONEXION, solicitar } from './api';

export class ErrorAutenticacion extends ErrorApi {
  /** @param {string} message @param {number} [status] */
  constructor(message, status = 0) {
    super(message, status);
    this.name = 'ErrorAutenticacion';
  }
}

/**
 * En el login no se muestran textos del servidor: un 401 siempre dice lo mismo para no
 * revelar si el correo existe.
 * @param {(() => Promise<any>)} llamada
 */
async function conMensajesDeAcceso(llamada) {
  try {
    return await llamada();
  } catch (error) {
    const status = error instanceof ErrorApi ? error.status : 0;
    const message = status === 0 ? MENSAJE_SIN_CONEXION
      : status === 401 ? 'Correo o contraseña incorrectos.'
        : status === 429 ? 'Demasiados intentos. Intenta de nuevo más tarde.'
          : 'El servidor no pudo completar la solicitud. Reintenta en un momento.';
    throw new ErrorAutenticacion(message, status);
  }
}

export async function autenticar(correo, password) {
  const resultado = await conMensajesDeAcceso(() => solicitar('/auth/login', {
    metodo: 'POST',
    cuerpo: { correo: correo.trim().toLowerCase(), password },
  }));
  if (typeof resultado?.accessToken !== 'string' || !resultado.accessToken) {
    throw new ErrorAutenticacion('El servidor no devolvió una sesión válida.');
  }
  return resultado.accessToken;
}

export async function consultarPerfil(token) {
  const perfil = await conMensajesDeAcceso(() => solicitar('/auth/me', { token }));
  if (!Number.isInteger(perfil?.id) || typeof perfil.nombre !== 'string' || typeof perfil.correo !== 'string') {
    throw new ErrorAutenticacion('El servidor no devolvió un perfil válido. Reintenta.');
  }
  return { id: perfil.id, nombre: perfil.nombre, correo: perfil.correo, rol: perfil.rol };
}
export function registrarPersonal({ nombre, correo, password, codigo }) {
  return solicitar('/auth/registro', {
    metodo: 'POST', cuerpo: { nombre: nombre.trim(), correo: correo.trim().toLowerCase(), password, codigo: codigo.trim() },
  });
}
