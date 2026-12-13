import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ALTO_TACTIL, colores, espacio, presionado, tipografia } from '../tema';

const OPCIONES = /** @type {const} */ ([
  { nombre: 'Hoy', icono: 'home-outline', iconoActivo: 'home' },
  { nombre: 'Pedidos', icono: 'clipboard-outline', iconoActivo: 'clipboard' },
  { nombre: 'Clientes', icono: 'people-outline', iconoActivo: 'people' },
  { nombre: 'Finanzas', icono: 'bar-chart-outline', iconoActivo: 'bar-chart' },
  { nombre: 'Ajustes', icono: 'settings-outline', iconoActivo: 'settings' },
]);

export function validarPestana(tab) {
  return OPCIONES.find(({ nombre }) => nombre === tab)?.nombre ?? 'Hoy';
}

/** @param {{ pantallaActual: string, setPantallaActual: (pantalla: string) => void }} props */
export default function MenuInferior({ pantallaActual, setPantallaActual }) {
  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={styles.menu}
      accessibilityRole="tablist"
      accessibilityLabel="Navegación principal"
    >
      {OPCIONES.map((opcion) => {
        const activo = pantallaActual === opcion.nombre;
        const color = activo ? colores.acento : colores.textoSuave;

        return (
          <Pressable
            key={opcion.nombre}
            style={({ pressed }) => [styles.boton, pressed && presionado]}
            onPress={() => setPantallaActual(opcion.nombre)}
            accessibilityRole="tab"
            accessibilityLabel={opcion.nombre}
            accessibilityState={{ selected: activo }}
            aria-selected={activo}
          >
            <Ionicons
              name={activo ? opcion.iconoActivo : opcion.icono}
              size={24}
              color={color}
              accessible={false}
              aria-hidden
            />
            <Text
              style={[styles.texto, { color }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              maxFontSizeMultiplier={1.2}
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
    backgroundColor: colores.superficie,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
  },
  boton: {
    // Cada pestaña crece según su texto: así "Notificaciones" cabe en pantallas angostas.
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 52,
    paddingHorizontal: espacio.xs,
    minHeight: ALTO_TACTIL + espacio.s,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: espacio.s,
  },
  texto: {
    ...tipografia.menu,
    letterSpacing: -0.2,
    textAlign: 'center',
  },
});
