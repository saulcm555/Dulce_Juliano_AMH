import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSolicitudes } from '../contexto/SolicitudesContext';

export default function ListaSolicitudes() {
  const { solicitudes, total, cargando, errorAlmacenamiento, eliminarSolicitud } = useSolicitudes();

  return (
    <View>
      <Text style={styles.total} accessibilityRole="header">
        Total de solicitudes: {total}
      </Text>

      {errorAlmacenamiento ? (
        <Text style={styles.error} accessibilityRole="alert">
          {errorAlmacenamiento}
        </Text>
      ) : null}

      {cargando && total === 0 ? (
        <Text style={styles.vacio}>Cargando solicitudes guardadas…</Text>
      ) : total === 0 ? (
        <Text style={styles.vacio}>Aún no hay solicitudes registradas.</Text>
      ) : (
        solicitudes.map((solicitud) => (
          <View key={solicitud.id} style={styles.tarjeta}>
            <View style={styles.textos}>
              <Text style={styles.cliente}>{solicitud.cliente}</Text>
              <Text style={styles.descripcion}>{solicitud.descripcion}</Text>
            </View>
            <Pressable
              onPress={() => eliminarSolicitud(solicitud.id)}
              accessibilityRole="button"
              accessibilityLabel={`Eliminar solicitud de ${solicitud.cliente}`}
              hitSlop={8}
              style={styles.eliminar}
            >
              <Ionicons name="trash-outline" size={22} color="#8E3B4D" />
            </Pressable>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  total: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3B2A25',
    marginBottom: 12,
  },
  error: {
    fontSize: 14,
    color: '#B3261E',
    marginBottom: 12,
  },
  vacio: {
    fontSize: 14,
    color: '#7A6A64',
  },
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8D9D3',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  textos: {
    flex: 1,
    minWidth: 0,
  },
  cliente: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3B2A25',
  },
  descripcion: {
    fontSize: 14,
    color: '#7A6A64',
    marginTop: 2,
  },
  eliminar: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
