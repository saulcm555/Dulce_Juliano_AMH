import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, it } from 'node:test';
import { openDatabase, transaccion } from '../src/database.js';

describe('base de datos', () => {
  it('migra una base antigua que solo tenía integrantes sin perder datos', () => {
    const carpeta = mkdtempSync(path.join(tmpdir(), 'dulce-juliano-db-'));
    const archivo = path.join(carpeta, 'antigua.sqlite');
    try {
      const antigua = new DatabaseSync(archivo);
      antigua.exec(`CREATE TABLE integrantes (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL,
        correo TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL);
        INSERT INTO integrantes (nombre, correo, password_hash) VALUES ('Enny', 'enny@example.test', 'scrypt:a:b');`);
      antigua.close();

      const db = openDatabase(archivo);
      assert.equal(db.prepare('PRAGMA user_version').get().user_version, 2);
      assert.equal(db.prepare('SELECT nombre FROM integrantes').get().nombre, 'Enny');
      const tablas = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all().map((t) => t.name);
      assert.deepEqual(tablas, ['clientes', 'integrantes', 'pagos', 'pedidos']);
      db.close();
      openDatabase(archivo).close(); // reabrir no vuelve a migrar
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  });

  it('aplica claves foráneas y restricciones', () => {
    const db = openDatabase(':memory:');
    assert.equal(db.prepare('PRAGMA foreign_keys').get().foreign_keys, 1);
    assert.throws(() => db.exec(`INSERT INTO pagos (pedido_id, monto_centavos, metodo, fecha_pago, recibido_por, creado_en)
      VALUES (99, 100, 'efectivo', 'x', 99, 'x')`), /FOREIGN KEY/);
    db.close();
  });

  it('revierte la transacción completa si una parte falla', () => {
    const db = openDatabase(':memory:');
    db.exec("INSERT INTO integrantes (nombre, correo, password_hash) VALUES ('Enny', 'e@example.test', 'h')");
    assert.throws(() => transaccion(db, () => {
      db.exec("INSERT INTO integrantes (nombre, correo, password_hash) VALUES ('Otro', 'o@example.test', 'h')");
      throw new Error('fallo a mitad');
    }), /fallo a mitad/);
    assert.equal(db.prepare('SELECT count(*) AS total FROM integrantes').get().total, 1);
    db.close();
  });
});
