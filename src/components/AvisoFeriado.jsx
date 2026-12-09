import { StyleSheet, Text, View } from 'react-native';
import { useFeriados } from '../hooks/useFeriados';
import { claveDelDia } from '../utils/formato';
import { contenidoFeriado } from '../utils/feriados';
import EstadoLista from './EstadoLista';

/** @param {{ fecha: Date | null }} props */
export default function AvisoFeriado({ fecha }) {
  const valida = fecha instanceof Date && !Number.isNaN(fecha.getTime());
  const consulta = useFeriados(valida ? fecha.getFullYear() : null);
  if (!valida) return null;
  const coinciden = consulta.datos?.filter((feriado) => feriado.fecha === claveDelDia(fecha)) ?? [];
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
  contenedor: { marginTop: 12 },
  aviso: { backgroundColor: '#FCEBCB', borderRadius: 12, padding: 12, gap: 6 },
  titulo: { fontSize: 15, fontWeight: '600', color: '#7A5A12' },
  texto: { fontSize: 14, lineHeight: 21, color: '#51423D' },
});
