import { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BotonPrincipal from '../components/BotonPrincipal';
import EstadoLista from '../components/EstadoLista';
import { useFeriados } from '../hooks/useFeriados';
import { claveDelDia, fechaDeClave, formatoDia, nombreMes } from '../utils/formato';
import { contenidoFeriado, tiempoHastaFeriado } from '../utils/feriados';

const POR_GRUPO = 3;

const FilaFeriado = memo(function FilaFeriado(
  /** @type {{ feriado: import('../servicios/feriados').Feriado, hoy: string, primero: boolean, primeroDelMes: boolean }} */
  { feriado, hoy, primero, primeroDelMes }
) {
  const contenido = contenidoFeriado(feriado.nombre);
  const mes = feriado.fecha.slice(0, 7);
  return (
    <View>
      {primeroDelMes ? <Text accessibilityRole="header" style={styles.mes}>{nombreMes(mes)}</Text> : null}
      <View style={[styles.feriado, primero && styles.proximo]}>
        <View style={styles.filaFecha}>
          <Text style={styles.fecha}>{formatoDia(fechaDeClave(feriado.fecha))}</Text>
          <Text style={styles.cuando}>{tiempoHastaFeriado(feriado.fecha, hoy)}</Text>
        </View>
        <Text accessibilityRole="header" style={styles.nombre}>{contenido.nombre}</Text>
        <Text style={styles.consejo}>{contenido.consejo}</Text>
      </View>
    </View>
  );
});

export default function FeriadosScreen() {
  const hoy = claveDelDia(new Date());
  const anioActual = Number(hoy.slice(0, 4));
  const [anio, setAnio] = useState(anioActual);
  const [cantidad, setCantidad] = useState(POR_GRUPO);
  const consulta = useFeriados(anio);
  const proximos = useMemo(() => consulta.datos?.filter((f) => f.fecha >= hoy) ?? [], [consulta.datos, hoy]);
  const visibles = proximos.slice(0, cantidad);
  const estado = consulta.datos !== null && !proximos.length ? 'vacio' : consulta.estado;

  const renderItem = useCallback(({ item, index }) => (
    <FilaFeriado feriado={item} hoy={hoy} primero={index === 0}
      primeroDelMes={index === 0 || proximos[index - 1].fecha.slice(0, 7) !== item.fecha.slice(0, 7)} />
  ), [hoy, proximos]);

  function elegirAnio(siguiente) {
    setCantidad(POR_GRUPO);
    setAnio(siguiente);
  }

  return (
    <SafeAreaView style={styles.pantalla} edges={['left', 'right', 'bottom']}>
      <FlatList contentContainerStyle={styles.contenido}
        data={visibles}
        renderItem={renderItem}
        keyExtractor={(feriado) => `${feriado.fecha}:${feriado.nombre}`}
        ListHeaderComponent={<>
        <View style={styles.introduccion}>
          <Text style={styles.titulo} accessibilityRole="header">Planifica tus entregas</Text>
          <Text style={styles.texto}>Anticípate a los feriados y acuerda los retiros con tus clientes.</Text>
        </View>
        <View style={styles.herramientas}>
          <View style={styles.anios} accessibilityRole="tablist" accessibilityLabel="Año del calendario">
            {[anioActual, anioActual + 1].map((valor) => (
              <Pressable key={valor} accessibilityRole="tab" accessibilityLabel={`Feriados de ${valor}`}
                accessibilityState={{ selected: anio === valor }} onPress={() => elegirAnio(valor)}
                style={[styles.opcionAnio, anio === valor && styles.anioElegido]}>
                <Text style={[styles.textoAnio, anio === valor && styles.textoAnioElegido]}>{valor}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Actualizar feriados"
            accessibilityState={{ disabled: consulta.estado === 'cargando' }} disabled={consulta.estado === 'cargando'}
            onPress={consulta.reintentar} style={styles.actualizar}>
            <Text style={[styles.enlace, consulta.estado === 'cargando' && styles.atenuado]}>Actualizar</Text>
          </Pressable>
        </View>
        <EstadoLista consulta={{ ...consulta, estado }} textoCargando="Buscando las próximas fechas…"
          textoVacio={anio === anioActual ? 'Ya no quedan feriados este año. Consulta el siguiente para preparar tus próximas entregas.' : 'Todavía no hay feriados disponibles para este año. Vuelve a consultar más adelante.'} />
        </>}
        ListFooterComponent={<>
        {visibles.length ? <Text style={styles.cuenta} accessibilityLiveRegion="polite">Mostrando {visibles.length} de {proximos.length} próximas fechas</Text> : null}
        {proximos.length > visibles.length ? (
          <BotonPrincipal texto={`Ver ${Math.min(POR_GRUPO, proximos.length - visibles.length)} fechas más`}
            alPresionar={() => setCantidad((actual) => actual + POR_GRUPO)} />
        ) : null}
        {visibles.length ? <Text style={styles.nota}>Feriados nacionales. Confirma también los días de cierre de tu localidad.</Text> : null}
        </>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: '#FDF8F5' },
  contenido: { padding: 20, paddingBottom: 32 },
  introduccion: { gap: 8, marginBottom: 20 },
  titulo: { fontSize: 25, fontWeight: 'bold', color: '#3B2A25' },
  texto: { fontSize: 15, lineHeight: 23, color: '#51423D' },
  herramientas: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  anios: { flexDirection: 'row', borderRadius: 12, backgroundColor: '#F0E4E0', padding: 4 },
  opcionAnio: { minHeight: 44, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  anioElegido: { backgroundColor: '#8E3B4D' },
  textoAnio: { fontSize: 15, fontWeight: '600', color: '#51423D' },
  textoAnioElegido: { color: '#FFFFFF' },
  actualizar: { minHeight: 48, paddingHorizontal: 8, justifyContent: 'center' },
  enlace: { fontSize: 14, fontWeight: '600', color: '#8E3B4D' },
  atenuado: { color: '#77696C' },
  mes: { fontSize: 17, fontWeight: '600', color: '#3B2A25', marginTop: 28, marginBottom: 12 },
  feriado: { paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: '#E8D9D3', gap: 8 },
  proximo: { backgroundColor: '#F7E5E9', borderRadius: 14, borderBottomWidth: 0, padding: 16 },
  filaFecha: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  fecha: { fontSize: 14, fontWeight: '600', color: '#51423D' },
  cuando: { fontSize: 13, color: '#8E3B4D', fontWeight: '600' },
  nombre: { fontSize: 20, fontWeight: 'bold', color: '#3B2A25' },
  consejo: { fontSize: 15, lineHeight: 23, color: '#51423D' },
  cuenta: { fontSize: 13, color: '#7A6A64', textAlign: 'center', marginTop: 22, marginBottom: 14 },
  nota: { fontSize: 13, lineHeight: 20, color: '#7A6A64', marginTop: 20 },
});
