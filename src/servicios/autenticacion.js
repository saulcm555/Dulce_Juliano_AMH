import { API_URL } from '../config/api';

export class ErrorAutenticacion extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ErrorAutenticacion';
    this.status = status;
  }
}

async function solicitar(ruta, opciones = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${API_URL}${ruta}`, { ...opciones, signal: controller.signal });
    if (!response.ok) {
      const message = response.status === 401 ? 'Correo o contraseña incorrectos.'
        : response.status === 429 ? 'Demasiados intentos. Intenta de nuevo más tarde.'
          : 'El servidor no pudo completar la solicitud. Reintenta en un momento.';
      throw new ErrorAutenticacion(message, response.status);
    }
    return await response.json();
  } catch (error) {
    if (error instanceof ErrorAutenticacion) throw error;
    throw new ErrorAutenticacion('No pudimos conectar con el servidor. Revisa tu conexión y reintenta.');
  } finally {
    clearTimeout(timeout);
  }
}

export async function autenticar(correo, password) {
  const resultado = await solicitar('/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo: correo.trim().toLowerCase(), password }),
  });
  if (typeof resultado.accessToken !== 'string' || !resultado.accessToken) {
    throw new ErrorAutenticacion('El servidor no devolvió una sesión válida.');
  }
  return resultado.accessToken;
}

export async function consultarPerfil(token) {
  const perfil = await solicitar('/auth/me', { headers: { Authorization: `Bearer ${token}` } });
  if (!Number.isInteger(perfil.id) || typeof perfil.nombre !== 'string' || typeof perfil.correo !== 'string') {
    throw new ErrorAutenticacion('El servidor no devolvió un perfil válido. Reintenta.');
  }
  return { id: perfil.id, nombre: perfil.nombre, correo: perfil.correo };
}
