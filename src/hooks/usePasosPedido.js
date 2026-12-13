import { useState } from 'react';
import { indiceDePaso, PASOS, PRIMER_OPCIONAL } from '../utils/pasosPedido';

/** @typedef {import('../utils/pasosPedido').IdPaso} IdPaso */

/**
 * Qué paso del formulario está abierto (uno a la vez) y hasta cuál se ha llegado. Un paso se
 * habilita al completar el anterior y después se puede volver a abrir cuando se quiera.
 */
export function usePasosPedido() {
  const [abierto, setAbierto] = useState(/** @type {IdPaso | null} */ (PASOS[0].id));
  const [alcanzado, setAlcanzado] = useState(0);

  /** Abre el paso siguiente al que está abierto y lo habilita. Devuelve cuál abrió. */
  const avanzar = () => {
    const siguiente = abierto === null ? alcanzado : Math.min(indiceDePaso(abierto) + 1, PASOS.length - 1);
    setAlcanzado(Math.max(alcanzado, siguiente >= PRIMER_OPCIONAL ? PASOS.length - 1 : siguiente));
    setAbierto(PASOS[siguiente].id);
    return PASOS[siguiente].id;
  };

  return {
    abierto,
    alcanzado,
    /** Ya se pasó por todo lo obligatorio: se puede guardar. */
    recorridos: alcanzado >= PRIMER_OPCIONAL,
    avanzar,
    abrir: setAbierto,
    /** @param {IdPaso} id */
    alternar: (id) => setAbierto(abierto === id ? null : id),
  };
}
