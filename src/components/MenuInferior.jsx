import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const OPCIONES = [
  { nombre: 'Hoy', icono: 'home-outline' },
  { nombre: 'Pedidos', icono: 'clipboard-outline' },
  { nombre: 'Clientes', icono: 'people-outline' },
  { nombre: 'Finanzas', icono: 'bar-chart-outline' },
];

export default function MenuInferior({ pantallaActual, setPantallaActual }) {
  return (
    <View style={styles.menu}>
      {OPCIONES.map((opcion) => {
        const activo = pantallaActual === opcion.nombre;
        const color = activo ? '#8E3B4D' : '#3B2A25';

        return (
          <Pressable
            key={opcion.nombre}
            style={[styles.boton, activo && styles.botonActivo]}
            onPress={() => setPantallaActual(opcion.nombre)}
          >
            <Ionicons name={opcion.icono} size={24} color={color} />
            <Text style={[styles.texto, { color }]}>{opcion.nombre}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  menu: {
    flexDirection: 'row',
    backgroundColor: '#FDF8F5',
    borderTopWidth: 1,
    borderTopColor: '#E8D9D3',
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  boton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 14,
  },
  botonActivo: {
    backgroundColor: '#F7E5E9',
  },
  texto: {
    fontSize: 12,
    marginTop: 2,
  },
});
