import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useConsulta } from '../hooks/useConsulta';
import { listarPedidos, ESTADOS_ACTIVOS } from '../servicios/pedidos';
import { sincronizarRecordatorios } from '../servicios/notificaciones';
import { useSesion } from './AccesoLocal';
import { useBandejaNotificaciones } from '../hooks/useBandejaNotificaciones';

const Contexto = createContext(null);
const CLAVE = '@dulce_juliano/avisos-entregas';

export async function cargarEntregas() {
  const pedidos = [];
  let pagina = 1;
  let respuesta;
  do {
    respuesta = await listarPedidos({ estado: ESTADOS_ACTIVOS, orden: 'asc', limite: 100, pagina });
    pedidos.push(...respuesta.datos);
    pagina += 1;
  } while (respuesta.datos.length && pedidos.length < respuesta.paginacion.total);
  return pedidos;
}

export function RecordatoriosProvider({ children }) {
  const { estado, usuario } = useSesion();
  // Se desmonta al terminar la sesión: no conserva datos ni listeners de otra cuenta.
  if (estado !== 'autenticado') return children;
  if (!Number.isSafeInteger(usuario?.id) || usuario.id < 1) return null;
  return <RecordatoriosActivos key={usuario.id} usuarioId={usuario.id}>{children}</RecordatoriosActivos>;
}

function RecordatoriosActivos({ children, usuarioId }) {
  const consulta = useConsulta('recordatorios-entregas', cargarEntregas, { guardarSinConexion: true });
  const [habilitados, setHabilitados] = useState(null);
  const [revision, setRevision] = useState(0);
  const [ahora, setAhora] = useState(() => Date.now());
  const [dispositivo, setDispositivo] = useState({ cantidad: 0, permiso: null });
  const [error, setError] = useState('');
  const bandeja = useBandejaNotificaciones(usuarioId, consulta.datos, ahora, revision);
  const { borradas, marcarLeidas } = bandeja;
  useEffect(() => {
    let vigente = true;
    AsyncStorage.getItem(CLAVE).then((valor) => {
      if (vigente) setHabilitados(valor !== 'false');
    }).catch(() => { if (vigente) setError('No se pudo leer la preferencia de avisos. Reintenta.'); });
    return () => { vigente = false; };
  }, [revision]);
  const reintentar = consulta.reintentar;
  const refrescar = useCallback(() => {
    reintentar();
    setRevision((n) => n + 1);
    setAhora(Date.now());
  }, [reintentar]);
  useEffect(() => {
    const suscripcion = AppState.addEventListener('change', (estado) => { if (estado === 'active') refrescar(); });
    const reloj = setInterval(() => { setAhora(Date.now()); }, 30000);
    return () => { suscripcion.remove(); clearInterval(reloj); };
  }, [refrescar]);
  useEffect(() => {
    if (habilitados === null || consulta.datos === null) return;
    let vigente = true;
    sincronizarRecordatorios(consulta.datos, habilitados, borradas).then((resultado) => {
      if (vigente) { setDispositivo(resultado); setError(''); }
    }).catch((error) => {
      if (vigente) setError(error instanceof Error ? error.message : 'No se pudieron actualizar los avisos. Reintenta desde Ajustes.');
    });
    return () => { vigente = false; };
  }, [consulta.datos, habilitados, revision, borradas]);
  useEffect(() => {
    if (Platform.OS === 'web' || bandeja.cargando) return;
    const abrir = (respuesta) => {
      const datos = respuesta?.notification.request.content.data;
      if (datos?.tipo !== 'entrega' || !Number.isSafeInteger(datos.pedidoId) || datos.pedidoId < 1) return;
      marcarLeidas([respuesta.notification.request.identifier]);
      router.push(`/pedido/${datos.pedidoId}`);
      Notifications.clearLastNotificationResponse();
    };
    abrir(Notifications.getLastNotificationResponse());
    const suscripcion = Notifications.addNotificationResponseReceivedListener(abrir);
    return () => suscripcion.remove();
  }, [marcarLeidas, bandeja.cargando]);
  const cambiarHabilitados = async (valor) => {
    try {
      await AsyncStorage.setItem(CLAVE, String(valor));
      setHabilitados(valor);
    } catch { setError('No se pudo guardar la preferencia. Inténtalo de nuevo.'); }
  };
  return <Contexto.Provider value={{ consulta, bandeja, ahora, habilitados, cambiarHabilitados, dispositivo, error, refrescar }}>{children}</Contexto.Provider>;
}

export function useRecordatorios() { return useContext(Contexto); }
