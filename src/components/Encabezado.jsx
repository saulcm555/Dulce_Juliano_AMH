import { Image, StyleSheet, Text, View } from 'react-native';

export default function Encabezado({ titulo, subtitulo }) {
  return (
    <View style={styles.fila}>
      <Image source={require('../../assets/logorepo.png')} style={styles.logo} />
      <View style={styles.textos}>
        <Text style={styles.titulo}>{titulo}</Text>
        {subtitulo ? <Text style={styles.subtitulo}>{subtitulo}</Text> : null}
      </View>
      <View style={styles.avatar}>
        <Text style={styles.avatarTexto}>EI</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  textos: {
    flex: 1,
    marginLeft: 12,
  },
  titulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3B2A25',
  },
  subtitulo: {
    fontSize: 13,
    color: '#7A6A64',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F7E5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTexto: {
    fontSize: 14,
    color: '#8E3B4D',
  },
});
