import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Link } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Boton from '../../components/Boton';
import Encabezado from '../../components/Encabezado';
import EstadoLista from '../../components/EstadoLista';
import ProximaEntrega from '../../components/ProximaEntrega';
import TarjetaPedido from '../../components/TarjetaPedido';
import { usePedidos } from '../../hooks/useDatosNegocio';
import { ESTADOS_ACTIVOS } from '../../servicios/pedidos';
import { colores, contenidoPantalla, espacio, presionado, tipografia } from '../../tema';
import { filtrosDePestana } from '../../utils/filtrosPedidos';
import { claveDelDia, formatoFechaLarga } from '../../utils/formato';

/** Los dos pedidos por entregar más próximos, incluidos los atrasados. */
const FILTRO_PROXIMOS = { estado: ESTADOS_ACTIVOS, limite: 2 };

/**
 * @param {{
 *   nombre: string,
 *   irAPedidos: () => void,
 *   alCerrarSesion: () => void,
 *   alAbrirPedido?: (pedido: import('../../entidades/pedido').Pedido) => void,
 * }} props
 */
export default function InicioScreens({ nombre, irAPedidos, alCerrarSesion, alAbrirPedido }) {
  const dia = claveDelDia(new Date());
  const filtroHoy = useMemo(() => filtrosDePestana('Hoy', dia, ''), [dia]);
  const hoy = usePedidos(filtroHoy);
  const proximos = usePedidos(FILTRO_PROXIMOS);

  const entregasHoy = hoy.datos?.paginacion.total;
  const porElaborar = hoy.datos?.datos.filter((p) => p.estado === 'pendiente' || p.estado === 'en_proceso').length;
  const [proximo, despues] = proximos.datos?.datos ?? [];

  const recargar = () => {
    hoy.reintentar();
    proximos.reintentar();
  };

  return (
    <ScrollView
      style={styles.pantalla}
      contentContainerStyle={styles.contenido}
      refreshControl={
        <RefreshControl
          refreshing={hoy.actualizando || proximos.actualizando}
          onRefresh={recargar}
          tintColor={colores.acento}
        />
      }
    >
      <Encabezado titulo={`Buen día, ${nombre}`} subtitulo={formatoFechaLarga(new Date())} alCerrarSesion={alCerrarSesion} />

      <View style={styles.resumen}>
        <Conteo etiqueta="Entregas hoy" accesible="Entregas hoy" valor={entregasHoy} />
        <View style={styles.separador} />
        <Conteo etiqueta="Por elaborar hoy" accesible="Aún por elaborar hoy" valor={porElaborar} />
      </View>
      {hoy.estado === 'error' ? <EstadoLista consulta={hoy} textoVacio="" /> : null}

      <EstadoLista
        consulta={proximos}
        textoCargando="Buscando la próxima entrega…"
        textoVacio="No hay pedidos por entregar."
      />
      {proximo ? <ProximaEntrega pedido={proximo} alPresionar={alAbrirPedido} /> : null}

      {despues ? (
        <View>
          <Text style={styles.titulo} accessibilityRole="header">Después</Text>
          <TarjetaPedido pedido={despues} alPresionar={alAbrirPedido} />
        </View>
      ) : null}

      <Boton texto="Ver todos los pedidos" variante="secundario" alPresionar={irAPedidos} />

      <Link href="/publicaciones" asChild>
        <Pressable style={styles.enlace} accessibilityRole="link" accessibilityLabel="Próximos feriados de Ecuador">
          {({ pressed }) => (
            <View style={[styles.filaEnlace, pressed && presionado]}>
              <View style={styles.textosEnlace}>
                <Text style={styles.tituloEnlace}>Próximos feriados de Ecuador</Text>
                <Text style={styles.detalleEnlace}>Consulta las fechas para planificar tus entregas</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colores.textoSuave} accessible={false} aria-hidden />
            </View>
          )}
        </Pressable>
      </Link>
    </ScrollView>
  );
}

/** @param {{ etiqueta: string, accesible: string, valor?: number }} props */
function Conteo({ etiqueta, accesible, valor }) {
  return (
    <View style={styles.conteo} accessible accessibilityLabel={`${accesible}: ${valor ?? 'cargando'}`}>
      <Text style={styles.numero} maxFontSizeMultiplier={1.2}>{valor ?? '·'}</Text>
      <Text style={styles.etiquetaConteo}>{etiqueta}</Text>
    </View>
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
  resumen: {
    flexDirection: 'row',
    gap: espacio.l,
  },
  conteo: {
    flex: 1,
  },
  separador: {
    width: 1,
    backgroundColor: colores.borde,
  },
  numero: {
    ...tipografia.cifra,
    color: colores.texto,
  },
  etiquetaConteo: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
  titulo: {
    ...tipografia.seccion,
    color: colores.texto,
    marginBottom: espacio.s,
  },
  enlace: {
    borderTopWidth: 1,
    borderTopColor: colores.borde,
  },
  filaEnlace: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.m,
    paddingVertical: espacio.l,
  },
  textosEnlace: {
    flex: 1,
  },
  tituloEnlace: {
    ...tipografia.cuerpoFuerte,
    color: colores.texto,
  },
  detalleEnlace: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
});
