import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Encabezado from '../../components/Encabezado';
import EstadoLista from '../../components/EstadoLista';
import GraficoIngresos from '../../components/GraficoIngresos';
import { useResumenFinanzas } from '../../hooks/useDatosNegocio';
import { colores, contenidoPantalla, espacio, presionado, radio, tipografia } from '../../tema';
import { contar, formatoDinero, formatoFechaCorta, mesCorto, nombreMes } from '../../utils/formato';

const OPCIONES = { meses: 6 };

/** @param {{ alCerrarSesion: () => void, irAPedidos?: () => void }} props */
export default function FinanzasScreen({ alCerrarSesion, irAPedidos }) {
  const consulta = useResumenFinanzas(OPCIONES);
  const resumen = consulta.datos;

  return (
    <ScrollView
      style={styles.pantalla}
      contentContainerStyle={styles.contenido}
      refreshControl={
        <RefreshControl refreshing={consulta.actualizando} onRefresh={consulta.reintentar} tintColor={colores.acento} />
      }
    >
      <Encabezado titulo="Finanzas" alCerrarSesion={alCerrarSesion} />

      <EstadoLista consulta={consulta} textoCargando="Calculando lo cobrado…" textoVacio="" />

      {resumen ? (
        <ContenidoResumen resumen={resumen} hoy={formatoFechaCorta(new Date())} irAPedidos={irAPedidos} />
      ) : null}

      <Text style={styles.suave}>
        Ingresos = abonos cobrados por fecha. Los saldos pendientes aún no son ingresos.
      </Text>
    </ScrollView>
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
      <View>
        <Text style={styles.mes} accessibilityRole="header">{mes}</Text>
        <View
          accessible
          accessibilityRole="text"
          accessibilityLabel={`Cobrado en ${mesSolo}: ${cobrado}. Hasta el ${hoy}, ${pagos}.`}
        >
          <Text style={styles.cobrado} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>{cobrado}</Text>
          <Text style={styles.suave}>Cobrado hasta el {hoy} · {pagos}</Text>
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [styles.pendiente, pressed && presionado]}
        onPress={irAPedidos}
        disabled={!irAPedidos}
        accessibilityRole={irAPedidos ? 'button' : 'text'}
        accessibilityLabel={`Por cobrar: ${formatoDinero(resumen.saldoPendiente)}. ${detallePendiente}.${irAPedidos ? ' Ver pedidos.' : ''}`}
      >
        <View style={styles.textosPendiente}>
          <View style={styles.filaPendiente}>
            <Text style={styles.tituloPendiente}>Por cobrar</Text>
            <Text style={styles.montoPendiente}>{formatoDinero(resumen.saldoPendiente)}</Text>
          </View>
          <Text style={styles.suave}>{detallePendiente}</Text>
        </View>
        {irAPedidos ? (
          <Ionicons name="chevron-forward" size={20} color={colores.textoSuave} accessible={false} aria-hidden />
        ) : null}
      </Pressable>

      <GraficoIngresos
        datos={datosGrafico}
        mesActivo={mesCorto(resumen.mesActual)}
        nota={`${mesSolo} en curso · corte: ${hoy}`}
      />
    </>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
  },
  contenido: {
    ...contenidoPantalla,
    paddingBottom: espacio.xl,
    gap: espacio.xl,
  },
  mes: {
    ...tipografia.seccion,
    color: colores.texto,
  },
  cobrado: {
    ...tipografia.cifra,
    color: colores.acento,
  },
  pendiente: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.m,
    padding: espacio.l,
    borderRadius: radio.l,
    backgroundColor: colores.acentoSuave,
  },
  textosPendiente: {
    flex: 1,
    minWidth: 0,
  },
  filaPendiente: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: espacio.m,
  },
  tituloPendiente: {
    ...tipografia.cuerpoFuerte,
    color: colores.texto,
  },
  montoPendiente: {
    ...tipografia.monto,
    color: colores.texto,
  },
  suave: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
});
