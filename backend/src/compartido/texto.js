/** Minúsculas, sin tildes ni espacios repetidos: base para búsquedas en español. */
export function normalizarBusqueda(texto) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}

/** Patrón LIKE "contiene" que trata % y _ del usuario como texto literal (usar con ESCAPE '\'). */
export function patronContiene(texto) {
  return `%${texto.replace(/[\\%_]/g, (caracter) => `\\${caracter}`)}%`;
}
