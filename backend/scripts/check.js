import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';

const config = loadConfig();
const correo = process.env.CHECK_EMAIL || process.env.LAB_EMAIL;
const baseUrl = (process.env.API_TEST_URL || `http://localhost:${config.port}`).replace(/\/+$/, '');
try {
  const health = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(15000) });
  assert.equal(health.status, 200);
  const login = (password) => fetch(`${baseUrl}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo: correo, password }), signal: AbortSignal.timeout(15000),
  });
  const response = await login(process.env.CHECK_PASSWORD || process.env.LAB_PASSWORD);
  assert.equal(response.status, 200);
  const { accessToken } = await response.json();
  const authorized = await fetch(`${baseUrl}/auth/me`, {
    headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(15000),
  });
  assert.equal(authorized.status, 200);
  const perfil = await authorized.json();
  assert.deepEqual(Object.keys(perfil).sort(), ['correo', 'id', 'nombre', 'rol']);
  assert.equal(perfil.correo, correo.trim().toLowerCase());
  assert.equal((await fetch(`${baseUrl}/auth/me`, { signal: AbortSignal.timeout(15000) })).status, 401);
  // Solo lecturas: la comprobación no crea ni modifica datos del negocio.
  const conToken = (ruta) => fetch(`${baseUrl}${ruta}`, {
    headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(15000),
  });
  for (const ruta of ['/clientes?limite=1', '/pedidos?limite=1', '/finanzas/resumen']) {
    assert.equal((await conToken(ruta)).status, 200);
    assert.equal((await fetch(`${baseUrl}${ruta}`, { signal: AbortSignal.timeout(15000) })).status, 401);
  }
  assert.equal((await login('')).status, 400);
  assert.equal((await login('credencial-incorrecta-de-comprobacion')).status, 401);
  console.log(`Comprobación correcta en ${baseUrl}: health, login, perfil, clientes, pedidos y finanzas responden 200 con token y 401 sin él; credenciales incorrectas 401.`);
} catch {
  console.error('La comprobación falló. Revisa que la API esté iniciada, la URL y la cuenta de backend/.env. No se imprimen credenciales ni respuestas.');
  process.exitCode = 1;
}
