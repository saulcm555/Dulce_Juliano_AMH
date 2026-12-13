import cors from 'cors';
import express, { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { firmarToken, requerirAutenticacion } from './http/autenticacion.js';
import { manejadorErrores, rutaNoEncontrada } from './http/errores.js';
import { crearRepositorioClientes } from './modulos/clientes/repositorio.js';
import { rutasClientes } from './modulos/clientes/rutas.js';
import { crearServicioClientes } from './modulos/clientes/servicio.js';
import { crearServicioFinanzas } from './modulos/finanzas/servicio.js';
import { crearAlmacenamientoImagenes } from './modulos/imagenes/almacenamiento.js';
import { rutasImagenes } from './modulos/imagenes/rutas.js';
import { crearServicioImagenes } from './modulos/imagenes/servicio.js';
import { crearRepositorioPagos } from './modulos/pagos/repositorio.js';
import { crearServicioPagos } from './modulos/pagos/servicio.js';
import { crearRepositorioPedidos } from './modulos/pedidos/repositorio.js';
import { rutasPedidos } from './modulos/pedidos/rutas.js';
import { crearServicioPedidos } from './modulos/pedidos/servicio.js';
import { hashPassword, verifyPassword } from './passwords.js';
import { actualizarCuenta, registrarPersonal } from './modulos/cuenta.js';
import { openapi } from './openapi.js';

/** Crea los servicios con sus dependencias. `reloj` permite fijar la hora en pruebas. */
function crearServicios({ db, config, reloj }) {
  const repoPedidos = crearRepositorioPedidos(db);
  const repoPagos = crearRepositorioPagos(db);
  const pagos = crearServicioPagos({ db, repositorio: repoPagos, pedidos: repoPedidos, reloj });
  return {
    clientes: crearServicioClientes({ db, repositorio: crearRepositorioClientes(db), reloj }),
    pedidos: crearServicioPedidos({ db, repositorio: repoPedidos, pagos, reloj }),
    pagos,
    imagenes: crearServicioImagenes({
      db, pedidos: repoPedidos, almacenamiento: crearAlmacenamientoImagenes(config.imagenesPath), reloj,
    }),
    finanzas: crearServicioFinanzas({ db, pagos: repoPagos, offsetZonaHoraria: config.offsetZonaHoraria, reloj }),
  };
}

export async function createApp({ db, config, reloj }) {
  const app = express();
  const servicios = crearServicios({ db, config, reloj });
  await servicios.imagenes.limpiarPendientes();
  app.disable('x-powered-by');
  // No se registran cuerpos, contraseñas, tokens ni encabezados.
  app.use(cors({ origin: config.corsOrigins.length ? config.corsOrigins : true, exposedHeaders: ['Location'] }));
  app.use(express.json({ limit: '16kb' }));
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
  const buscarIntegrante = db.prepare('SELECT id, password_hash, version_sesion FROM integrantes WHERE correo = ? AND activo = 1');
  app.post('/auth/login', rateLimit({
    windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { message: 'Demasiados intentos. Intenta de nuevo más tarde.' },
  }), async (req, res) => {
    const { correo, password } = req.body || {};
    if (typeof correo !== 'string' || typeof password !== 'string' ||
        !correo.trim() || correo.length > 254 || !password || password.length > 256) {
      return res.status(400).json({ message: 'Ingresa correo y contraseña válidos.' });
    }
    const member = buscarIntegrante.get(correo.trim().toLowerCase());
    const valid = await verifyPassword(password, member?.password_hash || dummyHash);
    if (!member || !valid) return res.status(401).json({ message: 'Correo o contraseña incorrectos.' });
    return res.json({ accessToken: firmarToken(member.id, config, member.version_sesion), tokenType: 'Bearer', expiresIn: config.tokenTtlSeconds });
  });

  app.post('/auth/registro', rateLimit({
    windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { message: 'Demasiados intentos. Intenta de nuevo más tarde.' },
  }), async (req, res) => {
    res.status(201).json(await registrarPersonal(db, req.body, config.invitacion));
  });

  // Todo lo que sigue exige un token válido.
  const privado = Router();
  privado.use(requerirAutenticacion({ db, config }));
  privado.patch('/auth/me', rateLimit({ windowMs: 15 * 60 * 1000, limit: 15, message: { message: 'Demasiados intentos. Intenta de nuevo más tarde.' } }), async (req, res) => {
    const resultado = await actualizarCuenta(db, req.integrante.id, req.body);
    res.json({ usuario: resultado.usuario, accessToken: firmarToken(req.integrante.id, config, resultado.version) });
  });
  privado.get('/auth/me', (req, res) => res.json(req.integrante));
  privado.use('/clientes', rutasClientes(servicios.clientes));
  privado.use('/pedidos', rutasImagenes(servicios.imagenes, config), rutasPedidos(servicios));
  privado.get('/finanzas/resumen', (req, res) => res.json(servicios.finanzas.resumen(req.query)));
  app.use(privado);

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);
  return app;
}
