export function crearRepositorioPagos(db) {
  const sentencias = {
    listar: db.prepare(`SELECT g.*, i.nombre AS recibido_por_nombre, a.nombre AS anulado_por_nombre FROM pagos g
      JOIN integrantes i ON i.id = g.recibido_por LEFT JOIN integrantes a ON a.id = g.anulado_por
      WHERE g.pedido_id = ? ORDER BY g.fecha_pago, g.id`),
    porId: db.prepare('SELECT * FROM pagos WHERE id = ? AND pedido_id = ?'),
    insertar: db.prepare(`INSERT INTO pagos (pedido_id, monto_centavos, metodo, fecha_pago, notas, recibido_por, creado_en)
      VALUES (:pedidoId, :montoCentavos, :metodo, :fechaPago, :notas, :recibidoPor, :ahora)`),
    anular: db.prepare(`UPDATE pagos SET anulado_en = :ahora, anulado_por = :anuladoPor, motivo_anulacion = :motivo
      WHERE id = :id AND anulado_en IS NULL`),
    enRango: db.prepare(`SELECT monto_centavos, fecha_pago FROM pagos
      WHERE anulado_en IS NULL AND fecha_pago >= ? AND fecha_pago < ?`),
  };
  return {
    listarDePedido: (pedidoId) => sentencias.listar.all(pedidoId),
    buscar: (id, pedidoId) => sentencias.porId.get(id, pedidoId),
    insertar: (datos) => Number(sentencias.insertar.run(datos).lastInsertRowid),
    anular: (datos) => sentencias.anular.run(datos),
    listarEnRango: (desde, hasta) => sentencias.enRango.all(desde, hasta),
  };
}
