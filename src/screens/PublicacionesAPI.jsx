import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BotonPrincipal from '../components/BotonPrincipal';

const ENDPOINT = 'https://jsonplaceholder.typicode.com/posts?_limit=5';

/** @type {Record<number, { titulo: string, detalle: string }>} */
const GUIA_POR_ID = {
  1: {
    titulo: '¿Para cuántas personas es el pastel?',
    detalle: 'Al tomar el pedido, anota las porciones, el sabor del bizcocho y el relleno que eligió el cliente.',
  },
  2: {
    titulo: 'Guarda la referencia del diseño',
    detalle: 'Adjunta la foto que te envió el cliente y copia la dedicatoria tal como quiere verla en el pastel.',
  },
  3: {
    titulo: 'Cuenta los bocaditos por variedad',
    detalle: 'Si el encargo combina empanaditas y mini sánduches, apunta cuántos van de cada uno. Revisa que la suma coincida con el total.',
  },
  4: {
    titulo: 'Revisa el anticipo y el saldo',
    detalle: 'Antes de entregar, compara el precio acordado con el anticipo y su comprobante. Así sabrás cuánto queda por cobrar.',
  },
  5: {
    titulo: 'Confirma quién recibe el pedido',
    detalle: 'Acuerda la hora con el cliente. Si retira otra persona, anota su nombre. Si es a domicilio, confirma la dirección.',
  },
};

/** @typedef {{ id: number, title: string, body: string }} Publicacion */

export default function PublicacionesAPI() {
  const [publicaciones, setPublicaciones] = useState(/** @type {Publicacion[]} */ ([]));
  const [estado, setEstado] = useState('cargando');
  const [intento, setIntento] = useState(0);
  const [verOriginales, setVerOriginales] = useState(false);

  function volverAConsultar() {
    setEstado('cargando');
    setIntento((anterior) => anterior + 1);
  }

  useEffect(() => {
    const controlador = new AbortController();

    async function consultar() {
      try {
        const respuesta = await fetch(ENDPOINT, { signal: controlador.signal, cache: 'no-store' });
        if (!respuesta.ok) throw new Error('Error de consulta');
        const datos = await respuesta.json();
        if (!Array.isArray(datos) || !datos.every((p) =>
          Number.isInteger(p?.id) && typeof p.title === 'string' && typeof p.body === 'string'
        )) throw new Error('Publicaciones inesperadas');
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
  }, [intento]);

  return (
    <SafeAreaView style={styles.pantalla} edges={['left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.contenido}>
        <Text style={styles.fuente}>
          {verOriginales ? 'Publicaciones originales de JSONPlaceholder' : 'Consejos de Dulce Juliano para atender cada encargo.'}
        </Text>
        <BotonPrincipal
          texto="Volver a consultar"
          alPresionar={estado === 'cargando' ? undefined : volverAConsultar}
          estilo={estado === 'cargando' ? styles.botonEnEspera : undefined}
        />
        {estado === 'cargando' && (
          <View style={styles.carga}>
            <ActivityIndicator color="#8E3B4D" />
            <Text accessibilityLiveRegion="polite" style={styles.cuerpo}>Cargando la guía…</Text>
          </View>
        )}
        {estado === 'error' && (
          <Text accessibilityRole="alert" style={styles.error}>
            No se pudo cargar la guía. Comprueba tu conexión y vuelve a consultar.
          </Text>
        )}
        {estado === 'listo' && publicaciones.length === 0 && (
          <Text style={styles.cuerpo}>Aún no hay publicaciones para esta guía.</Text>
        )}
        {estado === 'listo' && publicaciones.map((publicacion) => {
          const consejo = GUIA_POR_ID[publicacion.id];
          return (
            <View key={publicacion.id} style={styles.tarjeta}>
              <Text accessibilityRole="header" style={styles.titulo}>
                {verOriginales || !consejo ? publicacion.title : consejo.titulo}
              </Text>
              <Text style={styles.cuerpo}>
                {verOriginales || !consejo ? publicacion.body : consejo.detalle}
              </Text>
            </View>
          );
        })}
        {estado === 'listo' && publicaciones.length > 0 && (
          <Pressable accessibilityRole="button" style={styles.alternar} onPress={() => setVerOriginales(!verOriginales)}>
            <Text style={styles.enlace}>
              {verOriginales ? 'Volver a los consejos' : 'Ver publicaciones originales'}
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: '#FDF8F5' },
  contenido: { padding: 16, gap: 12 },
  fuente: { fontSize: 15, color: '#7A6A64' },
  alternar: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  enlace: { fontSize: 15, fontWeight: '600', color: '#8E3B4D' },
  botonEnEspera: { backgroundColor: '#77696C' },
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
