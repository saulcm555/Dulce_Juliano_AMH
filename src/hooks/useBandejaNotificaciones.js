import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { API_URL, SERVIDOR_CONFIGURABLE } from '../config/api';
import { BANDEJA_VACIA, generarAvisos, fusionarAvisos, borrarAvisos, restaurarAvisos } from '../utils/bandejaNotificaciones';

/** Historial privado por cuenta; los borrados sobreviven a recargas y reinicios. */
export function useBandejaNotificaciones(usuarioId, pedidos, ahora, revision) {
  const clave = SERVIDOR_CONFIGURABLE
    ? `@dulce_juliano/bandeja/${API_URL}/${usuarioId}`
    : `@dulce_juliano/bandeja/${usuarioId}`;
  const [estado, setEstado] = useState(null);
  const [error, setError] = useState('');
  const [origen, setOrigen] = useState({ pedidos: null, ahora: 0, cargando: true });
  const escrituras = useRef(Promise.resolve());
  const cargando = estado === null;
  // Ajusta el historial cuando llegan nuevos pedidos o avanza el reloj; no en un efecto de render.
  if (!cargando && (origen.pedidos !== pedidos || origen.ahora !== ahora || origen.cargando)) {
    setOrigen({ pedidos, ahora, cargando: false });
    if (pedidos) setEstado(fusionarAvisos(estado, generarAvisos(pedidos, ahora)));
  }
  useEffect(() => {
    if (!cargando) return;
    let vigente = true;
    AsyncStorage.getItem(clave).then((valor) => {
      const datos = valor ? JSON.parse(valor) : BANDEJA_VACIA;
      if (!Array.isArray(datos.avisos) || !datos.borradas || typeof datos.borradas !== 'object') throw new Error('Formato inválido');
      if (vigente) setEstado(datos);
    }).catch(() => { if (vigente) setError('No se pudo abrir tu bandeja. Reintenta.'); });
    return () => { vigente = false; };
  }, [clave, revision, cargando]);
  useEffect(() => {
    if (!estado) return;
    let vigente = true;
    const guardado = escrituras.current.catch(() => {}).then(() => AsyncStorage.setItem(clave, JSON.stringify(estado)));
    escrituras.current = guardado;
    guardado.then(() => {
      if (vigente) setError('');
    }).catch(() => { if (vigente) setError('No se guardaron los cambios de la bandeja. Reintenta.'); });
    return () => { vigente = false; };
  }, [estado, clave, revision]);
  const marcarLeidas = useCallback((ids) => {
    const seleccion = new Set(ids);
    setEstado((actual) => actual && ({ ...actual, avisos: actual.avisos.map((aviso) => seleccion.has(aviso.id) ? { ...aviso, leida: true } : aviso) }));
  }, []);
  const borrar = useCallback((ids) => setEstado((actual) => actual && borrarAvisos(actual, ids)), []);
  const restaurar = useCallback((avisos) => setEstado((actual) => actual && restaurarAvisos(actual, avisos)), []);
  return { avisos: estado?.avisos ?? [], cargando, error, marcarLeidas, borrar, restaurar, borradas: estado?.borradas ?? BANDEJA_VACIA.borradas };
}
