import { StyleSheet, TextInput } from 'react-native';

/**
 * @param {{
 *   placeholder: string,
 *   valor: string,
 *   alCambiar: (texto: string) => void,
 *   esPassword?: boolean,
 *   estilo?: import('react-native').StyleProp<import('react-native').TextStyle>,
 *   etiquetaAccesible?: string,
 *   tipoTeclado?: import('react-native').KeyboardTypeOptions,
 *   autocompletar?: import('react-native').TextInputProps['autoComplete'],
 *   editable?: boolean,
 *   mayusculas?: import('react-native').TextInputProps['autoCapitalize'],
 *   multilinea?: boolean,
 *   maxCaracteres?: number,
 * }} props
 */
export default function InputTexto({
  placeholder,
  valor,
  alCambiar,
  esPassword = false,
  estilo,
  etiquetaAccesible,
  tipoTeclado,
  autocompletar,
  editable = true,
  mayusculas = 'none',
  multilinea = false,
  maxCaracteres,
}) {
  return (
    <TextInput
      style={[styles.input, multilinea && styles.multilinea, estilo]}
      accessibilityLabel={etiquetaAccesible}
      keyboardType={tipoTeclado}
      autoComplete={autocompletar}
      editable={editable}
      placeholder={placeholder}
      placeholderTextColor="#9A8B85"
      value={valor}
      onChangeText={alCambiar}
      secureTextEntry={esPassword}
      autoCapitalize={mayusculas}
      multiline={multilinea}
      textAlignVertical={multilinea ? 'top' : undefined}
      maxLength={maxCaracteres}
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
  multilinea: {
    minHeight: 88,
  },
});
