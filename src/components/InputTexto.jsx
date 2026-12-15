import { useEffect, useRef, useState } from 'react';
import { AppState, Keyboard, Platform, StyleSheet, TextInput } from 'react-native';
import { ALTO_TACTIL, colores, espacio, inactivo, radio, tipografia } from '../tema';

/**
 * @param {{
 *   placeholder: string,
 *   valor: string,
 *   alCambiar: (texto: string) => void,
 *   esPassword?: boolean,
 *   conError?: boolean,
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
  conError = false,
  etiquetaAccesible,
  tipoTeclado,
  autocompletar,
  editable = true,
  mayusculas = 'none',
  multilinea = false,
  maxCaracteres,
}) {
  const [enfocado, setEnfocado] = useState(false);
  const entrada = useRef(/** @type {import('react').ComponentRef<typeof TextInput> | null} */ (null));

  // Atrás puede ocultar el teclado de Android sin soltar el foco del campo.
  // En ese estado el siguiente toque no vuelve a solicitar el teclado.
  useEffect(() => {
    if (!enfocado || Platform.OS !== 'android') return;
    const soltarFoco = () => entrada.current?.blur();
    const teclado = Keyboard.addListener('keyboardDidHide', soltarFoco);
    const app = AppState.addEventListener('change', (estado) => {
      if (estado === 'background') soltarFoco();
    });
    return () => {
      teclado.remove();
      app.remove();
    };
  }, [enfocado]);

  // Algunos Android omiten keyboardDidHide. Solo recuperar el foco al tocar
  // de nuevo, nunca al mover el cursor con el teclado ya abierto.
  const recuperarTeclado = () => {
    if (!editable || !enfocado || Keyboard.isVisible()) return;
    entrada.current?.blur();
    entrada.current?.focus();
  };

  return (
    <TextInput
      ref={entrada}
      onPress={Platform.OS === 'android' ? recuperarTeclado : undefined}
      style={[
        styles.input,
        multilinea && styles.multilinea,
        enfocado && styles.enfocado,
        conError && styles.conError,
        !editable && inactivo,
      ]}
      accessibilityLabel={etiquetaAccesible}
      keyboardType={tipoTeclado}
      autoCorrect={tipoTeclado === 'url' ? false : undefined}
      autoComplete={autocompletar}
      editable={editable}
      placeholder={placeholder}
      placeholderTextColor={colores.placeholder}
      value={valor}
      onChangeText={alCambiar}
      onFocus={() => setEnfocado(true)}
      onBlur={() => setEnfocado(false)}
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
    fontFamily: tipografia.cuerpo.fontFamily,
    fontSize: tipografia.cuerpo.fontSize,
    color: colores.texto,
    minHeight: ALTO_TACTIL + espacio.xs,
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.bordeCampo,
    borderRadius: radio.m,
    paddingHorizontal: espacio.l,
    paddingVertical: espacio.m,
    outlineColor: colores.acento,
  },
  multilinea: {
    minHeight: 96,
  },
  enfocado: {
    borderColor: colores.acento,
  },
  conError: {
    borderColor: colores.peligro,
  },
});
