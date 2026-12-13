import { Ionicons } from '@react-native-vector-icons/ionicons';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { ALTO_TACTIL, AMPLIACION_MAXIMA, colores, espacio, inactivo, presionado, radio, tipografia } from '../tema';

const COLOR_TEXTO = {
  primario: colores.sobreAcento,
  secundario: colores.acento,
  peligro: colores.peligro,
  texto: colores.acento,
};

/**
 * El botón de toda la app. `primario` es la acción principal de la pantalla; `secundario`, una
 * alternativa; `peligro`, algo que no se deshace; `texto`, una acción menor dentro del contenido.
 * @param {{
 *   texto: string,
 *   alPresionar?: () => void,
 *   variante?: keyof typeof COLOR_TEXTO,
 *   icono?: import('react').ComponentProps<typeof Ionicons>['name'],
 *   etiqueta?: string,
 *   deshabilitado?: boolean,
 *   cargando?: boolean,
 *   estilo?: import('react-native').StyleProp<import('react-native').ViewStyle>,
 * }} props `etiqueta` es lo que lee el lector de pantalla, si el texto visible no basta.
 */
export default function Boton({
  texto, alPresionar, variante = 'primario', icono, etiqueta = texto, deshabilitado = false, cargando = false, estilo,
}) {
  const bloqueado = deshabilitado || cargando || !alPresionar;
  const color = COLOR_TEXTO[variante];

  return (
    <Pressable
      onPress={alPresionar}
      disabled={bloqueado}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: bloqueado, busy: cargando }}
      style={({ pressed }) => [
        styles.boton, styles[variante], pressed && presionado, bloqueado && inactivo, estilo,
      ]}
    >
      {cargando ? <ActivityIndicator color={color} /> : null}
      {icono && !cargando ? <Ionicons name={icono} size={20} color={color} accessible={false} aria-hidden /> : null}
      <Text style={[styles.etiqueta, { color }]} maxFontSizeMultiplier={AMPLIACION_MAXIMA}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    minHeight: ALTO_TACTIL,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.s,
    paddingVertical: espacio.m,
    paddingHorizontal: espacio.l,
    borderRadius: radio.m,
  },
  primario: {
    backgroundColor: colores.acento,
  },
  secundario: {
    borderWidth: 1,
    borderColor: colores.acento,
  },
  peligro: {
    borderWidth: 1,
    borderColor: colores.peligro,
  },
  texto: {
    alignSelf: 'flex-start',
    paddingHorizontal: 0,
  },
  etiqueta: {
    ...tipografia.cuerpoFuerte,
    flexShrink: 1,
    textAlign: 'center',
  },
});
