import { router } from 'expo-router';
import { useState } from 'react';
import { useSesion } from '../contexto/AccesoLocal';
import LoginScreens from '../screens/LoginScreens';
import ConfigurarServidor from '../screens/ConfigurarServidor';

export default function Login() {
  const { iniciarSesion, mensaje, servidor, configurarServidor } = useSesion();
  const [editando, setEditando] = useState(false);
  if (configurarServidor && (!servidor || editando)) {
    return <ConfigurarServidor servidor={servidor} conectar={configurarServidor} volver={() => setEditando(false)} />;
  }
  return <LoginScreens onLogin={iniciarSesion} alRegistrarse={() => router.push('/registro')} mensajeSesion={mensaje}
    servidor={configurarServidor ? servidor : ''} cambiarServidor={() => setEditando(true)} />;
}
