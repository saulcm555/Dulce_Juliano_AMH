import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import BotonPrincipal from '../../components/BotonPrincipal';
import Encabezado from '../../components/Encabezado';
import TarjetaPedido from '../../components/TarjetaPedido';
import Titulo from '../../components/Titulo';

const PROXIMO_PEDIDO = {
  id: 'DJ-1048',
  hora: '14:00 · Hoy',
  cliente: 'María Zambrano',
  producto: 'Pastel · Chocolate · 20 porciones',
  detalle: 'Crema rosa; "Feliz cumple, Ana"',
  estado: 'Pendiente',
  saldo: 'Saldo $15,00',
  registro: 'Registró Enny · WhatsApp',
};

/**
 * @param {{
 *   nombre: string,
 *   irAPedidos: () => void,
 *   alRegistrarPedido: () => void,
 *   alCerrarSesion: () => void,
 * }} props
 */
export default function InicioScreens({ nombre, irAPedidos, alRegistrarPedido, alCerrarSesion }) {
  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido}>
      <Encabezado titulo="Dulce Juliano" subtitulo="Trabajo en familia" alCerrarSesion={alCerrarSesion} />
      <Titulo texto={`Buen día, ${nombre}`} subtitulo="Tu espacio de trabajo" />

      <View style={styles.resumen}>
        <View style={styles.resumenItem}>
          <Text style={styles.resumenEtiqueta}>Entregas hoy</Text>
          <Text style={styles.resumenNumero}>3</Text>
        </View>
        <View style={styles.resumenItem}>
          <Text style={styles.resumenEtiqueta}>Aún por elaborar</Text>
          <Text style={[styles.resumenNumero, styles.numeroVino]}>2</Text>
        </View>
      </View>

      <BotonPrincipal
        texto="+ Registrar pedido"
        estilo={styles.boton}
        alPresionar={alRegistrarPedido}
      />

      <View style={styles.filaTitulo}>
        <Text style={styles.subtitulo}>Próxima entrega</Text>
        <Pressable onPress={irAPedidos}>
          <Text style={styles.enlace}>Ver pedidos</Text>
        </Pressable>
      </View>
      <TarjetaPedido pedido={PROXIMO_PEDIDO} />

      <Pressable style={styles.siguiente}>
        <View style={styles.siguienteTextos}>
          <Text style={styles.siguienteTitulo}>Después · 17:00</Text>
          <Text style={styles.siguienteDetalle}>Bocaditos salados · 60 unidades</Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color="#3B2A25" />
      </Pressable>

      <Link href="/publicaciones" asChild>
        <Pressable style={styles.siguiente} accessibilityRole="link" accessibilityLabel="Guía de pedidos">
          <View style={styles.siguienteTextos}>
            <Text style={styles.siguienteTitulo}>Guía de pedidos</Text>
            <Text style={styles.siguienteDetalle}>Consejos para preparar y entregar cada encargo</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color="#3B2A25" />
        </Pressable>
      </Link>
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
  resumen: {
    flexDirection: 'row',
    backgroundColor: '#F7E5E9',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  resumenItem: {
    flex: 1,
  },
  resumenEtiqueta: {
    fontSize: 13,
    color: '#3B2A25',
  },
  resumenNumero: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#3B2A25',
    marginTop: 4,
  },
  numeroVino: {
    color: '#8E3B4D',
  },
  boton: {
    marginBottom: 24,
  },
  filaTitulo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  subtitulo: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#3B2A25',
  },
  enlace: {
    fontSize: 14,
    color: '#8E3B4D',
  },
  siguiente: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  siguienteTextos: {
    flex: 1,
  },
  siguienteTitulo: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#3B2A25',
  },
  siguienteDetalle: {
    fontSize: 14,
    color: '#7A6A64',
    marginTop: 4,
  },
  sincronizado: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sincronizadoTexto: {
    fontSize: 13,
    color: '#2E6B3F',
    marginLeft: 10,
  },
});
