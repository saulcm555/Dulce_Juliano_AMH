import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { useFonts } from 'expo-font';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import Encabezado from '../../components/Encabezado';
import Titulo from '../../components/Titulo';

const COBRADO_EN_OCTUBRE = 640;
const SALDO_PENDIENTE = 185;
const INGRESOS_DE_MUESTRA = [
  { mes: 'May', monto: 480 },
  { mes: 'Jun', monto: 620 },
  { mes: 'Jul', monto: 540 },
  { mes: 'Ago', monto: 710 },
  { mes: 'Sep', monto: 860 },
  { mes: 'Oct', monto: COBRADO_EN_OCTUBRE },
];
const MAYOR_INGRESO = Math.max(...INGRESOS_DE_MUESTRA.map((ingreso) => ingreso.monto));

/** @param {number} monto */
function formatearMonto(monto) {
  return `$${monto.toFixed(2).replace('.', ',')}`;
}

export default function FinanzasScreen() {
  const [fuentesCargadas, errorFuente] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });

  if (!fuentesCargadas && !errorFuente) {
    return (
      <View style={styles.carga}>
        <ActivityIndicator color="#933F57" accessibilityLabel="Cargando finanzas" />
      </View>
    );
  }

  return (
    <View style={styles.pantalla}>
      <Encabezado titulo="Finanzas" subtitulo="Lo cobrado y lo pendiente" compacto />

      <ScrollView
        style={styles.lista}
        contentContainerStyle={styles.contenido}
        showsVerticalScrollIndicator={false}
      >
        <Titulo texto="Octubre 2026" estilo={styles.contenedorMes} estiloTexto={styles.mes} />

        <View style={styles.resumen}>
          <Text style={styles.etiquetaResumen}>Cobrado en octubre</Text>
          <Text style={styles.montoResumen}>{formatearMonto(COBRADO_EN_OCTUBRE)}</Text>
          <Text style={styles.detalleResumen}>Hasta el 13 oct · 15 movimientos</Text>
        </View>

        <View style={styles.tarjetaGrafico}>
          <Text style={styles.tituloGrafico}>Ingresos cobrados · USD</Text>
          <View style={styles.grafico}>
            {INGRESOS_DE_MUESTRA.map((ingreso) => {
              const activo = ingreso.mes === 'Oct';

              return (
                <View key={ingreso.mes} style={styles.columna}>
                  <Text style={[styles.valorBarra, activo && styles.textoActivo]}>
                    ${ingreso.monto}
                  </Text>
                  <View
                    style={[
                      styles.barra,
                      { height: Math.round((ingreso.monto / MAYOR_INGRESO) * 120) },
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
          <Text style={styles.notaGrafico}>Octubre en curso · corte: 13 oct 2026</Text>
        </View>

        <View style={styles.pendiente}>
          <View style={styles.textosPendiente}>
            <Text style={styles.tituloPendiente}>
              Por cobrar · {formatearMonto(SALDO_PENDIENTE)}
            </Text>
            <Text style={styles.detallePendiente}>Saldo de 7 pedidos activos</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#38271F" />
        </View>

        <Text style={styles.aclaracion}>
          Ingresos = abonos cobrados por fecha. Los saldos pendientes aún no son ingresos.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: '#FFF9F1',
  },
  carga: {
    flex: 1,
    backgroundColor: '#FFF9F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lista: {
    flex: 1,
  },
  contenido: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    gap: 16,
  },
  contenedorMes: {
    marginBottom: 0,
  },
  mes: {
    fontFamily: 'Manrope_700Bold',
    fontWeight: 'normal',
    fontSize: 18,
    lineHeight: 26,
    color: '#38271F',
  },
  resumen: {
    padding: 16,
    gap: 4,
    borderRadius: 16,
    backgroundColor: '#F9E8EC',
  },
  etiquetaResumen: {
    fontFamily: 'Manrope_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: '#7C6B60',
  },
  montoResumen: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 32,
    lineHeight: 40,
    color: '#933F57',
  },
  detalleResumen: {
    fontFamily: 'Manrope_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: '#7C6B60',
  },
  tarjetaGrafico: {
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: '#E6DDD2',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  tituloGrafico: {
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
  notaGrafico: {
    fontFamily: 'Manrope_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: '#7C6B60',
  },
  pendiente: {
    minHeight: 80,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  textosPendiente: {
    flex: 1,
    gap: 4,
  },
  tituloPendiente: {
    fontFamily: 'Manrope_500Medium',
    fontSize: 14,
    lineHeight: 22,
    color: '#38271F',
  },
  detallePendiente: {
    fontFamily: 'Manrope_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: '#7C6B60',
  },
  aclaracion: {
    fontFamily: 'Manrope_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: '#7C6B60',
  },
});
