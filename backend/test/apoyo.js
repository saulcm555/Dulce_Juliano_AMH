import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { openDatabase, seedMember } from '../src/database.js';

export const CUENTA = { correo: 'integrante@example.test', password: 'solo-para-pruebas-123', nombre: 'Enny' };
export const AHORA = '2026-12-07T15:00:00.000Z';
export const FUTURO = '2027-01-10T14:00:00-05:00';

/**
 * Levanta la API real sobre SQLite en memoria y una carpeta temporal de imágenes.
 * El reloj es controlable (`entorno.ahora = ...`) para probar fechas sin depender del día.
 */
export async function iniciarEntorno() {
  const imagenesPath = mkdtempSync(path.join(tmpdir(), 'dulce-juliano-img-'));
  const config = { ...loadConfig({ JWT_SECRET: 'clave-aislada-de-pruebas-con-mas-de-32-bytes' }), imagenesPath, maxImagenBytes: 1024 };
  const db = openDatabase(':memory:');
  await seedMember(db, CUENTA);
  const entorno = { db, config, imagenesPath, ahora: AHORA };
  const app = await createApp({ db, config, reloj: () => new Date(entorno.ahora) });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const login = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo: CUENTA.correo, password: CUENTA.password }),
  });
  const { accessToken } = await login.json();

  /** Petición autenticada con JSON. Devuelve status, cuerpo y encabezados. */
  entorno.api = async (metodo, ruta, cuerpo, { token = accessToken } = {}) => {
    const respuesta = await fetch(`${baseUrl}${ruta}`, {
      method: metodo,
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: cuerpo === undefined ? undefined : typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
    });
    const texto = await respuesta.text();
    let json = null;
    try { json = texto ? JSON.parse(texto) : null; } catch { json = texto; }
    return { status: respuesta.status, body: json, headers: respuesta.headers };
  };
  entorno.fetchCrudo = (ruta, opciones = {}) => fetch(`${baseUrl}${ruta}`, {
    ...opciones, headers: { Authorization: `Bearer ${accessToken}`, ...opciones.headers },
  });
  entorno.cerrar = async () => {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    db.close();
    rmSync(imagenesPath, { recursive: true, force: true });
  };

  entorno.crearCliente = async (datos = {}) => (await entorno.api('POST', '/clientes', {
    nombreCompleto: 'María Zambrano', telefono: '0990000214', ...datos,
  })).body;
  entorno.crearPedido = async (datos = {}) => {
    const clienteId = datos.clienteId ?? (await entorno.crearCliente({ telefono: `09${Math.floor(Math.random() * 1e8)}`.padEnd(10, '0') })).id;
    return entorno.api('POST', '/pedidos', {
      clienteId, tipoProducto: 'Pastel', sabor: 'Chocolate', porciones: 20, diseno: 'Crema rosa',
      fechaEntrega: FUTURO, costoTotal: 45, ...datos,
    });
  };
  return entorno;
}
