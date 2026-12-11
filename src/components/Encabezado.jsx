import { router } from 'expo-router';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ALTO_TACTIL, AMPLIACION_MAXIMA, colores, espacio, presionado, radio, tipografia } from '../tema';

/**
 * Título de una pestaña, con el logo y la salida de la cuenta.
 * @param {{ titulo: string, subtitulo?: string, alCerrarSesion?: () => void }} props
 */
export default function Encabezado({ titulo, subtitulo, alCerrarSesion }) {

  return (
    <View style={styles.fila}>
      <Image source={require('../../assets/logorepo.png')} style={styles.logo} accessibilityLabel="Dulce Juliano" />
      <View style={styles.textos}>
        <Text accessibilityRole="header" style={styles.titulo} numberOfLines={2} maxFontSizeMultiplier={AMPLIACION_MAXIMA}>
          {titulo}
        </Text>
        {subtitulo ? <Text style={styles.subtitulo}>{subtitulo}</Text> : null}
      </View>
      {alCerrarSesion ? (
        <Pressable
          onPress={() => router.push('/notificaciones')}
          accessibilityRole="button"
          accessibilityLabel="Abrir notificaciones"
          style={({ pressed }) => [styles.salir, pressed && presionado]}
        >
          <Ionicons name="notifications-outline" size={24} color={colores.textoSuave} accessible={false} aria-hidden />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.m,
    paddingVertical: espacio.l,
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: radio.pildora,
  },
  textos: {
    flex: 1,
    minWidth: 0,
  },
  titulo: {
    ...tipografia.titular,
    color: colores.texto,
  },
  subtitulo: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
  salir: {
    width: ALTO_TACTIL,
    height: ALTO_TACTIL,
    // El ícono queda alineado con el margen derecho aunque el área táctil sea mayor.
    marginRight: -espacio.m,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
