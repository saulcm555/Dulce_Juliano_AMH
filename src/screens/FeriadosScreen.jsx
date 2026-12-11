import { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Boton from '../components/Boton';
import EstadoLista from '../components/EstadoLista';
import Pestanas from '../components/Pestanas';
import { useFeriados } from '../hooks/useFeriados';
import { colores, contenidoPantalla, espacio, radio, tipografia } from '../tema';
import { claveDelDia, conMayuscula, fechaDeClave, formatoDia, nombreMes } from '../utils/formato';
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
          <Text style={styles.fecha}>{conMayuscula(formatoDia(fechaDeClave(feriado.fecha)))}</Text>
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
          <Pestanas
            opciones={[anioActual, anioActual + 1].map((valor) => ({ valor, etiqueta: `Feriados de ${valor}` }))}
            elegida={anio}
            alElegir={elegirAnio}
            etiqueta="Año del calendario"
          />
          <Boton
            texto="Actualizar"
            etiqueta="Actualizar feriados"
            variante="texto"
            icono="refresh"
            deshabilitado={consulta.estado === 'cargando'}
            alPresionar={consulta.reintentar}
          />
        </View>
        <EstadoLista consulta={{ ...consulta, estado }} textoCargando="Buscando las próximas fechas…"
          textoVacio={anio === anioActual ? 'Ya no quedan feriados este año. Consulta el siguiente para preparar tus próximas entregas.' : 'Todavía no hay feriados disponibles para este año. Vuelve a consultar más adelante.'} />
        </>}
        ListFooterComponent={<>
        {visibles.length ? <Text style={styles.cuenta} accessibilityLiveRegion="polite">Mostrando {visibles.length} de {proximos.length} próximas fechas</Text> : null}
        {proximos.length > visibles.length ? (
          <Boton variante="secundario" texto={`Ver ${Math.min(POR_GRUPO, proximos.length - visibles.length)} fechas más`}
            alPresionar={() => setCantidad((actual) => actual + POR_GRUPO)} />
        ) : null}
        {visibles.length ? <Text style={styles.nota}>Feriados nacionales. Confirma también los días de cierre de tu localidad.</Text> : null}
        </>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { ...contenidoPantalla, paddingVertical: espacio.l },
  introduccion: { gap: espacio.s, marginBottom: espacio.xl },
  titulo: { ...tipografia.titular, color: colores.texto },
  texto: { ...tipografia.cuerpo, color: colores.textoSuave },
  herramientas: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: espacio.m },
  mes: { ...tipografia.seccion, color: colores.acento, marginTop: espacio.xl, marginBottom: espacio.s },
  feriado: { paddingVertical: espacio.l, borderTopWidth: 1, borderTopColor: colores.borde, gap: espacio.xs },
  proximo: { backgroundColor: colores.acentoSuave, borderRadius: radio.l, borderTopWidth: 0, padding: espacio.l },
  filaFecha: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: espacio.s },
  fecha: { ...tipografia.apoyoFuerte, color: colores.textoSuave },
  cuando: { ...tipografia.apoyoFuerte, color: colores.acento },
  nombre: { ...tipografia.seccion, color: colores.texto },
  consejo: { ...tipografia.cuerpo, color: colores.texto },
  cuenta: { ...tipografia.apoyo, color: colores.textoSuave, textAlign: 'center', marginVertical: espacio.l },
  nota: { ...tipografia.apoyo, color: colores.textoSuave, marginTop: espacio.l },
});
