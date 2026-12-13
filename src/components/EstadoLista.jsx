import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colores, espacio, radio, tipografia } from '../tema';
import { formatoFechaCorta, formatoHora } from '../utils/formato';
import Boton from './Boton';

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
        <ActivityIndicator color={colores.acento} />
        <Text style={styles.texto}>{textoCargando}</Text>
      </View>
    );
  }

  if (estado === 'error') {
    return (
      <View style={styles.centro} accessibilityLiveRegion="polite">
        <Text style={styles.texto}>{error}</Text>
        <Boton texto="Reintentar" variante="secundario" icono="refresh" alPresionar={reintentar} />
      </View>
    );
  }

  if (estado === 'vacio') {
    return (
      <View style={styles.centro}>
        <Text style={styles.texto}>{textoVacio}</Text>
        {aviso ? <Text style={[styles.texto, styles.aviso]}>{aviso}</Text> : null}
        {error ? <Boton texto="Reintentar" variante="secundario" icono="refresh" alPresionar={reintentar} /> : null}
      </View>
    );
  }

  // Hay datos en pantalla, pero la última recarga falló: se avisa sin ocultarlos.
  if (error) {
    return (
      <View style={styles.banda} accessibilityLiveRegion="polite">
        <Text style={styles.textoBanda}>{aviso}</Text>
        <Boton texto="Reintentar" variante="texto" alPresionar={reintentar} />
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

const styles = StyleSheet.create({
  centro: {
    alignItems: 'center',
    paddingVertical: espacio.xxl,
    paddingHorizontal: espacio.l,
    gap: espacio.l,
  },
  texto: {
    ...tipografia.cuerpo,
    color: colores.textoSuave,
    textAlign: 'center',
  },
  aviso: {
    color: colores.aviso,
  },
  banda: {
    backgroundColor: colores.avisoSuave,
    borderRadius: radio.m,
    paddingHorizontal: espacio.l,
    paddingTop: espacio.m,
  },
  textoBanda: {
    ...tipografia.apoyo,
    color: colores.aviso,
  },
});
