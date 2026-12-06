import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './passwords.js';

export function openDatabase(filename) {
  if (filename !== ':memory:') mkdirSync(path.dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS integrantes (
      id INTEGER PRIMARY KEY,
      nombre TEXT NOT NULL,
      correo TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL
    );
  `);
  return db;
}

// Repetir el seed actualiza la misma cuenta sin duplicar el integrante.
export async function seedMember(db, { correo, nombre, password }) {
  if (typeof correo !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim()) ||
      correo.length > 254 || typeof nombre !== 'string' || !nombre.trim() ||
      typeof password !== 'string' || password.length < 12 || password.length > 256) {
    throw new Error('Configura LAB_EMAIL, LAB_NAME y LAB_PASSWORD (12 a 256 caracteres) en backend/.env.');
  }
  const hash = await hashPassword(password);
  db.prepare(`INSERT INTO integrantes (nombre, correo, password_hash) VALUES (?, ?, ?)
    ON CONFLICT(correo) DO UPDATE SET nombre = excluded.nombre, password_hash = excluded.password_hash`)
    .run(nombre.trim(), correo.trim().toLowerCase(), hash);
}
