import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ENDPOINT = 'https://jsonplaceholder.typicode.com/posts?_limit=5';

/** @typedef {{ id: number, title: string, body: string }} Publicacion */

export default function PublicacionesAPI() {
  const [publicaciones, setPublicaciones] = useState(/** @type {Publicacion[]} */ ([]));
  const [estado, setEstado] = useState('cargando');

  useEffect(() => {
    const controlador = new AbortController();

    async function consultar() {
      try {
        const respuesta = await fetch(ENDPOINT, { signal: controlador.signal, cache: 'no-store' });
        if (!respuesta.ok) throw new Error('Error de consulta');
        const datos = await respuesta.json();
        if (!controlador.signal.aborted) {
          setPublicaciones(datos);
          setEstado('listo');
        }
      } catch {
        if (!controlador.signal.aborted) setEstado('error');
      }
    }

    consultar();
    return () => controlador.abort();
  }, []);

  return (
    <SafeAreaView style={styles.pantalla} edges={['left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.contenido}>
        <Text style={styles.fuente}>Publicaciones de práctica de JSONPlaceholder</Text>
        {estado === 'cargando' && (
          <View style={styles.carga}>
            <ActivityIndicator color="#8E3B4D" />
            <Text accessibilityLiveRegion="polite" style={styles.cuerpo}>Cargando publicaciones…</Text>
          </View>
        )}
        {estado === 'error' && (
          <Text accessibilityRole="alert" style={styles.error}>No se pudieron cargar las publicaciones.</Text>
        )}
        {estado === 'listo' && publicaciones.map((publicacion) => (
          <View key={publicacion.id} style={styles.tarjeta}>
            <Text accessibilityRole="header" style={styles.titulo}>{publicacion.title}</Text>
            <Text style={styles.cuerpo}>{publicacion.body}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: '#FDF8F5' },
  contenido: { padding: 16, gap: 12 },
  fuente: { fontSize: 15, color: '#7A6A64' },
  carga: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tarjeta: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8D9D3',
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  titulo: { fontSize: 17, fontWeight: 'bold', color: '#3B2A25' },
  cuerpo: { fontSize: 15, lineHeight: 22, color: '#51423D' },
  error: { fontSize: 15, color: '#9D2435' },
});
