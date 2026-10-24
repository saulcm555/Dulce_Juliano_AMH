import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { useFonts } from 'expo-font';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import BotonPrincipal from '../../components/BotonPrincipal';
import Encabezado from '../../components/Encabezado';
import InputTexto from '../../components/InputTexto';

const CLIENTES_DE_MUESTRA = [
  {
    id: 'cliente-1',
    nombreCompleto: 'María Zambrano',
    telefono: '0990000214',
    telefonoVisible: '09 · · · · 214',
    detalle: '1 pedido activo',
    mostrarFlecha: true,
  },
  {
    id: 'cliente-2',
    nombreCompleto: 'Diana Vera',
    telefono: '0990000632',
    telefonoVisible: '09 · · · · 632',
    detalle: '1 pedido activo',
    mostrarFlecha: false,
  },
  {
    id: 'cliente-3',
    nombreCompleto: 'José Cedeño',
    telefono: '0990000845',
    telefonoVisible: '09 · · · · 845',
    detalle: 'último pedido: 10 oct',
    mostrarFlecha: false,
  },
];

/** @param {string} texto */
function normalizar(texto) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}

export default function ClientesScreen() {
  const [busqueda, setBusqueda] = useState('');
  const [fuentesCargadas, errorFuente] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });

  const texto = normalizar(busqueda);
  const digitos = busqueda.replace(/\D/g, '');
  const clientesVisibles = CLIENTES_DE_MUESTRA.filter(
    (cliente) =>
      normalizar(cliente.nombreCompleto).includes(texto) ||
      (digitos.length > 0 && cliente.telefono.includes(digitos))
  );

  if (!fuentesCargadas && !errorFuente) {
    return (
      <View style={styles.carga}>
        <ActivityIndicator color="#933F57" accessibilityLabel="Cargando clientes" />
      </View>
    );
  }

  return (
    <View style={styles.pantalla}>
      <Encabezado titulo="Clientes" subtitulo="Encuentra a quien hizo el encargo" compacto />

      <ScrollView
        style={styles.lista}
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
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

        <Text style={styles.tituloSeccion}>Clientes recientes</Text>

        <View style={styles.clientes}>
          {clientesVisibles.map((cliente) => (
            <View key={cliente.id} style={styles.tarjeta}>
              <View style={styles.textosCliente}>
                <Text style={styles.nombre}>{cliente.nombreCompleto}</Text>
                <Text style={styles.detalle}>
                  {cliente.telefonoVisible} · {cliente.detalle}
                </Text>
              </View>
              {cliente.mostrarFlecha ? (
                <Ionicons name="chevron-forward" size={20} color="#38271F" />
              ) : null}
            </View>
          ))}

          {clientesVisibles.length === 0 ? (
            <View style={styles.tarjeta}>
              <View style={styles.textosCliente}>
                <Text style={styles.nombre}>No se encontraron clientes</Text>
                <Text style={styles.detalle}>Prueba con otro nombre o número de teléfono.</Text>
              </View>
            </View>
          ) : null}
        </View>

        <View style={styles.aviso}>
          <Ionicons name="sync-outline" size={24} color="#38271F" />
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
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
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
  clientes: {
    gap: 16,
  },
  tarjeta: {
    minHeight: 80,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6DDD2',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  textosCliente: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  nombre: {
    fontFamily: 'Manrope_600SemiBold',
    fontSize: 14,
    lineHeight: 22,
    color: '#38271F',
  },
  detalle: {
    fontFamily: 'Manrope_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: '#7C6B60',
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
