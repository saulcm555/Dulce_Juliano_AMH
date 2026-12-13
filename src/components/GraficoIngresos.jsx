import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { colores, espacio, radio, tipografia } from '../tema';

const ALTO_BARRAS = 140;
/** Ancho aproximado de un carácter del valor de cada barra. */
const ANCHO_CARACTER = 8.5;
/** Un mes sin ingresos deja una marca en la base en lugar de desaparecer. */
const ALTO_MINIMO_BARRA = 2;

/**
 * @param {{
 *   datos: { mes: string, monto: number }[],
 *   mesActivo: string,
 *   nota: string,
 *   titulo?: string,
 * }} props
 */
export default function GraficoIngresos({
  datos,
  mesActivo,
  nota,
  titulo = 'Ingresos cobrados · USD',
}) {
  const { fontScale } = useWindowDimensions();
  const escala = Math.max(1, fontScale);
  const mayorIngreso = Math.max(1, ...datos.map((ingreso) => ingreso.monto));
  const anchoColumna = Math.max(
    30,
    ...datos.map((ingreso) => Math.max(ingreso.mes.length, `$${Math.round(ingreso.monto)}`.length) * ANCHO_CARACTER)
  ) * escala;
  const anchoMinimo = datos.length * anchoColumna + Math.max(0, datos.length - 1) * 12;
  const descripcion = datos.map((ingreso) => {
    const seleccionado = ingreso.mes === mesActivo ? ', mes seleccionado' : '';
    return `${ingreso.mes}: ${ingreso.monto.toFixed(2)} dólares${seleccionado}`;
  }).join('. ');

  return (
    <View
      style={styles.bloque}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${titulo}. ${descripcion}. ${nota}`}
    >
      <Text style={styles.titulo}>{titulo}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.contenidoGrafico}
      >
        <View style={[styles.grafico, { minWidth: anchoMinimo, height: ALTO_BARRAS + espacio.l + 40 * escala }]}>
          {datos.map((ingreso) => {
            const activo = ingreso.mes === mesActivo;

            return (
              <View key={ingreso.mes} style={styles.columna}>
                <Text style={[styles.valorBarra, activo && styles.textoActivo]}>
                  ${Math.round(ingreso.monto)}
                </Text>
                <View
                  style={[
                    styles.barra,
                    { height: Math.max(ALTO_MINIMO_BARRA, Math.round((ingreso.monto / mayorIngreso) * ALTO_BARRAS)) },
                    activo && styles.barraActiva,
                  ]}
                />
                <Text style={[styles.etiquetaMes, activo && styles.textoActivo]}>
                  {ingreso.mes}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
      <Text style={styles.nota}>{nota}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: {
    gap: espacio.m,
  },
  titulo: {
    ...tipografia.seccion,
    color: colores.texto,
  },
  grafico: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: espacio.m,
  },
  contenidoGrafico: {
    flexGrow: 1,
  },
  columna: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: espacio.s,
  },
  valorBarra: {
    ...tipografia.apoyo,
    fontVariant: tipografia.monto.fontVariant,
    color: colores.textoSuave,
  },
  barra: {
    width: '100%',
    maxWidth: 40,
    borderTopLeftRadius: radio.s,
    borderTopRightRadius: radio.s,
    backgroundColor: colores.acentoMedio,
  },
  barraActiva: {
    backgroundColor: colores.acento,
  },
  etiquetaMes: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
  textoActivo: {
    fontFamily: tipografia.apoyoFuerte.fontFamily,
    color: colores.acento,
  },
  nota: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
});
