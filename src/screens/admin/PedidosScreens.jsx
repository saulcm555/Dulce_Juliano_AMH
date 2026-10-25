import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import BotonPrincipal from '../../components/BotonPrincipal';
import Encabezado from '../../components/Encabezado';
import InputTexto from '../../components/InputTexto';
import TarjetaPedido from '../../components/TarjetaPedido';

const FILTROS = ['Activos', 'Hoy', 'Historial'];

const PEDIDOS = [
  {
    id: 'DJ-1048',
    hora: '14:00 · Hoy',
    cliente: 'María Zambrano',
    producto: 'Pastel · Chocolate · 20 porciones',
    detalle: 'Crema rosa; "Feliz cumple, Ana"',
    estado: 'Pendiente',
    saldo: 'Saldo $15,00',
    registro: 'Registró Enny · WhatsApp',
  },
  {
    id: 'DJ-1046',
    hora: '17:00 · Hoy',
    cliente: 'Diana Vera',
    producto: 'Bocaditos · Salados · 60 unidades',
    detalle: '30 empanaditas + 30 mini sánduches',
    estado: 'Listo',
    saldo: 'Pagado',
    registro: 'Registró Enny · Teléfono',
  },
];

/** @param {{ alRegistrarPedido: () => void, alCerrarSesion: () => void }} props */
export default function PedidosScreens({ alRegistrarPedido, alCerrarSesion }) {
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('Activos');

  const texto = busqueda.trim().toLowerCase();
  const visibles = PEDIDOS.filter(
    (p) => p.cliente.toLowerCase().includes(texto) || p.id.toLowerCase().includes(texto)
  );

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido}>
      <Encabezado
        titulo="Pedidos"
        subtitulo="Una lista para toda la familia"
        alCerrarSesion={alCerrarSesion}
      />

      <Text style={styles.etiqueta}>Buscar por cliente, teléfono o código</Text>
      <InputTexto placeholder="Nombre, teléfono o DJ-..." valor={busqueda} alCambiar={setBusqueda} />

      <View style={styles.filtros}>
        {FILTROS.map((nombre) => (
          <Pressable
            key={nombre}
            style={[styles.filtro, filtro === nombre && styles.filtroActivo]}
            onPress={() => setFiltro(nombre)}
          >
            <Text style={[styles.filtroTexto, filtro === nombre && styles.filtroTextoActivo]}>
              {nombre}
            </Text>
          </Pressable>
        ))}
      </View>

      <BotonPrincipal
        texto="+ Registrar pedido"
        estilo={styles.boton}
        alPresionar={alRegistrarPedido}
      />

      <Text style={styles.conteo}>{visibles.length} pedidos activos · ordenados por entrega</Text>

      {visibles.map((pedido) => (
        <TarjetaPedido key={pedido.id} pedido={pedido} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: '#FDF8F5',
  },
  contenido: {
    padding: 16,
  },
  etiqueta: {
    fontSize: 15,
    fontWeight: '600',
    color: '#3B2A25',
    marginBottom: 8,
  },
  filtros: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  filtro: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8D9D3',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginRight: 8,
  },
  filtroActivo: {
    backgroundColor: '#F7E5E9',
    borderColor: '#8E3B4D',
  },
  filtroTexto: {
    fontSize: 15,
    color: '#3B2A25',
  },
  filtroTextoActivo: {
    color: '#8E3B4D',
    fontWeight: 'bold',
  },
  boton: {
    marginBottom: 12,
  },
  conteo: {
    fontSize: 13,
    color: '#7A6A64',
    marginBottom: 12,
  },
});
