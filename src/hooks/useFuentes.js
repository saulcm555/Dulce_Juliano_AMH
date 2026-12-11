import { AbrilFatface_400Regular } from '@expo-google-fonts/abril-fatface/400Regular';
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { useFonts } from 'expo-font';

const FUENTES = {
  AbrilFatface_400Regular,
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
};

/** true cuando ya se puede dibujar la app: con sus fuentes o, si fallaron, con la del sistema. */
export function useFuentes() {
  const [cargadas, error] = useFonts(FUENTES);
  return cargadas || Boolean(error);
}
