import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import Campo from '../../components/Campo';
import Encabezado from '../../components/Encabezado';
import EstadoLista from '../../components/EstadoLista';
import TarjetaCliente from '../../components/TarjetaCliente';
import { useClientes } from '../../hooks/useDatosNegocio';
import { useValorDiferido } from '../../hooks/useValorDiferido';
import { colores, contenidoPantalla, espacio, tipografia } from '../../tema';
import { contar, enmascararTelefono, textoActividadCliente } from '../../utils/formato';

/** Máximo que acepta la API por página. */
const LIMITE = 100;

/** @param {{ alCerrarSesion: () => void }} props */
export default function ClientesScreen({ alCerrarSesion }) {
  const [busqueda, setBusqueda] = useState('');
  const busquedaDiferida = useValorDiferido(busqueda.trim());
  const filtros = useMemo(() => ({ busqueda: busquedaDiferida || undefined, limite: LIMITE }), [busquedaDiferida]);
  const consulta = useClientes(filtros);
  const clientes = consulta.datos?.datos ?? [];
  const total = consulta.datos?.paginacion.total ?? 0;

  const encabezado = (
    <View style={styles.encabezado}>
      <Encabezado titulo="Clientes" alCerrarSesion={alCerrarSesion} />

      <Campo
        etiqueta="Buscar por nombre o teléfono"
        placeholder="María, 09..."
        valor={busqueda}
        alCambiar={setBusqueda}
        etiquetaAccesible="Buscar clientes por nombre o teléfono"
      />

      {consulta.datos ? (
        <Text style={styles.conteo} accessibilityLiveRegion="polite">
          {busquedaDiferida ? 'Resultados · ' : ''}{contar(total, 'cliente', 'clientes')}
          {total > clientes.length
            ? `. Se muestran ${clientes.length} en orden alfabético; usa el buscador para encontrar otros.`
            : ''}
        </Text>
      ) : null}

      <EstadoLista
        consulta={consulta}
        textoCargando="Cargando clientes…"
        textoVacio={busquedaDiferida
          ? 'No se encontraron clientes. Prueba con otro nombre o número de teléfono.'
          : 'Todavía no hay clientes. Se agregan al registrar su primer pedido.'}
      />
    </View>
  );

  return (
    <FlatList
      style={styles.pantalla}
      contentContainerStyle={styles.contenido}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      data={clientes}
      keyExtractor={(cliente) => String(cliente.id)}
      renderItem={({ item }) => (
        <TarjetaCliente
          nombre={item.nombreCompleto}
          telefono={enmascararTelefono(item.telefono)}
          detalle={textoActividadCliente(item)}
          ubicacion={item.ubicacion}
          descripcion={item.notas}
        />
      )}
      ListHeaderComponent={encabezado}
      refreshing={consulta.actualizando}
      onRefresh={consulta.reintentar}
    />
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
    paddingBottom: espacio.m,
  },
  conteo: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
});
