import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatoFechaCorta, formatoHora } from '../utils/formato';

/**
 * Lo que se muestra en lugar de una lista (o encima de ella) según el estado de su consulta:
 * cargando, error con Reintentar, lista vacía, o un aviso si falló la recarga de datos ya visibles.
 * @param {{
 *   consulta: Pick<import('../hooks/useConsulta').Consulta<unknown>, 'estado' | 'error' | 'reintentar'>
 *     & { guardadoEn?: string | null },
 *   textoCargando?: string,
 *   textoVacio: string,
 * }} props
 */
export default function EstadoLista({ consulta, textoCargando = 'Cargando…', textoVacio }) {
  const { estado, error, reintentar } = consulta;
  // Sin conexión con datos guardados: se explica de cuándo son.
  const aviso = error && consulta.guardadoEn ? `${error} ${textoGuardado(consulta.guardadoEn)}` : error;

  if (estado === 'cargando') {
    return (
      <View style={styles.centro} accessibilityLiveRegion="polite">
        <ActivityIndicator color="#8E3B4D" />
        <Text style={styles.texto}>{textoCargando}</Text>
      </View>
    );
  }

  if (estado === 'error') {
    return (
      <View style={styles.centro} accessibilityLiveRegion="polite">
        <Text style={styles.texto}>{error}</Text>
        <BotonReintentar alPresionar={reintentar} />
      </View>
    );
  }

  if (estado === 'vacio') {
    return (
      <View style={styles.centro}>
        <Text style={styles.texto}>{textoVacio}</Text>
        {aviso ? <Text style={styles.aviso}>{aviso}</Text> : null}
        {error ? <BotonReintentar alPresionar={reintentar} compacto /> : null}
      </View>
    );
  }

  // Hay datos en pantalla, pero la última recarga falló: se avisa sin ocultarlos.
  if (error) {
    return (
      <View style={styles.banda} accessibilityLiveRegion="polite">
        <Text style={styles.textoBanda}>{aviso}</Text>
        <BotonReintentar alPresionar={reintentar} compacto />
      </View>
    );
  }

  return null;
}

/** "Se muestra lo guardado el 7 dic a las 14:05." @param {string} guardadoEn */
export function textoGuardado(guardadoEn) {
  const fecha = new Date(guardadoEn);
  return `Se muestra lo guardado el ${formatoFechaCorta(fecha)} a las ${formatoHora(fecha)}.`;
}

/** @param {{ alPresionar: () => void, compacto?: boolean }} props */
function BotonReintentar({ alPresionar, compacto = false }) {
  return (
    <Pressable
      onPress={alPresionar}
      accessibilityRole="button"
      accessibilityLabel="Reintentar"
      style={({ pressed }) => [styles.reintentar, compacto && styles.reintentarCompacto, pressed && styles.presionado]}
    >
      <Text style={styles.textoReintentar}>Reintentar</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  centro: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
    gap: 12,
  },
  texto: {
    fontSize: 15,
    lineHeight: 22,
    color: '#7A6A64',
    textAlign: 'center',
  },
  aviso: {
    fontSize: 13,
    color: '#8E3B4D',
    textAlign: 'center',
  },
  banda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FCEBCB',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  textoBanda: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: '#7A5A12',
  },
  reintentar: {
    minHeight: 48,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#8E3B4D',
    borderRadius: 10,
    paddingHorizontal: 20,
  },
  reintentarCompacto: {
    minHeight: 40,
    paddingHorizontal: 14,
  },
  presionado: {
    opacity: 0.6,
  },
  textoReintentar: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E3B4D',
  },
});
