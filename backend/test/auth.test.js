import assert from 'node:assert/strict';
import { once } from 'node:events';
import { afterEach, beforeEach, describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { openDatabase, seedMember } from '../src/database.js';

const credentials = { correo: 'integrante@example.test', password: 'solo-para-pruebas-123' };
const member = { ...credentials, nombre: 'Integrante de prueba' };
const config = loadConfig({ JWT_SECRET: 'clave-aislada-de-pruebas-con-mas-de-32-bytes' });
let db, server, baseUrl;
const token = (options = {}, secret = config.jwtSecret) => jwt.sign({}, secret, {
  subject: '1', issuer: 'dulce-juliano', audience: 'dulce-juliano-app', expiresIn: 3600, ...options,
});
const login = (body = credentials) => fetch(`${baseUrl}/auth/login`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});
const profile = (authorization) => fetch(`${baseUrl}/auth/me`, {
  headers: authorization ? { Authorization: authorization } : {},
});

beforeEach(async () => {
  db = openDatabase(':memory:');
  await seedMember(db, member);
  const app = await createApp({ db, config });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
afterEach(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  db.close();
});

describe('autenticación HTTP real con SQLite', () => {
  it('repetir el seed no habilita otra cuenta ni sus tokens', async () => {
    await seedMember(db, { correo: 'segunda@example.test', password: 'otra-clave-valida-123', nombre: 'Otra cuenta' });
    assert.equal((await login({ correo: 'segunda@example.test', password: 'otra-clave-valida-123' })).status, 401);
    assert.equal((await profile(`Bearer ${token({ subject: '2' })}`)).status, 401);
    assert.equal((await login()).status, 200);
  });
  it('login correcto y el mismo perfil: 200 con token y 401 sin autorización', async () => {
    const response = await login({ ...credentials, correo: '  INTEGRANTE@EXAMPLE.TEST ' });
    assert.equal(response.status, 200);
    const session = await response.json();
    assert.equal(session.tokenType, 'Bearer');
    assert.equal(session.expiresIn, 3600);
    const claims = jwt.verify(session.accessToken, config.jwtSecret);
    assert.equal(claims.exp - claims.iat, 3600);
    const authorized = await profile(`Bearer ${session.accessToken}`);
    assert.equal(authorized.status, 200);
    assert.equal(authorized.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await authorized.json(), { id: 1, nombre: member.nombre, correo: member.correo, rol: 'admin' });
    assert.equal((await profile()).status, 401);
  });

  it('contraseña incorrecta y correo inexistente devuelven el mismo 401 genérico', async () => {
    const wrongPassword = await login({ ...credentials, password: 'incorrecta' });
    const unknownEmail = await login({ ...credentials, correo: 'desconocido@example.test' });
    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.deepEqual(await wrongPassword.json(), await unknownEmail.json());
  });

  it('rechaza tokens malformados, vencidos, alterados, de otra firma o audiencia', async () => {
    const cases = [
      'Bearer invalido', 'Basic credenciales', 'Bearer',
      `Bearer ${token({ expiresIn: -1 })}`,
      `Bearer ${token({}, 'otra-clave-de-pruebas-de-mas-de-32-bytes')}`,
      `Bearer ${token({ audience: 'otra-app' })}`,
      `Bearer ${token({ issuer: 'otro-servidor' })}`,
      `Bearer ${token({ algorithm: 'HS384' })}`,
      `Bearer ${token({ subject: '999' })}`,
      `Bearer ${token({ subject: '9999999999999999999999999999999999999999' })}`,
      `Bearer ${token()}alterado`,
      `Bearer ${jwt.sign({ sub: '1', iss: 'dulce-juliano', aud: 'dulce-juliano-app' }, config.jwtSecret)}`,
    ];
    for (const authorization of cases) {
      const response = await profile(authorization);
      assert.equal(response.status, 401);
      assert.equal(response.headers.get('www-authenticate'), 'Bearer');
      assert.deepEqual(Object.keys(await response.json()), ['message']);
    }
  });

  it('almacena un hash con sal y el seed es repetible sin duplicar integrantes', async () => {
    const before = db.prepare('SELECT * FROM integrantes').get();
    assert.ok(before.password_hash.startsWith('scrypt:'));
    assert.ok(!before.password_hash.includes(member.password));
    await seedMember(db, { ...member, nombre: 'Nombre actualizado' });
    const after = db.prepare('SELECT * FROM integrantes').get();
    assert.deepEqual(after, before);
    assert.equal(after.id, before.id);
    assert.equal(db.prepare('SELECT count(*) AS total FROM integrantes').get().total, 1);
    assert.equal((await login()).status, 200);
  });

  it('valida cuerpos inválidos y consultas parametrizadas', async () => {
    for (const body of [{}, { correo: 7, password: [] }, { ...credentials, password: 'x'.repeat(257) }]) {
      assert.equal((await login(body)).status, 400);
    }
    assert.equal((await login({ ...credentials, correo: "' OR 1=1 --" })).status, 401);
    const malformed = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{malformed',
    });
    assert.equal(malformed.status, 400);
    const huge = await login({ ...credentials, password: 'x'.repeat(17000) });
    assert.equal(huge.status, 413);
  });

  it('limita intentos de ingreso', async () => {
    for (let index = 0; index < 30; index++) assert.equal((await login({})).status, 400);
    assert.equal((await login()).status, 429);
  });

  it('expone health, Swagger y su contrato con Bearer sin persistir autorización', async () => {
    assert.deepEqual(await (await fetch(`${baseUrl}/health`)).json(), { status: 'ok' });
    const spec = await (await fetch(`${baseUrl}/openapi.json`)).json();
    assert.ok(spec.paths['/auth/login'].post);
    assert.deepEqual(spec.paths['/auth/me'].get.security, [{ bearerAuth: [] }]);
    assert.equal((await fetch(`${baseUrl}/docs/`)).status, 200);
    const init = await (await fetch(`${baseUrl}/docs/swagger-ui-init.js`)).text();
    assert.match(init, /"persistAuthorization": false/);
  });

  it('exige una clave de firma fuerte y vencimiento positivo', () => {
    assert.throws(() => loadConfig({ JWT_SECRET: 'corta' }), /JWT_SECRET/);
    assert.throws(() => loadConfig({ JWT_SECRET: config.jwtSecret, TOKEN_TTL_SECONDS: '0' }), /TOKEN_TTL/);
  });
});

describe('edición de la cuenta', () => {
  const editar = (cuerpo, jwtToken = token()) => fetch(`${baseUrl}/auth/me`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwtToken}` }, body: JSON.stringify(cuerpo),
  });
  it('actualiza el nombre y conserva id y acceso', async () => {
    const res = await editar({ nombre: 'Mi negocio' });
    assert.equal(res.status, 200);
    const datos = await res.json();
    assert.deepEqual(datos.usuario, { id: 1, nombre: 'Mi negocio', correo: credentials.correo, rol: 'admin' });
    assert.equal((await profile(`Bearer ${datos.accessToken}`)).status, 200);
  });
  it('rechaza el cambio sensible sin clave actual o con clave incorrecta sin modificar nada', async () => {
    for (const cuerpo of [{ correo: 'nuevo@example.test' }, { nuevaPassword: 'otra-clave-valida-123', passwordActual: 'incorrecta' }]) {
      assert.equal((await editar(cuerpo)).status, 400);
    }
    assert.equal((await login()).status, 200);
  });
  it('cambia correo y contraseña, invalida el token antiguo y acepta solo los nuevos datos', async () => {
    const respuesta = await editar({ correo: ' NUEVO@example.test ', nuevaPassword: 'nueva-clave-segura-123', passwordActual: credentials.password });
    assert.equal(respuesta.status, 200);
    const datos = await respuesta.json();
    assert.equal(datos.usuario.correo, 'nuevo@example.test');
    const antes = db.prepare('SELECT * FROM integrantes').all();
    assert.equal(await seedMember(db, member), false);
    assert.deepEqual(db.prepare('SELECT * FROM integrantes').all(), antes);
    assert.equal((await profile(`Bearer ${token()}`)).status, 401);
    assert.equal((await profile(`Bearer ${datos.accessToken}`)).status, 200);
    assert.equal((await login()).status, 401);
    assert.equal((await login({ correo: 'nuevo@example.test', password: 'nueva-clave-segura-123' })).status, 200);
    const fila = db.prepare('SELECT password_hash FROM integrantes WHERE id = 1').get();
    assert.ok(!fila.password_hash.includes('nueva-clave-segura-123'));
    assert.deepEqual(Object.keys(datos).sort(), ['accessToken', 'usuario']);
  });
  it('rechaza datos malformados y campos ajenos a la cuenta', async () => {
    for (const cuerpo of [null, [], {}, { nombre: '' }, { correo: 'no-es-correo' }, { nuevaPassword: 'corta' }, { id: 2 }, { version_sesion: 0 }]) {
      assert.equal((await editar(cuerpo)).status, 400);
    }
  });
  it('no permite tomar el correo de otra cuenta y conserva la propia', async () => {
    db.exec("INSERT INTO integrantes (nombre,correo,password_hash) VALUES ('Otra', 'ocupado@example.test', 'inactivo')");
    assert.equal((await editar({ correo: 'ocupado@example.test', passwordActual: credentials.password })).status, 409);
    assert.equal((await login()).status, 200);
  });
});
