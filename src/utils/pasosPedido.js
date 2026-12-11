import { conMayuscula, formatoDia, formatoDinero, formatoHora } from './formato';
import { parsearMonto, saldoDelFormulario } from './formularioPedido';

/**
 * Pasos del formulario "Nuevo pedido", en orden. `campos` son los errores (de `validarPedido` o de
 * la API) que se muestran en ese paso; "cliente" incluye "cliente.telefono", "cliente.notas", etc.
 */

/** @typedef {import('./formularioPedido').ValoresPedido} ValoresPedido */
/** @typedef {'cliente' | 'producto' | 'entrega' | 'pago' | 'notas' | 'comprobante'} IdPaso */

/** @type {{ id: IdPaso, titulo: string, campos: string[], opcional?: boolean }[]} */
export const PASOS = [
  { id: 'cliente', titulo: 'Cliente', campos: ['clienteId', 'cliente'] },
  { id: 'producto', titulo: 'Producto', campos: ['tipoProducto', 'sabor', 'relleno', 'porciones', 'diseno'] },
  { id: 'entrega', titulo: 'Entrega', campos: ['fechaEntrega'] },
  { id: 'pago', titulo: 'Pago', campos: ['costoTotal', 'anticipo'] },
  { id: 'notas', titulo: 'Notas (opcional)', campos: ['notas'], opcional: true },
  { id: 'comprobante', titulo: 'Comprobante de pago (opcional)', campos: [], opcional: true },
];

/** @param {IdPaso} id */
export const indiceDePaso = (id) => PASOS.findIndex((paso) => paso.id === id);

/** Los pasos opcionales se habilitan juntos: ninguno impide guardar. */
export const PRIMER_OPCIONAL = PASOS.findIndex((paso) => paso.opcional);

/**
 * Los errores que pertenecen a un paso.
 * @param {Record<string, string>} errores
 * @param {IdPaso} id
 * @returns {Record<string, string>}
 */
export function erroresDePaso(errores, id) {
  const { campos } = PASOS[indiceDePaso(id)];
  return Object.fromEntries(Object.entries(errores).filter(([clave]) => campos.includes(clave.split('.')[0])));
}

/**
 * El primer paso que hay que corregir, o null si ningún error corresponde a un paso.
 * @param {Record<string, string>} errores
 * @returns {IdPaso | null}
 */
export function primerPasoConErrores(errores) {
  return PASOS.find(({ id }) => Object.keys(erroresDePaso(errores, id)).length)?.id ?? null;
}

/**
 * Lo que se lee en el encabezado de cada paso cuando está cerrado; vacío si aún no hay datos.
 * @param {ValoresPedido} valores
 * @param {{ referencia?: unknown, comprobante?: unknown }} imagenes
 * @returns {Record<IdPaso, string>}
 */
export function resumenPasos(valores, imagenes) {
  const { fechaEntrega } = valores;
  const sabor = valores.sabor.trim();
  const porciones = Number(valores.porciones);
  const nombreNuevo = valores.nombreClienteNuevo.trim();
  const costo = parsearMonto(valores.costoTotal);
  const saldo = saldoDelFormulario(valores);
  const tipo = valores.tipoProducto;
  const producto = sabor && porciones > 0
    ? `${tipo} · ${sabor} · ${porciones} ${porciones === 1 ? 'porción' : 'porciones'}`
    : '';

  return {
    cliente: valores.clienteEsNuevo
      ? nombreNuevo && `${nombreNuevo} · cliente nuevo`
      : valores.cliente?.nombreCompleto ?? '',
    producto: producto && imagenes.referencia ? `${producto} · con foto` : producto,
    entrega: fechaEntrega ? `${conMayuscula(formatoDia(fechaEntrega))}, ${formatoHora(fechaEntrega)}` : '',
    pago: costo > 0 && saldo !== null ? `${formatoDinero(costo)} · saldo ${formatoDinero(saldo)}` : '',
    notas: valores.notas.trim(),
    comprobante: imagenes.comprobante ? 'Foto adjunta' : '',
  };
}
