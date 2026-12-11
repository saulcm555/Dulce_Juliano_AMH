import { StyleSheet, Text } from 'react-native';
import { colores, tipografia } from '../tema';

/** Error de un campo; no ocupa espacio si no hay error. @param {{ texto?: string | null }} props */
export default function MensajeError({ texto }) {
  if (!texto) return null;
  return <Text style={styles.error} accessibilityLiveRegion="polite">{texto}</Text>;
}

const styles = StyleSheet.create({
  error: {
    ...tipografia.apoyo,
    color: colores.peligro,
  },
});
