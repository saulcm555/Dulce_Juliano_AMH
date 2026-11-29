import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { useFonts } from 'expo-font';
import { Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const OPCIONES = /** @type {const} */ ([
  { nombre: 'Hoy', icono: 'home-outline' },
  { nombre: 'Pedidos', icono: 'clipboard-outline' },
  { nombre: 'Clientes', icono: 'people-outline' },
  { nombre: 'Finanzas', icono: 'bar-chart-outline' },
  { nombre: 'Solicitudes', icono: 'document-text-outline' },
  { nombre: 'Notificaciones', icono: 'notifications-outline' },
]);

/**
 * @param {{
 *   pantallaActual: string,
 *   setPantallaActual: (pantalla: string) => void,
 *   compacto?: boolean,
 * }} props
 */
export default function MenuInferior({ pantallaActual, setPantallaActual, compacto = false }) {
  const [fuenteCargada] = useFonts({ Manrope_400Regular });
  const colorActivo = compacto ? '#933F57' : '#8E3B4D';
  const colorInactivo = compacto ? '#38271F' : '#3B2A25';

  return (
    <SafeAreaView
      edges={compacto ? ['bottom', 'left', 'right'] : []}
      style={[styles.menu, compacto && styles.menuCompacto]}
      accessibilityRole="tablist"
      accessibilityLabel="Navegación principal"
    >
      {OPCIONES.map((opcion) => {
        const activo = pantallaActual === opcion.nombre;
        const color = activo ? colorActivo : colorInactivo;

        return (
          <Pressable
            key={opcion.nombre}
            style={[
              styles.boton,
              activo && styles.botonActivo,
              compacto && activo && styles.botonActivoCompacto,
            ]}
            onPress={() => setPantallaActual(opcion.nombre)}
            accessibilityRole="tab"
            accessibilityLabel={opcion.nombre}
            accessibilityState={{ selected: activo }}
            aria-selected={activo}
          >
            <Ionicons
              name={opcion.icono}
              size={compacto ? 20 : 24}
              color={color}
              accessible={false}
              aria-hidden
            />
            <Text
              style={[
                styles.texto,
                compacto && styles.textoCompacto,
                compacto && fuenteCargada && styles.fuenteCompacta,
                { color },
              ]}
            >
              {opcion.nombre}
            </Text>
          </Pressable>
        );
      })}
    </SafeAreaView>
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
    minWidth: 48,
    minHeight: 48,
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
    textAlign: 'center',
    flexShrink: 1,
  },
  menuCompacto: {
    minHeight: 80,
    alignItems: 'center',
    backgroundColor: '#FFF9F1',
    borderTopColor: '#E6DDD2',
  },
  botonActivoCompacto: {
    backgroundColor: '#F9E8EC',
  },
  textoCompacto: {
    fontSize: 11,
    lineHeight: 16,
  },
  fuenteCompacta: {
    fontFamily: 'Manrope_400Regular',
  },
});
