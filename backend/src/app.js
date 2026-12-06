import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import swaggerUi from 'swagger-ui-express';
import { hashPassword, verifyPassword } from './passwords.js';
import { openapi } from './openapi.js';

const issuer = 'dulce-juliano';
const audience = 'dulce-juliano-app';

export async function createApp({ db, config }) {
  const app = express();
  app.disable('x-powered-by');
  // No se registran cuerpos, contraseñas, tokens ni encabezados.
  app.use(cors({ origin: config.corsOrigins.length ? config.corsOrigins : true }));
  app.use(express.json({ limit: '8kb' }));
  app.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.get('/openapi.json', (_req, res) => res.json(openapi));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi, {
    swaggerOptions: { persistAuthorization: false, validatorUrl: null },
    customSiteTitle: 'Dulce Juliano · API',
  }));

  // Un hash de respaldo hace el mismo trabajo criptográfico si el correo no existe.
  const dummyHash = await hashPassword('cuenta-inexistente');
  app.post('/auth/login', rateLimit({
    windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { message: 'Demasiados intentos. Intenta de nuevo más tarde.' },
  }), async (req, res) => {
    const { correo, password } = req.body || {};
    if (typeof correo !== 'string' || typeof password !== 'string' ||
        !correo.trim() || correo.length > 254 || !password || password.length > 256) {
      return res.status(400).json({ message: 'Ingresa correo y contraseña válidos.' });
    }
    const member = db.prepare('SELECT id, password_hash FROM integrantes WHERE correo = ?')
      .get(correo.trim().toLowerCase());
    const valid = await verifyPassword(password, member?.password_hash || dummyHash);
    if (!member || !valid) return res.status(401).json({ message: 'Correo o contraseña incorrectos.' });
    const accessToken = jwt.sign({}, config.jwtSecret, {
      algorithm: 'HS256', subject: String(member.id), expiresIn: config.tokenTtlSeconds, issuer, audience,
    });
    return res.json({ accessToken, tokenType: 'Bearer', expiresIn: config.tokenTtlSeconds });
  });

  app.get('/auth/me', (req, res) => {
    const unauthorized = () => res.status(401).set('WWW-Authenticate', 'Bearer')
      .json({ message: 'Sesión no válida o vencida. Inicia sesión nuevamente.' });
    const match = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') || '');
    if (!match) return unauthorized();
    let claims;
    try {
      claims = jwt.verify(match[1], config.jwtSecret, { algorithms: ['HS256'], issuer, audience });
    } catch {
      return unauthorized();
    }
    if (typeof claims !== 'object' || !claims.exp || !/^\d+$/.test(claims.sub || '')) return unauthorized();
    const id = Number(claims.sub);
    if (!Number.isSafeInteger(id) || id < 1) return unauthorized();
    const member = db.prepare('SELECT id, nombre, correo FROM integrantes WHERE id = ?').get(id);
    return member ? res.json(member) : unauthorized();
  });

  app.use((_req, res) => res.status(404).json({ message: 'Ruta no encontrada.' }));
  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'JSON inválido.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Solicitud demasiado grande.' });
    // No imprimir error: podría incluir datos recibidos del cliente.
    return res.status(500).json({ message: 'No se pudo procesar la solicitud.' });
  });
  return app;
}
