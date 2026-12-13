import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AMPLIACION_MAXIMA, colores, espacio, presionado, radio, tipografia } from '../tema';

/**
 * Cambia entre vistas de la misma lista (Activos / Hoy / Historial, o un año y otro).
 * @template {string | number} T
 * @param {{
 *   opciones: { valor: T, etiqueta?: string }[],
 *   elegida: T,
 *   alElegir: (valor: T) => void,
 *   etiqueta: string,
 *   estilo?: import('react-native').StyleProp<import('react-native').ViewStyle>,
 * }} props `etiqueta` de cada opción es lo que lee el lector de pantalla, si el valor no basta.
 */
export default function Pestanas({ opciones, elegida, alElegir, etiqueta, estilo }) {
  return (
    <View style={[styles.pista, estilo]} accessibilityRole="tablist" accessibilityLabel={etiqueta}>
      {opciones.map((opcion) => {
        const activa = opcion.valor === elegida;
        return (
          <Pressable
            key={opcion.valor}
            onPress={() => alElegir(opcion.valor)}
            accessibilityRole="tab"
            accessibilityLabel={opcion.etiqueta ?? String(opcion.valor)}
            accessibilityState={{ selected: activa }}
            style={({ pressed }) => [styles.pestana, activa && styles.activa, pressed && presionado]}
          >
            <Text
              style={[styles.texto, activa && styles.textoActivo]}
              numberOfLines={1}
              maxFontSizeMultiplier={AMPLIACION_MAXIMA}
            >
              {opcion.valor}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pista: {
    flexDirection: 'row',
    padding: espacio.xs,
    borderRadius: radio.m,
    backgroundColor: colores.hundido,
  },
  pestana: {
    flexGrow: 1,
    minHeight: 44,
    paddingHorizontal: espacio.l,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radio.s,
  },
  activa: {
    backgroundColor: colores.superficie,
  },
  texto: {
    ...tipografia.apoyoFuerte,
    color: colores.textoSuave,
  },
  textoActivo: {
    color: colores.acento,
  },
});
