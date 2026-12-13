import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ALTO_TACTIL, colores, espacio, inactivo, presionado, radio, tipografia } from '../tema';

/**
 * Elección de una sola opción (tipo de producto, forma de pago).
 * @template {string} T
 * @param {{
 *   opciones: { valor: T, texto: string }[],
 *   elegido: T,
 *   etiqueta: string,
 *   alElegir: (valor: T) => void,
 *   deshabilitado?: boolean,
 * }} props
 */
export default function Opciones({ opciones, elegido, etiqueta, alElegir, deshabilitado = false }) {
  return (
    <View style={styles.grupo} accessibilityRole="radiogroup" accessibilityLabel={etiqueta}>
      {opciones.map(({ valor, texto }) => {
        const activa = valor === elegido;
        return (
          <Pressable
            key={valor}
            onPress={() => alElegir(valor)}
            disabled={deshabilitado}
            accessibilityRole="radio"
            accessibilityLabel={texto}
            accessibilityState={{ checked: activa, disabled: deshabilitado }}
            style={({ pressed }) => [
              styles.opcion, activa && styles.activa, pressed && presionado, deshabilitado && inactivo,
            ]}
          >
            <Text style={[styles.texto, activa && styles.textoActivo]}>{texto}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.s,
  },
  opcion: {
    minHeight: ALTO_TACTIL,
    justifyContent: 'center',
    paddingHorizontal: espacio.l,
    borderWidth: 1,
    borderColor: colores.bordeCampo,
    borderRadius: radio.pildora,
    backgroundColor: colores.superficie,
  },
  activa: {
    backgroundColor: colores.acento,
    borderColor: colores.acento,
  },
  texto: {
    ...tipografia.apoyoFuerte,
    color: colores.texto,
  },
  textoActivo: {
    color: colores.sobreAcento,
  },
});
