import { StyleSheet, Text, View } from 'react-native';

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
  const mayorIngreso = Math.max(1, ...datos.map((ingreso) => ingreso.monto));

  return (
    <View style={styles.tarjeta}>
      <Text style={styles.titulo}>{titulo}</Text>
      <View style={styles.grafico}>
        {datos.map((ingreso) => {
          const activo = ingreso.mes === mesActivo;

          return (
            <View key={ingreso.mes} style={styles.columna}>
              <Text style={[styles.valorBarra, activo && styles.textoActivo]}>
                ${ingreso.monto}
              </Text>
              <View
                style={[
                  styles.barra,
                  { height: Math.round((ingreso.monto / mayorIngreso) * 120) },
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
      <Text style={styles.nota}>{nota}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: '#E6DDD2',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  titulo: {
    fontFamily: 'Manrope_600SemiBold',
    fontSize: 14,
    lineHeight: 22,
    color: '#38271F',
  },
  grafico: {
    height: 172,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  columna: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 8,
  },
  valorBarra: {
    fontFamily: 'Manrope_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: '#7C6B60',
  },
  barra: {
    width: '100%',
    maxWidth: 30,
    borderRadius: 6,
    backgroundColor: '#E2D7CE',
  },
  barraActiva: {
    backgroundColor: '#933F57',
  },
  etiquetaMes: {
    fontFamily: 'Manrope_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: '#7C6B60',
  },
  textoActivo: {
    color: '#933F57',
  },
  nota: {
    fontFamily: 'Manrope_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: '#7C6B60',
  },
});
