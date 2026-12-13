import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './passwords.js';

/**
 * Migraciones en orden. PRAGMA user_version guarda cuántas se aplicaron, así una base
 * existente (solo con integrantes) se actualiza sin perder datos. Nunca editar una
 * migración publicada: agregar una nueva al final.
 */
export const MIGRACIONES = [
  `CREATE TABLE IF NOT EXISTS integrantes (
     id INTEGER PRIMARY KEY,
     nombre TEXT NOT NULL,
     correo TEXT NOT NULL UNIQUE COLLATE NOCASE,
     password_hash TEXT NOT NULL
   );`,
  // Dinero en centavos enteros. El monto pagado y el saldo se derivan de la tabla pagos
  // para que nunca queden desincronizados.
  `CREATE TABLE clientes (
     id INTEGER PRIMARY KEY,
     nombre_completo TEXT NOT NULL,
     -- Minúsculas y sin tildes: "jose" encuentra a "José".
     nombre_busqueda TEXT NOT NULL,
     telefono TEXT NOT NULL UNIQUE,
     notas TEXT,
     creado_por INTEGER NOT NULL REFERENCES integrantes(id),
     creado_en TEXT NOT NULL,
     actualizado_en TEXT NOT NULL
   );
   CREATE TABLE pedidos (
     id INTEGER PRIMARY KEY,
     cliente_id INTEGER NOT NULL REFERENCES clientes(id) ON DELETE RESTRICT,
     tipo_producto TEXT NOT NULL,
     sabor TEXT NOT NULL,
     relleno TEXT,
     porciones INTEGER NOT NULL CHECK (porciones > 0),
     diseno TEXT NOT NULL,
     fecha_entrega TEXT NOT NULL,
     estado TEXT NOT NULL DEFAULT 'pendiente'
       CHECK (estado IN ('pendiente', 'en_proceso', 'listo', 'entregado', 'cancelado')),
     costo_total_centavos INTEGER NOT NULL CHECK (costo_total_centavos > 0),
     notas TEXT,
     imagen_referencia TEXT,
     imagen_comprobante TEXT,
     creado_por INTEGER NOT NULL REFERENCES integrantes(id),
     creado_en TEXT NOT NULL,
     actualizado_en TEXT NOT NULL
   );
   CREATE INDEX pedidos_fecha_entrega ON pedidos (fecha_entrega);
   CREATE INDEX pedidos_cliente ON pedidos (cliente_id);
   CREATE INDEX pedidos_estado ON pedidos (estado);
   CREATE TABLE pagos (
     id INTEGER PRIMARY KEY,
     pedido_id INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
     monto_centavos INTEGER NOT NULL CHECK (monto_centavos > 0),
     metodo TEXT NOT NULL CHECK (metodo IN ('efectivo', 'transferencia', 'tarjeta')),
     fecha_pago TEXT NOT NULL,
     notas TEXT,
     recibido_por INTEGER NOT NULL REFERENCES integrantes(id),
     creado_en TEXT NOT NULL
   );
   CREATE INDEX pagos_pedido ON pagos (pedido_id);
   CREATE INDEX pagos_fecha ON pagos (fecha_pago);`,
  // Un pago mal registrado se anula, no se borra: queda quién, cuándo y por qué.
  // Los triggers repiten las reglas de la API para que tampoco se rompan con SQL a mano.
  // No son una frontera de seguridad: quien tenga el archivo puede borrarlos.
  `ALTER TABLE pagos ADD COLUMN anulado_en TEXT;
   ALTER TABLE pagos ADD COLUMN anulado_por INTEGER REFERENCES integrantes(id);
   ALTER TABLE pagos ADD COLUMN motivo_anulacion TEXT;
   CREATE TRIGGER pagos_sin_borrado BEFORE DELETE ON pagos
   BEGIN SELECT RAISE(ABORT, 'Los pagos no se borran; se anulan.'); END;
   CREATE TRIGGER pagos_nacen_vigentes BEFORE INSERT ON pagos
   WHEN NEW.anulado_en IS NOT NULL OR NEW.anulado_por IS NOT NULL OR NEW.motivo_anulacion IS NOT NULL
   BEGIN SELECT RAISE(ABORT, 'Un pago se registra vigente; se anula después.'); END;
   -- La única modificación posible es vigente -> anulado, completa y una sola vez.
   CREATE TRIGGER pagos_solo_anulacion BEFORE UPDATE ON pagos
   BEGIN
     SELECT CASE
       WHEN OLD.anulado_en IS NOT NULL
         THEN RAISE(ABORT, 'El pago ya estaba anulado.')
       WHEN NEW.id IS NOT OLD.id OR NEW.pedido_id IS NOT OLD.pedido_id
         OR NEW.monto_centavos IS NOT OLD.monto_centavos OR NEW.metodo IS NOT OLD.metodo
         OR NEW.fecha_pago IS NOT OLD.fecha_pago OR NEW.notas IS NOT OLD.notas
         OR NEW.recibido_por IS NOT OLD.recibido_por OR NEW.creado_en IS NOT OLD.creado_en
         THEN RAISE(ABORT, 'Los datos de un pago no se modifican; anúlalo y registra otro.')
       -- SQLite normaliza fechas imposibles (30 de febrero -> 2 de marzo): se exige que la
       -- fecha ya esté en la forma canónica de toISOString(), así un día inexistente no coincide.
       WHEN NEW.anulado_en IS NULL OR NEW.anulado_en IS NOT strftime('%Y-%m-%dT%H:%M:%fZ', NEW.anulado_en)
         OR NEW.motivo_anulacion IS NULL OR length(trim(NEW.motivo_anulacion)) NOT BETWEEN 3 AND 300
         THEN RAISE(ABORT, 'La anulación requiere fecha ISO UTC válida y motivo de 3 a 300 caracteres.')
       -- Se comprueba aquí y no solo con la clave foránea, que una conexión puede desactivar.
       WHEN NOT EXISTS (SELECT 1 FROM integrantes WHERE id = NEW.anulado_por)
         THEN RAISE(ABORT, 'El responsable de la anulación no existe.')
       WHEN (SELECT estado FROM pedidos WHERE id = OLD.pedido_id) IN ('entregado', 'cancelado')
         THEN RAISE(ABORT, 'No se anulan pagos de un pedido entregado o cancelado.')
     END;
   END;`,
  'ALTER TABLE clientes ADD COLUMN ubicacion TEXT;',
  `ALTER TABLE integrantes ADD COLUMN version_sesion INTEGER NOT NULL DEFAULT 0;`,
  `ALTER TABLE integrantes ADD COLUMN rol TEXT NOT NULL DEFAULT 'personal' CHECK(rol IN ('admin','personal'));
   ALTER TABLE integrantes ADD COLUMN activo INTEGER NOT NULL DEFAULT 0 CHECK(activo IN (0,1));
   UPDATE integrantes SET rol='admin', activo=1 WHERE id=(SELECT MIN(id) FROM integrantes);
   UPDATE integrantes SET version_sesion=version_sesion+1 WHERE activo=0;`,
  `CREATE TABLE secuencias (entidad TEXT PRIMARY KEY, ultimo INTEGER NOT NULL);
   INSERT INTO secuencias SELECT 'pedidos', COALESCE(MAX(id),0) FROM pedidos;
   INSERT INTO secuencias SELECT 'clientes', COALESCE(MAX(id),0) FROM clientes;
   CREATE TRIGGER id_pedido AFTER INSERT ON pedidos BEGIN
     UPDATE secuencias SET ultimo=MAX(ultimo,NEW.id) WHERE entidad='pedidos';
   END;
   CREATE TRIGGER id_cliente AFTER INSERT ON clientes BEGIN
     UPDATE secuencias SET ultimo=MAX(ultimo,NEW.id) WHERE entidad='clientes';
   END;
   CREATE TABLE operaciones (
     integrante INTEGER NOT NULL REFERENCES integrantes(id),
     ruta TEXT NOT NULL, clave TEXT NOT NULL, huella TEXT NOT NULL, resultado INTEGER NOT NULL,
     PRIMARY KEY (integrante,ruta,clave)
   );`,
  `ALTER TABLE pedidos ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
   CREATE TRIGGER nueva_revision AFTER UPDATE ON pedidos WHEN NEW.revision=OLD.revision BEGIN
     UPDATE pedidos SET revision=revision+1 WHERE id=NEW.id;
   END;
   CREATE TRIGGER revision_cobro AFTER INSERT ON pagos BEGIN
     UPDATE pedidos SET revision=revision+1 WHERE id=NEW.pedido_id;
   END;
   CREATE TRIGGER revision_anulacion AFTER UPDATE ON pagos BEGIN
     UPDATE pedidos SET revision=revision+1 WHERE id=NEW.pedido_id;
   END;`,
  'CREATE TABLE archivos_pendientes (nombre TEXT PRIMARY KEY);',
];

export function openDatabase(filename) {
  if (filename !== ':memory:') mkdirSync(path.dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
  `);
  migrar(db);
  return db;
}

function migrar(db) {
  const aplicadas = db.prepare('PRAGMA user_version').get().user_version;
  for (let version = aplicadas; version < MIGRACIONES.length; version++) {
    transaccion(db, () => {
      db.exec(MIGRACIONES[version]);
      db.exec(`PRAGMA user_version = ${version + 1}`);
    });
  }
}

/**
 * Ejecuta varias escrituras como una unidad: si algo falla, no queda nada a medias.
 * BEGIN IMMEDIATE toma el bloqueo de escritura al inicio, así dos procesos no leen
 * el mismo saldo y lo sobrepasan.
 * @template T
 * @param {DatabaseSync} db
 * @param {() => T} operacion
 * @returns {T}
 */
export function transaccion(db, operacion) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const resultado = operacion();
    db.exec('COMMIT');
    return resultado;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

// Solo inicializa una base vacía. El perfil puede haber cambiado desde la instalación.
export async function seedMember(db, { correo, nombre, password }) {
  if (db.prepare('SELECT 1 FROM integrantes LIMIT 1').get()) return false;
  if (typeof correo !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim()) ||
      correo.length > 254 || typeof nombre !== 'string' || !nombre.trim() ||
      typeof password !== 'string' || password.length < 12 || password.length > 256) {
    throw new Error('Configura LAB_EMAIL, LAB_NAME y LAB_PASSWORD (12 a 256 caracteres) en backend/.env.');
  }
  const hash = await hashPassword(password);
  const alta = db.prepare(`INSERT INTO integrantes (nombre, correo, password_hash, rol, activo)
    SELECT ?, ?, ?, 'admin', 1 WHERE NOT EXISTS (SELECT 1 FROM integrantes)`)
    .run(nombre.trim(), correo.trim().toLowerCase(), hash);
  return alta.changes === 1;
}
