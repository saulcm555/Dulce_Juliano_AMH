import { useEffect, useState } from 'react';

/**
 * Devuelve `valor` solo cuando deja de cambiar durante `esperaMs`. Evita consultar la API
 * con cada letra que se escribe en un buscador.
 * @template T
 * @param {T} valor
 * @param {number} [esperaMs]
 * @returns {T}
 */
export function useValorDiferido(valor, esperaMs = 350) {
  const [diferido, setDiferido] = useState(valor);
  useEffect(() => {
    const temporizador = setTimeout(() => setDiferido(valor), esperaMs);
    return () => clearTimeout(temporizador);
  }, [valor, esperaMs]);
  return diferido;
}
