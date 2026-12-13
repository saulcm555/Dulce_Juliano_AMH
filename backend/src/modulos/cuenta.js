import { createHash, timingSafeEqual } from 'node:crypto';
import { datosInvalidos, ErrorHttp } from '../http/errores.js';
import { validar, texto, ErrorDeCampo } from '../http/validacion.js';
import { hashPassword, verifyPassword } from '../passwords.js';

const clave = (min) => (valor) => {
  if (typeof valor !== 'string' || valor.length < min || valor.length > 256) throw new ErrorDeCampo(`Debe tener entre ${min} y 256 caracteres.`);
  return valor;
};
const validarCorreo = (valor) => {
  if (typeof valor !== 'string' || valor.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.trim())) throw new ErrorDeCampo('Ingresa un correo válido.');
  return valor.trim().toLowerCase();
};

export async function actualizarCuenta(db, id, cuerpo) {
  const cambios = validar(cuerpo, {
    nombre: texto({ max: 100 }),
    correo: validarCorreo,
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
  return { usuario: { id, nombre, correo, rol: anterior.rol }, version };
}

const huella = (texto) => createHash('sha256').update(texto).digest();

export async function registrarPersonal(db, cuerpo, invitacion) {
  const datos = validar(cuerpo, {
    nombre: texto({ max: 100 }), correo: validarCorreo, password: clave(12), codigo: texto({ max: 256 }),
  });
  if (!invitacion || invitacion.length < 12 || !timingSafeEqual(huella(invitacion), huella(datos.codigo))) {
    throw new ErrorHttp(403, 'Invitación no válida o registro cerrado.', { codigo: 'Verifica el código con administración.' });
  }
  if (!db.prepare("SELECT 1 FROM integrantes WHERE activo=1 AND rol='admin'").get()) {
    throw new ErrorHttp(403, 'Registro no disponible.');
  }
  const hash = await hashPassword(datos.password);
  const alta = db.prepare(`INSERT INTO integrantes (nombre,correo,password_hash,rol,activo)
    VALUES (?,?,?,'personal',1) ON CONFLICT(correo) DO NOTHING`).run(datos.nombre, datos.correo, hash);
  if (!alta.changes) throw new ErrorHttp(409, 'Ese correo ya está registrado.', { correo: 'Usa otro correo.' });
  return { id: Number(alta.lastInsertRowid), nombre: datos.nombre, correo: datos.correo, rol: 'personal' };
}
