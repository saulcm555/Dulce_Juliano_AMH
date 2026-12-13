import { StyleSheet, Text, View } from 'react-native';
import { useFeriados } from '../hooks/useFeriados';
import { colores, espacio, radio, tipografia } from '../tema';
import { claveDelDia } from '../utils/formato';
import { contenidoFeriado } from '../utils/feriados';
import EstadoLista from './EstadoLista';

/**
 * @param {{ fecha: Date | null, soloCoincidencias?: boolean }} props Con `soloCoincidencias` no
 * muestra nada salvo que la fecha caiga en feriado.
 */
export default function AvisoFeriado({ fecha, soloCoincidencias = false }) {
  const valida = fecha instanceof Date && !Number.isNaN(fecha.getTime());
  const consulta = useFeriados(valida ? fecha.getFullYear() : null);
  if (!valida) return null;
  const coinciden = consulta.datos?.filter((feriado) => feriado.fecha === claveDelDia(fecha)) ?? [];
  if (soloCoincidencias && !coinciden.length) return null;
  return (
    <View style={styles.contenedor}>
      {consulta.estado === 'cargando' || consulta.estado === 'error' ? (
        <>
          <EstadoLista consulta={consulta} textoCargando="Comprobando feriados…" textoVacio="" />
          {consulta.error ? <Text style={styles.texto}>La fecha no pudo verificarse. Puedes guardar el pedido y confirmar la entrega con el cliente.</Text> : null}
        </>
      ) : coinciden.length ? (
        <View style={styles.aviso} accessibilityLiveRegion="polite">
          <Text style={styles.titulo}>La entrega coincide con un feriado nacional</Text>
          <Text style={styles.texto}>{coinciden.map((f) => contenidoFeriado(f.nombre).nombre).join(' · ')}. Acuerda la hora de retiro con el cliente antes de guardar.</Text>
        </View>
      ) : (
        <Text style={styles.texto} accessibilityLiveRegion="polite">No hay un feriado nacional registrado para esta fecha.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: espacio.s, paddingBottom: espacio.l },
  aviso: { backgroundColor: colores.avisoSuave, borderRadius: radio.m, padding: espacio.l, gap: espacio.xs },
  titulo: { ...tipografia.cuerpoFuerte, color: colores.aviso },
  texto: { ...tipografia.apoyo, color: colores.texto },
});
