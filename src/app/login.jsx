import { router } from 'expo-router';
import { useSesion } from '../contexto/AccesoLocal';
import LoginScreens from '../screens/LoginScreens';

export default function Login() {
  const { iniciarSesion, mensaje } = useSesion();
  return <LoginScreens onLogin={iniciarSesion} alRegistrarse={() => router.push('/registro')} mensajeSesion={mensaje} />;
}
