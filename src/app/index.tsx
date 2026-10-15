import { Redirect } from 'expo-router';

import { RUTAS } from '@nucleo/navegacion/rutas';

// TODO (Unidad 2): redirigir según la sesión del usuario.
export default function Inicio() {
  return <Redirect href={RUTAS.iniciarSesion} />;
}
