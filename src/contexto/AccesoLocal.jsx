import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { limpiarCache, retirarSesionAntigua } from '../servicios/almacenamientoLocal';
import { autenticar, consultarPerfil } from '../servicios/autenticacion';
import { eliminarToken, guardarToken, obtenerToken } from '../servicios/tokenSesion';
import { configurarPresentacionNotificaciones } from '../servicios/notificaciones';

export const CierreSesionContext = createContext(/** @type {(() => Promise<void>) | undefined} */ (undefined));
const SesionContext = createContext(null);

export function useSesion() {
  return useContext(SesionContext);
}

/** @param {{ children: import('react').ReactNode }} props */
export function AccesoLocal({ children }) {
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
      const antigua = await retirarSesionAntigua();
      const token = await obtenerToken();
      if (actual !== generacion.current) return;
      if (!silencioso) setEstado('cargando');
      if (!token) {
        // Sin sesión no debe quedar información del negocio guardada en el teléfono.
        await limpiarCache();
        if (actual !== generacion.current) return;
        setUsuario(null);
        setMensaje(antigua ? 'Por seguridad, vuelve a ingresar. Tus solicitudes siguen guardadas.' : '');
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
      setUsuario(null);
      if (error.status === 401) {
        try {
          await eliminarToken();
          await limpiarCache();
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
    setUsuario(null);
    setEstado('cargando');
    try {
      await eliminarToken();
      await limpiarCache();
      setMensaje('Sesión cerrada.');
      setEstado('sin-sesion');
    } catch {
      setMensaje('No pudimos eliminar la sesión del dispositivo. Reintenta para terminar el cierre.');
      setEstado('error-cierre');
    }
  }, []);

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
    <SesionContext.Provider value={{ usuario, estado, mensaje, iniciarSesion, cerrarSesion, validarSesion }}>
      <CierreSesionContext.Provider value={cerrarSesion}>{children}</CierreSesionContext.Provider>
    </SesionContext.Provider>
  );
}
