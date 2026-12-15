import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { solicitarConSesion } from '../servicios/sesionApi';
import { AppState } from 'react-native';
import { API_URL, SERVIDOR_CONFIGURABLE } from '../config/api';
import { conectarServidor, restaurarServidor } from '../servicios/servidor';
import { limpiarCache as limpiarConsultas, retirarSesionAntigua } from '../servicios/almacenamientoLocal';
import { limpiarFotosDescargadas } from '../servicios/fotosPedido';
import { autenticar, consultarPerfil } from '../servicios/autenticacion';
import { eliminarToken, guardarToken, obtenerToken } from '../servicios/tokenSesion';
import { configurarPresentacionNotificaciones, cancelarRecordatorios } from '../servicios/notificaciones';

// Un fallo de avisos no debe impedir retirar las credenciales ni borrar los datos privados.
async function limpiarDispositivo(conToken = true) {
  const tareas = [limpiarConsultas, limpiarFotosDescargadas];
  if (conToken) tareas.push(eliminarToken);
  const resultados = await Promise.allSettled(tareas.map(async (limpiar) => limpiar()));
  try {
    await cancelarRecordatorios();
  } catch {
    // El siguiente arranque sin sesión o la sincronización de entregas volverá a intentarlo.
    console.warn('Quedaron recordatorios pendientes de cancelar.');
  }
  if (resultados.some((r) => r.status === 'rejected')) throw new Error('Limpieza incompleta.');
}

export const CierreSesionContext = createContext(/** @type {(() => Promise<void>) | undefined} */ (undefined));
const SesionContext = createContext(null);

export function useSesion() {
  return useContext(SesionContext);
}

/** @param {{ children: import('react').ReactNode }} props */
export function AccesoLocal({ children }) {
  const [servidor, setServidor] = useState(API_URL);
  const [usuario, setUsuario] = useState(null);
  const [estado, setEstado] = useState('cargando');
  const [mensaje, setMensaje] = useState('');
  const generacion = useRef(0);
  const ocupado = useRef(false);

  const validarSesion = useCallback(async (silencioso = false) => {
    if (ocupado.current) return;
    ocupado.current = true;
    const actual = generacion.current;
    try {
      if (SERVIDOR_CONFIGURABLE && !API_URL) setServidor(await restaurarServidor());
      const antigua = await retirarSesionAntigua();
      const token = await obtenerToken();
      if (actual !== generacion.current) return;
      if (!silencioso) setEstado('cargando');
      if (!token) {
        // Sin sesión no debe quedar información del negocio guardada en el teléfono.
        try { await limpiarDispositivo(SERVIDOR_CONFIGURABLE); }
        catch {
          if (actual === generacion.current) {
            setEstado('error-cierre');
            setMensaje('Reintenta para limpiar los datos de la última sesión.');
          }
          return;
        }
        if (actual !== generacion.current) return;
        setUsuario(null);
        setMensaje(antigua ? 'Por seguridad, vuelve a ingresar.' : '');
        setEstado('sin-sesion');
        return;
      }
      const perfil = await consultarPerfil(token);
      if (actual !== generacion.current) return;
      setUsuario(perfil);
      setMensaje('');
      setEstado('autenticado');
    } catch (error) {
      if (actual !== generacion.current) return;
      // Una revalidación en segundo plano (cada 60 s, al volver al primer plano o tras un 401 de la
      // API de negocio) que falla por red o por un 5xx no prueba que el token sea inválido: se
      // conserva la sesión para que las pantallas sigan mostrando lo guardado sin conexión. Solo un
      // 401 de /auth/me la termina. Al abrir la app o al iniciar sesión sí se exige la validación.
      if (silencioso && error.status !== 401) return;
      setEstado('cargando');
      setUsuario(null);
      if (error.status === 401) {
        try {
          await limpiarDispositivo();
          if (actual !== generacion.current) return;
          setMensaje('Tu sesión terminó. Inicia sesión nuevamente.');
          setEstado('sin-sesion');
        } catch {
          setMensaje('No pudimos eliminar la sesión del dispositivo. Reintenta para terminar el cierre.');
          setEstado('error-cierre');
        }
      } else {
        setMensaje('No pudimos validar tu sesión. Revisa la conexión y reintenta.');
        setEstado('error');
      }
    } finally {
      ocupado.current = false;
    }
  }, []);

  const cerrarSesion = useCallback(async () => {
    generacion.current += 1;
    setEstado('cargando');
    setUsuario(null);
    try {
      await limpiarDispositivo();
      setMensaje('Sesión cerrada.');
      setEstado('sin-sesion');
    } catch {
      setMensaje('No pudimos eliminar la sesión del dispositivo. Reintenta para terminar el cierre.');
      setEstado('error-cierre');
    }
  }, []);

  const configurarServidor = async (entrada) => {
    if (!SERVIDOR_CONFIGURABLE || estado !== 'sin-sesion' || ocupado.current) {
      throw new Error('Cierra la sesión antes de cambiar de servidor.');
    }
    ocupado.current = true;
    try {
      setServidor(await conectarServidor(entrada));
      setMensaje('');
    } finally {
      ocupado.current = false;
    }
  };

  const iniciarSesion = async (correo, password) => {
    if (ocupado.current) return;
    ocupado.current = true;
    const actual = ++generacion.current;
    try {
      const token = await autenticar(correo, password);
      if (actual !== generacion.current) return;
      try {
        await guardarToken(token);
      } catch {
        throw new Error('No pudimos guardar la sesión de forma segura. Intenta de nuevo.');
      }
    } finally {
      ocupado.current = false;
    }
    if (actual === generacion.current) await validarSesion();
  };

  const actualizarCuenta = async (datos) => {
    if (ocupado.current) throw new Error('Espera un momento y vuelve a guardar.');
    ocupado.current = true;
    const actual = generacion.current;
    try {
      const resultado = await solicitarConSesion('/auth/me', { metodo: 'PATCH', cuerpo: datos });
      if (actual !== generacion.current) return;
      try { await guardarToken(resultado.accessToken); }
      catch {
        await cerrarSesion();
        throw new Error('Tu cuenta se actualizó. Inicia sesión con tus nuevos datos.');
      }
      if (actual !== generacion.current) { await eliminarToken(); return; }
      setUsuario(resultado.usuario);
      return resultado.usuario;
    } finally { ocupado.current = false; }
  };

  useEffect(() => {
    configurarPresentacionNotificaciones();
    void Promise.resolve().then(() => validarSesion());
  }, [validarSesion]);

  useEffect(() => {
    if (estado !== 'autenticado') return;
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void validarSesion(true);
    });
    return () => subscription.remove();
  }, [estado, validarSesion]);

  useEffect(() => {
    if (estado !== 'autenticado') return;
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void validarSesion(true);
    }, 60000);
    return () => clearInterval(timer);
  }, [estado, validarSesion]);

  return (
    <SesionContext.Provider value={{ usuario, estado, mensaje, iniciarSesion, cerrarSesion, validarSesion, actualizarCuenta,
      servidor, configurarServidor: SERVIDOR_CONFIGURABLE ? configurarServidor : undefined }}>
      <CierreSesionContext.Provider value={cerrarSesion}>{children}</CierreSesionContext.Provider>
    </SesionContext.Provider>
  );
}
