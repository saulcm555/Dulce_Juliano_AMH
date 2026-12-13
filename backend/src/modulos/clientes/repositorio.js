import { ESTADOS_ACTIVOS } from '../../compartido/estados.js';
import { patronContiene } from '../../compartido/texto.js';

const ACTIVOS_SQL = ESTADOS_ACTIVOS.map((estado) => `'${estado}'`).join(', ');

// El resumen evita que la app pida todos los pedidos solo para mostrar "1 pedido activo".
const COLUMNAS = `
  c.id, c.nombre_completo, c.telefono, c.ubicacion, c.notas, c.creado_en, c.actualizado_en,
  (SELECT count(*) FROM pedidos p WHERE p.cliente_id = c.id AND p.estado IN (${ACTIVOS_SQL})) AS pedidos_activos,
  (SELECT max(p.fecha_entrega) FROM pedidos p WHERE p.cliente_id = c.id) AS ultima_entrega`;

const FILTRO_BUSQUEDA = `(? IS NULL OR c.nombre_busqueda LIKE ? ESCAPE '\\' OR c.telefono LIKE ? ESCAPE '\\')`;

/** Acceso a datos de clientes. Solo SQL parametrizado; sin reglas de negocio. */
export function crearRepositorioClientes(db) {
  const sentencias = {
    listar: db.prepare(`SELECT ${COLUMNAS} FROM clientes c WHERE ${FILTRO_BUSQUEDA}
      ORDER BY c.nombre_busqueda, c.id LIMIT ? OFFSET ?`),
    contar: db.prepare(`SELECT count(*) AS total FROM clientes c WHERE ${FILTRO_BUSQUEDA}`),
    porId: db.prepare(`SELECT ${COLUMNAS} FROM clientes c WHERE c.id = ?`),
    idPorTelefono: db.prepare('SELECT id FROM clientes WHERE telefono = ?'),
    insertar: db.prepare(`INSERT INTO clientes
      (id, nombre_completo, nombre_busqueda, telefono, ubicacion, notas, creado_por, creado_en, actualizado_en)
      VALUES ((SELECT ultimo+1 FROM secuencias WHERE entidad='clientes'), :nombreCompleto, :nombreBusqueda, :telefono, :ubicacion, :notas, :creadoPor, :ahora, :ahora)`),
    actualizar: db.prepare(`UPDATE clientes SET nombre_completo = :nombreCompleto,
      nombre_busqueda = :nombreBusqueda, telefono = :telefono, ubicacion = :ubicacion, notas = :notas,
      actualizado_en = :ahora
      WHERE id = :id`),
    eliminar: db.prepare('DELETE FROM clientes WHERE id = ?'),
    contarPedidos: db.prepare('SELECT count(*) AS total FROM pedidos WHERE cliente_id = ?'),
  };

  const parametrosBusqueda = (busqueda) => {
    if (!busqueda) return [null, null, null];
    const patron = patronContiene(busqueda);
    return [busqueda, patron, patron];
  };

  return {
    listar: ({ busqueda, limite, desplazamiento }) =>
      sentencias.listar.all(...parametrosBusqueda(busqueda), limite, desplazamiento),
    contar: ({ busqueda }) => sentencias.contar.get(...parametrosBusqueda(busqueda)).total,
    buscarPorId: (id) => sentencias.porId.get(id),
    idPorTelefono: (telefono) => sentencias.idPorTelefono.get(telefono)?.id,
    insertar: (datos) => Number(sentencias.insertar.run(datos).lastInsertRowid),
    actualizar: (datos) => sentencias.actualizar.run(datos),
    eliminar: (id) => sentencias.eliminar.run(id),
    tienePedidos: (id) => sentencias.contarPedidos.get(id).total > 0,
  };
}
