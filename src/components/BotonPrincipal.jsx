import { Pressable, StyleSheet, Text } from 'react-native';

/**
 * @param {{
 *   texto: string,
 *   estilo?: import('react-native').StyleProp<import('react-native').ViewStyle>,
 *   estiloTexto?: import('react-native').StyleProp<import('react-native').TextStyle>,
 *   alPresionar?: () => void,
 * }} props
 */
export default function BotonPrincipal({ texto, estilo, estiloTexto, alPresionar }) {
  return (
    <Pressable
      style={[styles.boton, estilo]}
      onPress={alPresionar}
      accessibilityRole="button"
      accessibilityLabel={texto}
      accessibilityState={{ disabled: !alPresionar }}
      disabled={!alPresionar}
    >
      <Text style={[styles.texto, estiloTexto]}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    minHeight: 48,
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
