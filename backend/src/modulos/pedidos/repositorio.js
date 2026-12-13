import { patronContiene } from '../../compartido/texto.js';

// El monto pagado sale siempre de la suma de pagos vigentes (no anulados): no hay una columna que pueda desincronizarse.
const BASE = `
  WITH base AS (
    SELECT p.*, c.nombre_completo AS cliente_nombre, c.telefono AS cliente_telefono,
      c.nombre_busqueda AS cliente_busqueda, i.nombre AS creado_por_nombre,
      COALESCE((SELECT sum(g.monto_centavos) FROM pagos g WHERE g.pedido_id = p.id AND g.anulado_en IS NULL), 0) AS pagado_centavos
    FROM pedidos p
    JOIN clientes c ON c.id = p.cliente_id
    JOIN integrantes i ON i.id = p.creado_por
  ), calculado AS (
    SELECT *, CASE
      WHEN estado = 'cancelado' THEN 0
      ELSE max(costo_total_centavos - pagado_centavos, 0) END AS saldo_centavos,
    CASE
      WHEN pagado_centavos >= costo_total_centavos THEN 'pagado'
      WHEN pagado_centavos > 0 THEN 'parcial'
      ELSE 'pendiente' END AS estado_pago
    FROM base
  )`;

const COLUMNAS_ACTUALIZABLES = {
  clienteId: 'cliente_id',
  tipoProducto: 'tipo_producto',
  sabor: 'sabor',
  relleno: 'relleno',
  porciones: 'porciones',
  diseno: 'diseno',
  fechaEntrega: 'fecha_entrega',
  costoTotalCentavos: 'costo_total_centavos',
  notas: 'notas',
};

/** Arma el WHERE de los listados con parámetros; nunca concatena valores del usuario. */
function construirFiltro({ estados, estadoPago, clienteId, desde, hasta, busqueda, idPorCodigo }) {
  const condiciones = [];
  const parametros = [];
  if (estados?.length) {
    condiciones.push(`estado IN (${estados.map(() => '?').join(', ')})`);
    parametros.push(...estados);
  }
  if (estadoPago) { condiciones.push('estado_pago = ?'); parametros.push(estadoPago); }
  if (clienteId) { condiciones.push('cliente_id = ?'); parametros.push(clienteId); }
  if (desde) { condiciones.push('fecha_entrega >= ?'); parametros.push(desde); }
  if (hasta) { condiciones.push('fecha_entrega < ?'); parametros.push(hasta); }
  if (busqueda) {
    const patron = patronContiene(busqueda);
    condiciones.push(`(cliente_busqueda LIKE ? ESCAPE '\\' OR lower(tipo_producto) LIKE ? ESCAPE '\\'
      OR lower(sabor) LIKE ? ESCAPE '\\' OR id = ?)`);
    parametros.push(patron, patron, patron, idPorCodigo ?? -1);
  }
  return { where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '', parametros };
}

export function crearRepositorioPedidos(db) {
  const sentencias = {
    porId: db.prepare(`${BASE} SELECT * FROM calculado WHERE id = ?`),
    insertar: db.prepare(`INSERT INTO pedidos (id, cliente_id, tipo_producto, sabor, relleno, porciones, diseno,
      fecha_entrega, costo_total_centavos, notas, creado_por, creado_en, actualizado_en)
      VALUES ((SELECT ultimo+1 FROM secuencias WHERE entidad='pedidos'), :clienteId, :tipoProducto, :sabor, :relleno, :porciones, :diseno, :fechaEntrega,
      :costoTotalCentavos, :notas, :creadoPor, :ahora, :ahora)`),
    cambiarEstado: db.prepare('UPDATE pedidos SET estado = ?, actualizado_en = ? WHERE id = ?'),
    existeCliente: db.prepare('SELECT 1 AS existe FROM clientes WHERE id = ?'),
  };

  return {
    listar(filtros, { limite, desplazamiento, orden }) {
      const { where, parametros } = construirFiltro(filtros);
      const direccion = orden === 'desc' ? 'DESC' : 'ASC';
      return db.prepare(`${BASE} SELECT * FROM calculado ${where}
        ORDER BY fecha_entrega ${direccion}, id ${direccion} LIMIT ? OFFSET ?`)
        .all(...parametros, limite, desplazamiento);
    },
    contar(filtros) {
      const { where, parametros } = construirFiltro(filtros);
      return db.prepare(`${BASE} SELECT count(*) AS total FROM calculado ${where}`).get(...parametros).total;
    },
    buscarPorId: (id) => sentencias.porId.get(id),
    tieneHistorial: (id) => Boolean(db.prepare('SELECT 1 FROM pagos WHERE pedido_id=? LIMIT 1').get(id)),
    eliminar(pedido) {
      for (const nombre of [pedido.imagen_referencia, pedido.imagen_comprobante]) {
        if (nombre) db.prepare('INSERT OR IGNORE INTO archivos_pendientes (nombre) VALUES (?)').run(nombre);
      }
      db.prepare('DELETE FROM pedidos WHERE id=?').run(pedido.id);
    },
    existeCliente: (id) => Boolean(sentencias.existeCliente.get(id)),
    insertar: (datos) => Number(sentencias.insertar.run(datos).lastInsertRowid),
    actualizar(id, cambios, ahora) {
      const campos = Object.keys(cambios).filter((campo) => COLUMNAS_ACTUALIZABLES[campo]);
      const asignaciones = campos.map((campo) => `${COLUMNAS_ACTUALIZABLES[campo]} = ?`);
      db.prepare(`UPDATE pedidos SET ${[...asignaciones, 'actualizado_en = ?'].join(', ')} WHERE id = ?`)
        .run(...campos.map((campo) => cambios[campo]), ahora, id);
    },
    cambiarEstado: (id, estado, ahora) => sentencias.cambiarEstado.run(estado, ahora, id),
    asignarImagen(id, tipo, archivo, ahora) {
      const columna = tipo === 'referencia' ? 'imagen_referencia' : 'imagen_comprobante';
      db.prepare(`UPDATE pedidos SET ${columna} = ?, actualizado_en = ? WHERE id = ?`).run(archivo, ahora, id);
    },
  };
}
