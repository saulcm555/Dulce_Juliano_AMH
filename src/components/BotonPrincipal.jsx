import { Pressable, StyleSheet, Text } from 'react-native';

export default function BotonPrincipal({ texto, estilo, alPresionar }) {
  return (
    <Pressable style={[styles.boton, estilo]} onPress={alPresionar}>
      <Text style={styles.texto}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    backgroundColor: '#8E3B4D',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texto: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});
