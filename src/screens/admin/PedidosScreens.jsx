import PieLista from '../../components/PieLista';
import { usePaginacion } from '../../hooks/usePaginacion';
import { listarPedidos } from '../../servicios/pedidos';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import Boton from '../../components/Boton';
import Campo from '../../components/Campo';
import Encabezado from '../../components/Encabezado';
import EstadoLista from '../../components/EstadoLista';
import Pestanas from '../../components/Pestanas';
import TarjetaPedido from '../../components/TarjetaPedido';
import { usePedidos } from '../../hooks/useDatosNegocio';
import { useValorDiferido } from '../../hooks/useValorDiferido';
import { colores, contenidoPantalla, espacio, tipografia } from '../../tema';
import { filtrosDePestana } from '../../utils/filtrosPedidos';
import { claveDelDia, conMayuscula, contar, formatoDia } from '../../utils/formato';

/** @typedef {import('../../utils/filtrosPedidos').Filtro} Filtro */
/** @typedef {import('../../entidades/pedido').Pedido} Pedido */

const FILTROS = /** @type {{ valor: Filtro }[]} */ ([{ valor: 'Activos' }, { valor: 'Hoy' }, { valor: 'Historial' }]);
const VACIO = {
  Activos: 'No hay pedidos por entregar. Registra uno nuevo con el botón de abajo.',
  Hoy: 'No hay entregas programadas para hoy.',
  Historial: 'Todavía no hay pedidos entregados ni cancelados.',
};

/** @param {Filtro} filtro @param {number} total */
function textoConteo(filtro, total) {
  if (filtro === 'Hoy') return `${contar(total, 'entrega', 'entregas')} para hoy · ordenadas por hora`;
  if (filtro === 'Historial') return `${contar(total, 'pedido cerrado', 'pedidos cerrados')} · los más recientes primero`;
  return `${contar(total, 'pedido activo', 'pedidos activos')} · ordenados por entrega`;
}

/** @param {Pedido} pedido */
const diaDeEntrega = (pedido) => claveDelDia(new Date(pedido.fechaEntrega));

/**
 * @param {{
 *   alRegistrarPedido: () => void,
 *   alCerrarSesion: () => void,
 *   alAbrirPedido?: (pedido: Pedido) => void,
 * }} props
 */
export default function PedidosScreens({ alRegistrarPedido, alCerrarSesion, alAbrirPedido }) {
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState(/** @type {Filtro} */ ('Activos'));
  const busquedaDiferida = useValorDiferido(busqueda);
  const dia = claveDelDia(new Date());

  const filtros = useMemo(() => filtrosDePestana(filtro, dia, busquedaDiferida), [filtro, dia, busquedaDiferida]);
  const consulta = usePedidos(filtros);
  const paginas = usePaginacion(consulta, filtros, listarPedidos);
  const { datos: pedidos, total } = paginas;
  const buscando = busquedaDiferida.trim() !== '';

  const encabezado = (
    <View style={styles.encabezado}>
      <Encabezado titulo="Pedidos" alCerrarSesion={alCerrarSesion} />

      <Campo
        etiqueta="Buscar por cliente, producto, sabor o código"
        placeholder="María, chocolate o DJ-1001"
        valor={busqueda}
        alCambiar={setBusqueda}
        etiquetaAccesible="Buscar pedidos por cliente, producto, sabor o código"
      />

      <Pestanas opciones={FILTROS} elegida={filtro} alElegir={(elegida) => setFiltro(elegida)} etiqueta="Qué pedidos mostrar" />

      {consulta.datos ? (
        <Text style={styles.conteo}>
          {textoConteo(filtro, total)}
          {total > pedidos.length ? `. Se muestran ${pedidos.length} de ${total}.` : ''}
        </Text>
      ) : null}

      <EstadoLista
        consulta={consulta}
        textoCargando="Cargando pedidos…"
        textoVacio={buscando ? 'Ningún pedido coincide con la búsqueda.' : VACIO[filtro]}
      />
    </View>
  );

  /** El título del día va antes de su primer pedido. @param {{ item: Pedido, index: number }} fila */
  const dibujarPedido = ({ item, index }) => {
    const cambiaDia = index === 0 || diaDeEntrega(item) !== diaDeEntrega(pedidos[index - 1]);
    return (
      <View>
        {cambiaDia ? (
          <Text style={styles.dia} accessibilityRole="header">{conMayuscula(formatoDia(new Date(item.fechaEntrega)))}</Text>
        ) : null}
        <TarjetaPedido pedido={item} mostrarDia={false} alPresionar={alAbrirPedido} />
      </View>
    );
  };

  return (
    <View style={styles.pantalla}>
      <FlatList
        style={styles.pantalla}
        contentContainerStyle={styles.contenido}
        data={pedidos}
        keyExtractor={(pedido) => String(pedido.id)}
        renderItem={dibujarPedido}
        ListHeaderComponent={encabezado}
        ListFooterComponent={<PieLista paginas={paginas} />}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshing={consulta.actualizando}
        onRefresh={consulta.reintentar}
      />
      <View style={styles.pie}>
        <Boton texto="Registrar pedido" icono="add" alPresionar={alRegistrarPedido} />
      </View>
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
  },
  encabezado: {
    gap: espacio.l,
  },
  conteo: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
  dia: {
    ...tipografia.seccion,
    color: colores.acento,
    marginTop: espacio.xl,
    marginBottom: espacio.s,
  },
  pie: {
    ...contenidoPantalla,
    paddingVertical: espacio.m,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
  },
});
