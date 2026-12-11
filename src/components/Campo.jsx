import { StyleSheet, Text, View } from 'react-native';
import { colores, espacio, tipografia } from '../tema';
import InputTexto from './InputTexto';
import MensajeError from './MensajeError';

/**
 * Un campo de formulario: su etiqueta arriba, la entrada y su error abajo.
 * @param {Omit<Parameters<typeof InputTexto>[0], 'conError'> & { etiqueta: string, error?: string | null }} props
 */
export default function Campo({ etiqueta, error, etiquetaAccesible = etiqueta, ...entrada }) {
  return (
    <View style={styles.campo}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <InputTexto {...entrada} etiquetaAccesible={etiquetaAccesible} conError={Boolean(error)} />
      <MensajeError texto={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  campo: {
    gap: espacio.s,
  },
  etiqueta: {
    ...tipografia.apoyoFuerte,
    color: colores.texto,
  },
});
