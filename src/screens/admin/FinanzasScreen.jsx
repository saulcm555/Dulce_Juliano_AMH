import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { useFonts } from 'expo-font';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Encabezado from '../../components/Encabezado';
import GraficoIngresos from '../../components/GraficoIngresos';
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

/** @param {number} monto */
function formatearMonto(monto) {
  return `$${monto.toFixed(2).replace('.', ',')}`;
}

/** @param {{ alCerrarSesion: () => void }} props */
export default function FinanzasScreen({ alCerrarSesion }) {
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
    <SafeAreaView
      edges={{ top: 'maximum', left: 'additive', right: 'additive' }}
      style={styles.pantalla}
    >
      <Encabezado
        titulo="Finanzas"
        subtitulo="Lo cobrado y lo pendiente"
        compacto
        alCerrarSesion={alCerrarSesion}
      />

      <ScrollView
        style={styles.lista}
        contentContainerStyle={styles.contenido}
        showsVerticalScrollIndicator={false}
      >
        <Titulo texto="Octubre 2026" estilo={styles.contenedorMes} estiloTexto={styles.mes} />

        <View style={styles.resumen} accessible accessibilityRole="text">
          <Text style={styles.etiquetaResumen}>Cobrado en octubre</Text>
          <Text style={styles.montoResumen}>{formatearMonto(COBRADO_EN_OCTUBRE)}</Text>
          <Text style={styles.detalleResumen}>Hasta el 13 oct · 15 movimientos</Text>
        </View>

        <GraficoIngresos
          datos={INGRESOS_DE_MUESTRA}
          mesActivo="Oct"
          nota="Octubre en curso · corte: 13 oct 2026"
        />

        <View style={styles.pendiente} accessible accessibilityRole="text">
          <View style={styles.textosPendiente}>
            <Text style={styles.tituloPendiente}>
              Por cobrar · {formatearMonto(SALDO_PENDIENTE)}
            </Text>
            <Text style={styles.detallePendiente}>Saldo de 7 pedidos activos</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#38271F" accessible={false} aria-hidden />
        </View>

        <Text style={styles.aclaracion}>
          Ingresos = abonos cobrados por fecha. Los saldos pendientes aún no son ingresos.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    paddingTop: Platform.OS === 'web' ? 48 : 0,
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
    minWidth: 0,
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
