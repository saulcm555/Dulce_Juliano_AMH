import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Link } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import BotonPrincipal from '../../components/BotonPrincipal';
import Encabezado from '../../components/Encabezado';
import EstadoLista from '../../components/EstadoLista';
import TarjetaPedido from '../../components/TarjetaPedido';
import Titulo from '../../components/Titulo';
import { usePedidos } from '../../hooks/useDatosNegocio';
import { ESTADOS_ACTIVOS } from '../../servicios/pedidos';
import { filtrosDePestana } from '../../utils/filtrosPedidos';
import { claveDelDia, formatoEntrega, textoProducto } from '../../utils/formato';

/** Los dos pedidos por entregar más próximos, incluidos los atrasados. */
const FILTRO_PROXIMOS = { estado: ESTADOS_ACTIVOS, limite: 2 };

/**
 * @param {{
 *   nombre: string,
 *   irAPedidos: () => void,
 *   alRegistrarPedido: () => void,
 *   alCerrarSesion: () => void,
 *   alAbrirPedido?: (pedido: import('../../entidades/pedido').Pedido) => void,
 * }} props
 */
export default function InicioScreens({ nombre, irAPedidos, alRegistrarPedido, alCerrarSesion, alAbrirPedido }) {
  const dia = claveDelDia(new Date());
  const filtroHoy = useMemo(() => filtrosDePestana('Hoy', dia, ''), [dia]);
  const hoy = usePedidos(filtroHoy);
  const proximos = usePedidos(FILTRO_PROXIMOS);

  const entregasHoy = hoy.datos?.paginacion.total;
  const porElaborar = hoy.datos?.datos.filter((p) => p.estado === 'pendiente' || p.estado === 'en_proceso').length;
  const [proximo, despues] = proximos.datos?.datos ?? [];

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido}>
      <Encabezado titulo="Dulce Juliano" subtitulo="Tu organizador de repostería" alCerrarSesion={alCerrarSesion} />
      <Titulo texto={`Buen día, ${nombre}`} subtitulo="Tu espacio de trabajo" />

      <View style={styles.resumen}>
        <View style={styles.resumenItem}>
          <Text style={styles.resumenEtiqueta}>Entregas hoy</Text>
          <Text style={styles.resumenNumero} accessibilityLabel={`Entregas hoy: ${entregasHoy ?? 'cargando'}`}>
            {entregasHoy ?? '–'}
          </Text>
        </View>
        <View style={styles.resumenItem}>
          <Text style={styles.resumenEtiqueta}>Aún por elaborar</Text>
          <Text
            style={[styles.resumenNumero, styles.numeroVino]}
            accessibilityLabel={`Aún por elaborar hoy: ${porElaborar ?? 'cargando'}`}
          >
            {porElaborar ?? '–'}
          </Text>
        </View>
      </View>
      {hoy.estado === 'error' ? <EstadoLista consulta={hoy} textoVacio="" /> : null}

      <BotonPrincipal texto="+ Registrar pedido" estilo={styles.boton} alPresionar={alRegistrarPedido} />

      <View style={styles.filaTitulo}>
        <Text style={styles.subtitulo}>Próxima entrega</Text>
        <Pressable onPress={irAPedidos} accessibilityRole="link">
          <Text style={styles.enlace}>Ver pedidos</Text>
        </Pressable>
      </View>

      <EstadoLista
        consulta={proximos}
        textoCargando="Buscando la próxima entrega…"
        textoVacio="No hay pedidos por entregar."
      />
      {proximo ? <TarjetaPedido pedido={proximo} alPresionar={alAbrirPedido} /> : null}

      {despues ? (
        <Pressable
          style={styles.siguiente}
          onPress={alAbrirPedido ? () => alAbrirPedido(despues) : irAPedidos}
          accessibilityRole="link"
          accessibilityLabel={`Después: ${despues.cliente.nombreCompleto}, ${formatoEntrega(despues.fechaEntrega)}`}
        >
          <View style={styles.siguienteTextos}>
            <Text style={styles.siguienteTitulo}>Después · {formatoEntrega(despues.fechaEntrega)}</Text>
            <Text style={styles.siguienteDetalle}>
              {despues.cliente.nombreCompleto} · {textoProducto(despues)}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color="#3B2A25" />
        </Pressable>
      ) : null}

      <Link href="/publicaciones" asChild>
        <Pressable style={styles.siguiente} accessibilityRole="link" accessibilityLabel="Próximos feriados de Ecuador">
          <View style={styles.siguienteTextos}>
            <Text style={styles.siguienteTitulo}>Próximos feriados de Ecuador</Text>
            <Text style={styles.siguienteDetalle}>Consulta las fechas para planificar tus entregas</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color="#3B2A25" />
        </Pressable>
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: '#FDF8F5',
  },
  contenido: {
    padding: 16,
  },
  resumen: {
    flexDirection: 'row',
    backgroundColor: '#F7E5E9',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  resumenItem: {
    flex: 1,
  },
  resumenEtiqueta: {
    fontSize: 13,
    color: '#3B2A25',
  },
  resumenNumero: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#3B2A25',
    marginTop: 4,
  },
  numeroVino: {
    color: '#8E3B4D',
  },
  boton: {
    marginBottom: 24,
  },
  filaTitulo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  subtitulo: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#3B2A25',
  },
  enlace: {
    fontSize: 14,
    color: '#8E3B4D',
  },
  siguiente: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  siguienteTextos: {
    flex: 1,
  },
  siguienteTitulo: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#3B2A25',
  },
  siguienteDetalle: {
    fontSize: 14,
    color: '#7A6A64',
    marginTop: 4,
  },
});
