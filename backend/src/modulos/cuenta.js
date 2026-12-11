import { datosInvalidos, ErrorHttp } from '../http/errores.js';
import { validar, texto, ErrorDeCampo } from '../http/validacion.js';
import { hashPassword, verifyPassword } from '../passwords.js';

const clave = (min) => (valor) => {
  if (typeof valor !== 'string' || valor.length < min || valor.length > 256) throw new ErrorDeCampo(`Debe tener entre ${min} y 256 caracteres.`);
  return valor;
};
export async function actualizarCuenta(db, id, cuerpo) {
  const cambios = validar(cuerpo, {
    nombre: texto({ max: 100 }),
    correo: (valor) => {
      if (typeof valor !== 'string' || valor.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.trim())) throw new ErrorDeCampo('Ingresa un correo válido.');
      return valor.trim().toLowerCase();
    },
    passwordActual: clave(1), nuevaPassword: clave(12),
  }, { parcial: true });
  if (!['nombre', 'correo', 'nuevaPassword'].some((campo) => Object.hasOwn(cambios, campo))) throw datosInvalidos({ cuerpo: 'Envía los datos que deseas cambiar.' });
  const anterior = db.prepare('SELECT * FROM integrantes WHERE id = ?').get(id);
  if (cambios.correo !== undefined || cambios.nuevaPassword !== undefined) {
    if (!cambios.passwordActual || !await verifyPassword(cambios.passwordActual, anterior.password_hash)) {
      throw new ErrorHttp(400, 'Comprueba tu contraseña actual.', { passwordActual: 'La contraseña actual no es correcta.' });
    }
  }
  const hash = cambios.nuevaPassword ? await hashPassword(cambios.nuevaPassword) : anterior.password_hash;
  const nombre = cambios.nombre ?? anterior.nombre;
  const correo = cambios.correo ?? anterior.correo;
  const version = anterior.version_sesion + (correo !== anterior.correo || hash !== anterior.password_hash ? 1 : 0);
  try {
    // Comparación optimista: una edición simultánea de credenciales no puede sobreescribirse.
    const resultado = db.prepare('UPDATE integrantes SET nombre = ?, correo = ?, password_hash = ?, version_sesion = ? WHERE id = ? AND password_hash = ? AND correo = ? AND nombre = ? AND version_sesion = ?')
      .run(nombre, correo, hash, version, id, anterior.password_hash, anterior.correo, anterior.nombre, anterior.version_sesion);
    if (!resultado.changes) throw new ErrorHttp(409, 'Tu cuenta cambió durante la edición. Recarga los datos e inténtalo de nuevo.');
  } catch (error) {
    if (error.code?.startsWith('SQLITE_CONSTRAINT') || error.message?.includes('UNIQUE constraint failed')) throw new ErrorHttp(409, 'Ese correo ya está registrado.', { correo: 'Usa otro correo.' });
    throw error;
  }
  return { usuario: { id, nombre, correo }, version };
}
