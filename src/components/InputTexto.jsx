import { StyleSheet, TextInput } from 'react-native';

/**
 * @param {{
 *   placeholder: string,
 *   valor: string,
 *   alCambiar: (texto: string) => void,
 *   esPassword?: boolean,
 *   estilo?: import('react-native').StyleProp<import('react-native').TextStyle>,
 *   etiquetaAccesible?: string,
 * }} props
 */
export default function InputTexto({
  placeholder,
  valor,
  alCambiar,
  esPassword = false,
  estilo,
  etiquetaAccesible,
}) {
  return (
    <TextInput
      style={[styles.input, estilo]}
      accessibilityLabel={etiquetaAccesible}
      placeholder={placeholder}
      placeholderTextColor="#9A8B85"
      value={valor}
      onChangeText={alCambiar}
      secureTextEntry={esPassword}
      autoCapitalize="none"
    />
  );
}

const styles = StyleSheet.create({
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0D6D1',
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    color: '#3B2A25',
    marginBottom: 12,
  },
});
