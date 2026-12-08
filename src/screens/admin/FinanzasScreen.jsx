import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { useFonts } from 'expo-font';
import { ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Encabezado from '../../components/Encabezado';
import EstadoLista from '../../components/EstadoLista';
import GraficoIngresos from '../../components/GraficoIngresos';
import Titulo from '../../components/Titulo';
import { useResumenFinanzas } from '../../hooks/useDatosNegocio';
import { contar, formatoDinero, formatoFechaCorta, mesCorto, nombreMes } from '../../utils/formato';

const OPCIONES = { meses: 6 };

/** @param {{ alCerrarSesion: () => void, irAPedidos?: () => void }} props */
export default function FinanzasScreen({ alCerrarSesion, irAPedidos }) {
  const consulta = useResumenFinanzas(OPCIONES);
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

  const resumen = consulta.datos;
  const hoy = formatoFechaCorta(new Date());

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
        refreshControl={
          <RefreshControl refreshing={consulta.actualizando} onRefresh={consulta.reintentar} tintColor="#933F57" />
        }
      >
        <EstadoLista consulta={consulta} textoCargando="Calculando lo cobrado…" textoVacio="" />

        {resumen ? <ContenidoResumen resumen={resumen} hoy={hoy} irAPedidos={irAPedidos} /> : null}

        <Text style={styles.aclaracion}>
          Ingresos = abonos cobrados por fecha. Los saldos pendientes aún no son ingresos.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * @param {{
 *   resumen: import('../../entidades/pago').ResumenFinanzas,
 *   hoy: string,
 *   irAPedidos?: () => void,
 * }} props
 */
function ContenidoResumen({ resumen, hoy, irAPedidos }) {
  const mes = nombreMes(resumen.mesActual);
  const mesSolo = mes.split(' ')[0];
  const pagosDelMes = resumen.ingresosMensuales.find((ingreso) => ingreso.mes === resumen.mesActual)?.cantidadPagos ?? 0;
  const datosGrafico = resumen.ingresosMensuales.map((ingreso) => ({ mes: mesCorto(ingreso.mes), monto: ingreso.ingresoTotal }));
  const detallePendiente = resumen.pedidosConSaldo > 0
    ? `Saldo de ${contar(resumen.pedidosConSaldo, 'pedido', 'pedidos')} · ${contar(resumen.pedidosActivos, 'activo', 'activos')} en total`
    : `Sin saldos pendientes · ${contar(resumen.pedidosActivos, 'pedido activo', 'pedidos activos')}`;
  const cobrado = formatoDinero(resumen.cobradoMesActual);
  const pagos = contar(pagosDelMes, 'pago', 'pagos');

  return (
    <>
      <Titulo texto={mes} estilo={styles.contenedorMes} estiloTexto={styles.mes} />

      <View
        style={styles.resumen}
        accessible
        accessibilityRole="text"
        accessibilityLabel={`Cobrado en ${mesSolo}: ${cobrado}. Hasta el ${hoy}, ${pagos}.`}
      >
        <Text style={styles.etiquetaResumen}>Cobrado en {mesSolo.toLowerCase()}</Text>
        <Text style={styles.montoResumen}>{cobrado}</Text>
        <Text style={styles.detalleResumen}>Hasta el {hoy} · {pagos}</Text>
      </View>

      <GraficoIngresos
        datos={datosGrafico}
        mesActivo={mesCorto(resumen.mesActual)}
        nota={`${mesSolo} en curso · corte: ${hoy}`}
      />

      <Pressable
        style={styles.pendiente}
        onPress={irAPedidos}
        disabled={!irAPedidos}
        accessibilityRole={irAPedidos ? 'button' : 'text'}
        accessibilityLabel={`Por cobrar: ${formatoDinero(resumen.saldoPendiente)}. ${detallePendiente}.${irAPedidos ? ' Ver pedidos.' : ''}`}
      >
        <View style={styles.textosPendiente}>
          <Text style={styles.tituloPendiente}>Por cobrar · {formatoDinero(resumen.saldoPendiente)}</Text>
          <Text style={styles.detallePendiente}>{detallePendiente}</Text>
        </View>
        {irAPedidos ? (
          <Ionicons name="chevron-forward" size={20} color="#38271F" accessible={false} aria-hidden />
        ) : null}
      </Pressable>
    </>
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
