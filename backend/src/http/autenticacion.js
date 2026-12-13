import jwt from 'jsonwebtoken';

const issuer = 'dulce-juliano';
const audience = 'dulce-juliano-app';

export function firmarToken(integranteId, config, version = 0) {
  return jwt.sign({ version }, config.jwtSecret, {
    algorithm: 'HS256', subject: String(integranteId), expiresIn: config.tokenTtlSeconds, issuer, audience,
  });
}

/**
 * Exige `Authorization: Bearer <token>` válido de un integrante existente.
 * Deja el perfil en `req.integrante` para registrar quién crea o cobra cada pedido.
 */
export function requerirAutenticacion({ db, config }) {
  const buscar = db.prepare('SELECT id, nombre, correo, rol, version_sesion FROM integrantes WHERE id = ? AND activo = 1');
  return (req, res, next) => {
    const noAutorizado = () => res.status(401).set('WWW-Authenticate', 'Bearer')
      .json({ message: 'Sesión no válida o vencida. Inicia sesión nuevamente.' });
    const match = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') || '');
    if (!match) return noAutorizado();
    let claims;
    try {
      claims = jwt.verify(match[1], config.jwtSecret, { algorithms: ['HS256'], issuer, audience });
    } catch {
      return noAutorizado();
    }
    if (typeof claims !== 'object' || !claims.exp || !/^\d+$/.test(claims.sub || '')) return noAutorizado();
    const id = Number(claims.sub);
    if (!Number.isSafeInteger(id) || id < 1) return noAutorizado();
    const integrante = buscar.get(id);
    if (!integrante || (claims.version ?? 0) !== integrante.version_sesion) return noAutorizado();
    req.integrante = { id: integrante.id, nombre: integrante.nombre, correo: integrante.correo, rol: integrante.rol };
    return next();
  };
}
export function soloAdministracion(req, res, next) {
  if (req.integrante.rol !== 'admin') return res.status(403).json({ message: 'Esta acción requiere permisos de administración.' });
  next();
}
