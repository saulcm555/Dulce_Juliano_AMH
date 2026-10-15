import { StyleSheet, Text, View } from 'react-native';

export default function Titulo({ texto, subtitulo }) {
  return (
    <View style={styles.contenedor}>
      <Text style={styles.texto}>{texto}</Text>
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
