import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import BotonPrincipal from '../../components/BotonPrincipal';
import Encabezado from '../../components/Encabezado';
import EstadoLista from '../../components/EstadoLista';
import InputTexto from '../../components/InputTexto';
import TarjetaPedido from '../../components/TarjetaPedido';
import { usePedidos } from '../../hooks/useDatosNegocio';
import { useValorDiferido } from '../../hooks/useValorDiferido';
import { filtrosDePestana } from '../../utils/filtrosPedidos';
import { claveDelDia, contar } from '../../utils/formato';

/** @typedef {import('../../utils/filtrosPedidos').Filtro} Filtro */

const FILTROS = /** @type {Filtro[]} */ (['Activos', 'Hoy', 'Historial']);
const VACIO = {
  Activos: 'No hay pedidos por entregar. Registra uno nuevo con el botón de arriba.',
  Hoy: 'No hay entregas programadas para hoy.',
  Historial: 'Todavía no hay pedidos entregados ni cancelados.',
};

/** @param {Filtro} filtro @param {number} total */
function textoConteo(filtro, total) {
  if (filtro === 'Hoy') return `${contar(total, 'entrega', 'entregas')} para hoy · ordenadas por hora`;
  if (filtro === 'Historial') return `${contar(total, 'pedido cerrado', 'pedidos cerrados')} · los más recientes primero`;
  return `${contar(total, 'pedido activo', 'pedidos activos')} · ordenados por entrega`;
}

/**
 * @param {{
 *   alRegistrarPedido: () => void,
 *   alCerrarSesion: () => void,
 *   alAbrirPedido?: (pedido: import('../../entidades/pedido').Pedido) => void,
 * }} props
 */
export default function PedidosScreens({ alRegistrarPedido, alCerrarSesion, alAbrirPedido }) {
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState(/** @type {Filtro} */ ('Activos'));
  const busquedaDiferida = useValorDiferido(busqueda);
  const dia = claveDelDia(new Date());

  const filtros = useMemo(() => filtrosDePestana(filtro, dia, busquedaDiferida), [filtro, dia, busquedaDiferida]);
  const consulta = usePedidos(filtros);
  const pedidos = consulta.datos?.datos ?? [];
  const total = consulta.datos?.paginacion.total ?? 0;
  const buscando = busquedaDiferida.trim() !== '';

  const encabezado = (
    <View>
      <Encabezado titulo="Pedidos" subtitulo="Tus pedidos organizados por entrega" alCerrarSesion={alCerrarSesion} />

      <Text style={styles.etiqueta}>Buscar por cliente, producto, sabor o código</Text>
      <InputTexto
        placeholder="María, chocolate o DJ-1001"
        valor={busqueda}
        alCambiar={setBusqueda}
        etiquetaAccesible="Buscar pedidos por cliente, producto, sabor o código"
      />

      <View style={styles.filtros} accessibilityRole="tablist">
        {FILTROS.map((nombre) => (
          <Pressable
            key={nombre}
            style={[styles.filtro, filtro === nombre && styles.filtroActivo]}
            onPress={() => setFiltro(nombre)}
            accessibilityRole="tab"
            accessibilityState={{ selected: filtro === nombre }}
          >
            <Text style={[styles.filtroTexto, filtro === nombre && styles.filtroTextoActivo]}>{nombre}</Text>
          </Pressable>
        ))}
      </View>

      <BotonPrincipal texto="+ Registrar pedido" estilo={styles.boton} alPresionar={alRegistrarPedido} />

      {consulta.datos ? (
        <Text style={styles.conteo}>
          {textoConteo(filtro, total)}
          {total > pedidos.length ? `. Se muestran ${pedidos.length}; usa el buscador para encontrar otros.` : ''}
        </Text>
      ) : null}

      <EstadoLista
        consulta={consulta}
        textoCargando="Cargando pedidos…"
        textoVacio={buscando ? 'Ningún pedido coincide con la búsqueda.' : VACIO[filtro]}
      />
    </View>
  );

  return (
    <FlatList
      style={styles.pantalla}
      contentContainerStyle={styles.contenido}
      data={pedidos}
      keyExtractor={(pedido) => String(pedido.id)}
      renderItem={({ item }) => <TarjetaPedido pedido={item} alPresionar={alAbrirPedido} />}
      ListHeaderComponent={encabezado}
      keyboardShouldPersistTaps="handled"
      refreshing={consulta.actualizando}
      onRefresh={consulta.reintentar}
    />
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
  etiqueta: {
    fontSize: 15,
    fontWeight: '600',
    color: '#3B2A25',
    marginBottom: 8,
  },
  filtros: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  filtro: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8D9D3',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginRight: 8,
  },
  filtroActivo: {
    backgroundColor: '#F7E5E9',
    borderColor: '#8E3B4D',
  },
  filtroTexto: {
    fontSize: 15,
    color: '#3B2A25',
  },
  filtroTextoActivo: {
    color: '#8E3B4D',
    fontWeight: 'bold',
  },
  boton: {
    marginBottom: 12,
  },
  conteo: {
    fontSize: 13,
    color: '#7A6A64',
    marginBottom: 12,
  },
});
