import { StyleSheet, Text, View } from 'react-native';

/**
 * @param {{
 *   texto: string,
 *   subtitulo?: string,
 *   estilo?: import('react-native').StyleProp<import('react-native').ViewStyle>,
 *   estiloTexto?: import('react-native').StyleProp<import('react-native').TextStyle>,
 * }} props
 */
export default function Titulo({ texto, subtitulo, estilo, estiloTexto }) {
  return (
    <View style={[styles.contenedor, estilo]}>
      <Text accessibilityRole="header" style={[styles.texto, estiloTexto]}>{texto}</Text>
      {subtitulo ? <Text style={styles.subtitulo}>{subtitulo}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    marginBottom: 16,
  },
  texto: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#3B2A25',
  },
  subtitulo: {
    fontSize: 15,
    color: '#7A6A64',
    marginTop: 4,
  },
});
