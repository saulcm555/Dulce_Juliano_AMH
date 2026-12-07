export function crearRepositorioPagos(db) {
  const sentencias = {
    listar: db.prepare(`SELECT g.*, i.nombre AS recibido_por_nombre FROM pagos g
      JOIN integrantes i ON i.id = g.recibido_por WHERE g.pedido_id = ? ORDER BY g.fecha_pago, g.id`),
    porId: db.prepare('SELECT * FROM pagos WHERE id = ? AND pedido_id = ?'),
    insertar: db.prepare(`INSERT INTO pagos (pedido_id, monto_centavos, metodo, fecha_pago, notas, recibido_por, creado_en)
      VALUES (:pedidoId, :montoCentavos, :metodo, :fechaPago, :notas, :recibidoPor, :ahora)`),
    eliminar: db.prepare('DELETE FROM pagos WHERE id = ?'),
    enRango: db.prepare('SELECT monto_centavos, fecha_pago FROM pagos WHERE fecha_pago >= ? AND fecha_pago < ?'),
  };
  return {
    listarDePedido: (pedidoId) => sentencias.listar.all(pedidoId),
    buscar: (id, pedidoId) => sentencias.porId.get(id, pedidoId),
    insertar: (datos) => Number(sentencias.insertar.run(datos).lastInsertRowid),
    eliminar: (id) => sentencias.eliminar.run(id),
    listarEnRango: (desde, hasta) => sentencias.enRango.all(desde, hasta),
  };
}
