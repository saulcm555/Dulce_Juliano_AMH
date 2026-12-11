import { StyleSheet, Text, View } from 'react-native';
import { colores, espacio, tipografia } from '../tema';

/**
 * Un bloque con título. Se separa del anterior con una línea, sin encerrarlo en una tarjeta; el
 * espacio entre bloques lo pone la pantalla con `gap`.
 * @param {{ titulo: string, children: import('react').ReactNode }} props
 */
export default function Seccion({ titulo, children }) {
  return (
    <View style={styles.seccion}>
      <Text style={styles.titulo} accessibilityRole="header">{titulo}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  seccion: {
    gap: espacio.l,
    paddingTop: espacio.xl,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
  },
  titulo: {
    ...tipografia.seccion,
    color: colores.texto,
  },
});
