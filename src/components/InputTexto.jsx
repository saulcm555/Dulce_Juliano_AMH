import { StyleSheet, TextInput } from 'react-native';

export default function InputTexto({ placeholder, valor, alCambiar, esPassword }) {
  return (
    <TextInput
      style={styles.input}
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
