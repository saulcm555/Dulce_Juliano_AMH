import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { useFonts } from 'expo-font';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BotonPrincipal from '../../components/BotonPrincipal';
import Encabezado from '../../components/Encabezado';
import EstadoLista from '../../components/EstadoLista';
import InputTexto from '../../components/InputTexto';
import TarjetaCliente from '../../components/TarjetaCliente';
import { useClientes } from '../../hooks/useDatosNegocio';
import { useValorDiferido } from '../../hooks/useValorDiferido';
import { contar, enmascararTelefono, textoActividadCliente } from '../../utils/formato';

/** Máximo que acepta la API por página. */
const LIMITE = 100;

/** @param {{ alCerrarSesion: () => void, alRegistrarPedido?: () => void }} props */
export default function ClientesScreen({ alCerrarSesion, alRegistrarPedido }) {
  const [busqueda, setBusqueda] = useState('');
  const busquedaDiferida = useValorDiferido(busqueda.trim());
  const filtros = useMemo(() => ({ busqueda: busquedaDiferida || undefined, limite: LIMITE }), [busquedaDiferida]);
  const consulta = useClientes(filtros);
  const clientes = consulta.datos?.datos ?? [];
  const total = consulta.datos?.paginacion.total ?? 0;
  const [fuentesCargadas, errorFuente] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });

  if (!fuentesCargadas && !errorFuente) {
    return (
      <View style={styles.carga}>
        <ActivityIndicator color="#933F57" accessibilityLabel="Cargando clientes" />
      </View>
    );
  }

  const encabezadoLista = (
    <View style={styles.bloque}>
      <View>
        <Text style={styles.etiqueta}>Buscar por nombre o teléfono</Text>
        <InputTexto
          placeholder="María, 09..."
          valor={busqueda}
          alCambiar={setBusqueda}
          estilo={styles.buscador}
          etiquetaAccesible="Buscar clientes por nombre o teléfono"
        />
      </View>

      <Text accessibilityRole="header" style={styles.tituloSeccion}>
        {busquedaDiferida ? 'Resultados' : 'Clientes'}
        {consulta.datos ? ` · ${contar(total, 'cliente', 'clientes')}` : ''}
      </Text>
      {total > clientes.length ? (
        <Text style={styles.nota}>Se muestran {clientes.length} en orden alfabético; usa el buscador para encontrar otros.</Text>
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

  const pieLista = (
    <View style={styles.bloque}>
      <View style={styles.aviso}>
        <Ionicons name="sync-outline" size={24} color="#38271F" accessible={false} aria-hidden />
        <View style={styles.textosAviso}>
          <Text style={styles.tituloAviso}>Un cliente, todos sus pedidos</Text>
          <Text style={styles.descripcionAviso}>
            Recupera su ficha antes de volver a escribir sus datos.
          </Text>
        </View>
      </View>

      <BotonPrincipal
        texto="Registrar un encargo"
        estilo={styles.boton}
        estiloTexto={styles.textoBoton}
        alPresionar={alRegistrarPedido}
      />
    </View>
  );

  return (
    <SafeAreaView
      edges={{ top: 'maximum', left: 'additive', right: 'additive' }}
      style={styles.pantalla}
    >
      <Encabezado
        titulo="Clientes"
        subtitulo="Encuentra a quien hizo el encargo"
        compacto
        alCerrarSesion={alCerrarSesion}
      />

      <FlatList
        style={styles.lista}
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        data={clientes}
        keyExtractor={(cliente) => String(cliente.id)}
        renderItem={({ item }) => (
          <TarjetaCliente
            nombre={item.nombreCompleto}
            telefono={enmascararTelefono(item.telefono)}
            detalle={textoActividadCliente(item)}
          />
        )}
        ListHeaderComponent={encabezadoLista}
        ListFooterComponent={pieLista}
        refreshing={consulta.actualizando}
        onRefresh={consulta.reintentar}
      />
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
  etiqueta: {
    fontFamily: 'Manrope_500Medium',
    fontSize: 14,
    lineHeight: 22,
    color: '#38271F',
    marginBottom: 8,
  },
  buscador: {
    minHeight: 52,
    marginBottom: 0,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderColor: '#E6DDD2',
    fontFamily: 'Manrope_400Regular',
    fontSize: 14,
    lineHeight: 22,
    color: '#38271F',
  },
  tituloSeccion: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 18,
    lineHeight: 26,
    color: '#38271F',
  },
  nota: {
    fontSize: 13,
    color: '#6F625A',
  },
  bloque: {
    gap: 16,
  },
  aviso: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F7F0E8',
  },
  textosAviso: {
    flex: 1,
    gap: 4,
  },
  tituloAviso: {
    fontFamily: 'Manrope_500Medium',
    fontSize: 13,
    lineHeight: 20,
    color: '#38271F',
  },
  descripcionAviso: {
    fontFamily: 'Manrope_400Regular',
    fontSize: 13,
    lineHeight: 20,
    color: '#7C6B60',
  },
  boton: {
    minHeight: 52,
    borderRadius: 12,
    paddingVertical: 14,
    backgroundColor: '#933F57',
  },
  textoBoton: {
    fontFamily: 'Manrope_600SemiBold',
    fontWeight: 'normal',
    fontSize: 14,
    lineHeight: 22,
  },
});
