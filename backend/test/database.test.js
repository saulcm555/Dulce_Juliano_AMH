import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, it } from 'node:test';
import { MIGRACIONES, openDatabase, transaccion } from '../src/database.js';

const SEMILLA = `INSERT INTO integrantes (nombre, correo, password_hash) VALUES ('Enny', 'e@example.test', 'h');
  INSERT INTO clientes (nombre_completo, nombre_busqueda, telefono, creado_por, creado_en, actualizado_en) VALUES ('A', 'a', '0990000000', 1, 'x', 'x');
  INSERT INTO pedidos (cliente_id, tipo_producto, sabor, porciones, diseno, fecha_entrega, costo_total_centavos, creado_por, creado_en, actualizado_en)
    VALUES (1, 'Pastel', 'Chocolate', 10, 'd', 'x', 1000, 1, 'x', 'x');
  INSERT INTO pagos (pedido_id, monto_centavos, metodo, fecha_pago, notas, recibido_por, creado_en) VALUES (1, 500, 'efectivo', 'x', 'nota', 1, 'x');`;
const ANULAR = "UPDATE pagos SET anulado_en = '2026-12-07T15:00:00.000Z', anulado_por = 1, motivo_anulacion = 'Monto mal digitado'";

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
      assert.equal(db.prepare('PRAGMA user_version').get().user_version, MIGRACIONES.length);
      assert.equal(db.prepare('SELECT nombre FROM integrantes').get().nombre, 'Enny');
      const tablas = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all().map((t) => t.name);
      assert.deepEqual(tablas, ['archivos_pendientes', 'clientes', 'integrantes', 'operaciones', 'pagos', 'pedidos', 'secuencias']);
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

  it('migra una base versión 2 con clientes y pagos sin perderlos', () => {
    const carpeta = mkdtempSync(path.join(tmpdir(), 'dulce-juliano-db-'));
    const archivo = path.join(carpeta, 'v2.sqlite');
    try {
      const v2 = new DatabaseSync(archivo);
      MIGRACIONES.slice(0, 2).forEach((sql) => v2.exec(sql));
      v2.exec(`PRAGMA user_version = 2; ${SEMILLA}`);
      v2.close();

      const db = openDatabase(archivo);
      assert.equal(db.prepare('PRAGMA user_version').get().user_version, MIGRACIONES.length);
      const pago = db.prepare('SELECT * FROM pagos').get();
      assert.equal(pago.monto_centavos, 500);
      assert.equal(pago.notas, 'nota');
      assert.deepEqual([pago.anulado_en, pago.anulado_por, pago.motivo_anulacion], [null, null, null]);
      const cliente = db.prepare('SELECT nombre_completo, ubicacion FROM clientes').get();
      assert.deepEqual([cliente.nombre_completo, cliente.ubicacion], ['A', null]);
      db.close();
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  });

  describe('integridad de pagos con SQL directo', () => {
    const conPago = () => {
      const db = openDatabase(':memory:');
      db.exec(SEMILLA);
      return db;
    };

    it('no se borran: ni directo ni en cascada desde el pedido', () => {
      const db = conPago();
      assert.throws(() => db.exec('DELETE FROM pagos'), /no se borran/);
      assert.throws(() => db.exec('DELETE FROM pedidos'), /no se borran/);
      db.close();
    });

    it('ningún dato del pago se modifica, incluidos id y notas', () => {
      const db = conPago();
      // Destinos válidos, para que falle el trigger y no una clave foránea.
      db.exec(`INSERT INTO integrantes (nombre, correo, password_hash) VALUES ('Otro', 'o@example.test', 'h');
        INSERT INTO pedidos (cliente_id, tipo_producto, sabor, porciones, diseno, fecha_entrega, costo_total_centavos, creado_por, creado_en, actualizado_en)
          SELECT cliente_id, tipo_producto, sabor, porciones, diseno, fecha_entrega, costo_total_centavos, creado_por, creado_en, actualizado_en FROM pedidos;`);
      for (const cambio of ['id = 99', 'pedido_id = 2', 'monto_centavos = 1', "metodo = 'tarjeta'", "fecha_pago = 'y'",
        "notas = 'otra'", 'notas = NULL', 'recibido_por = 2', "creado_en = 'y'"]) {
        assert.throws(() => db.exec(`UPDATE pagos SET ${cambio}`), /no se modifican/, cambio);
      }
      assert.throws(() => db.exec(`${ANULAR}, notas = 'otra'`), /no se modifican/);
      db.close();
    });

    it('la anulación debe ser completa, con fecha válida y motivo de 3 a 300 caracteres', () => {
      const db = conPago();
      for (const sql of [
        "UPDATE pagos SET anulado_en = '2026-12-07T15:00:00.000Z'",
        "UPDATE pagos SET anulado_en = 'x', anulado_por = 1, motivo_anulacion = 'Error'",
        "UPDATE pagos SET anulado_en = '2026-12-07T15:00:00.000Z', anulado_por = 1, motivo_anulacion = '  a '",
        `UPDATE pagos SET anulado_en = '2026-12-07T15:00:00.000Z', anulado_por = 1, motivo_anulacion = '${'a'.repeat(301)}'`,
        'UPDATE pagos SET notas = notas',
        "UPDATE pagos SET anulado_en = '2026-02-30T15:00:00.000Z', anulado_por = 1, motivo_anulacion = 'Error'",
        "UPDATE pagos SET anulado_en = '2026-12-07 15:00:00', anulado_por = 1, motivo_anulacion = 'Error'",
        "UPDATE pagos SET anulado_en = '2026-12-07T10:00:00.000-05:00', anulado_por = 1, motivo_anulacion = 'Error'",
      ]) assert.throws(() => db.exec(sql), /requiere fecha ISO UTC válida/, sql);
      assert.equal(db.prepare('SELECT anulado_en FROM pagos').get().anulado_en, null);
      db.close();
    });

    it('el responsable debe existir aunque la conexión desactive las claves foráneas', () => {
      const db = conPago();
      db.exec('PRAGMA foreign_keys = OFF');
      for (const responsable of ['NULL', '999']) {
        assert.throws(() => db.exec(ANULAR.replace('anulado_por = 1', `anulado_por = ${responsable}`)), /responsable de la anulación no existe/, responsable);
      }
      db.exec(ANULAR);
      assert.equal(db.prepare('SELECT anulado_por FROM pagos').get().anulado_por, 1);
      db.close();
    });

    it('la anulación es definitiva', () => {
      const db = conPago();
      db.exec(ANULAR);
      assert.throws(() => db.exec('UPDATE pagos SET anulado_en = NULL, anulado_por = NULL, motivo_anulacion = NULL'), /ya estaba anulado/);
      assert.throws(() => db.exec("UPDATE pagos SET motivo_anulacion = 'Otro motivo'"), /ya estaba anulado/);
      db.close();
    });

    it('no se anulan pagos de pedidos entregados o cancelados', () => {
      const db = conPago();
      for (const estado of ['entregado', 'cancelado']) {
        db.exec(`UPDATE pedidos SET estado = '${estado}'`);
        assert.throws(() => db.exec(ANULAR), /entregado o cancelado/, estado);
      }
      db.close();
    });

    it('un pago no puede registrarse ya anulado', () => {
      const db = conPago();
      assert.throws(() => db.exec(`INSERT INTO pagos (pedido_id, monto_centavos, metodo, fecha_pago, recibido_por, creado_en, motivo_anulacion)
        VALUES (1, 100, 'efectivo', 'x', 1, 'x', 'antes de tiempo')`), /se registra vigente/);
      db.close();
    });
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
