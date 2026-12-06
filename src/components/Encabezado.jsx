import { Alert, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

/**
 * @param {{
 *   titulo: string,
 *   subtitulo?: string,
 *   compacto?: boolean,
 *   alCerrarSesion?: () => void,
 * }} props
 */
export default function Encabezado({ titulo, subtitulo, compacto = false, alCerrarSesion }) {
  const confirmarCierre = () => {
    if (Platform.OS === 'web') {
      alCerrarSesion?.();
      return;
    }
    Alert.alert('Cerrar sesión', '¿Quieres salir de tu cuenta en este dispositivo?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: alCerrarSesion },
    ]);
  };

  return (
    <View style={[styles.fila, compacto && styles.filaCompacta]}>
      <Image
        source={require('../../assets/logorepo.png')}
        style={[styles.logo, compacto && styles.logoCompacto]}
        accessibilityLabel="Dulce Juliano"
      />
      <View style={styles.textos}>
        <Text accessibilityRole="header" style={[styles.titulo, compacto && styles.tituloCompacto]}>
          {titulo}
        </Text>
        {subtitulo ? (
          <Text style={[styles.subtitulo, compacto && styles.subtituloCompacto]}>{subtitulo}</Text>
        ) : null}
      </View>
      <Pressable
        onPress={confirmarCierre}
        disabled={!alCerrarSesion}
        accessibilityRole="button"
        accessibilityLabel="Cerrar sesión"
        hitSlop={4}
        style={[styles.avatar, compacto && styles.avatarCompacto]}
      >
        <Text style={[styles.avatarTexto, compacto && styles.avatarTextoCompacto]}>EI</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  textos: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
  },
  titulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3B2A25',
  },
  subtitulo: {
    fontSize: 13,
    color: '#7A6A64',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F7E5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTexto: {
    fontSize: 14,
    color: '#8E3B4D',
  },
  filaCompacta: {
    minHeight: 68,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginBottom: 0,
  },
  logoCompacto: {
    width: 32,
    height: 32,
    borderRadius: 16,
    flexShrink: 0,
  },
  tituloCompacto: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 16,
    lineHeight: 24,
    color: '#38271F',
  },
  subtituloCompacto: {
    fontFamily: 'Manrope_400Regular',
    fontSize: 11,
    lineHeight: 16,
    color: '#7C6B60',
  },
  avatarCompacto: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F9E8EC',
    flexShrink: 0,
  },
  avatarTextoCompacto: {
    fontFamily: 'Manrope_600SemiBold',
    fontSize: 12,
    color: '#933F57',
  },
});
