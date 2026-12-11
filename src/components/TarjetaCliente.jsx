import { memo } from 'react';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { StyleSheet, Text, View } from 'react-native';

/**
 * @param {{
 *   nombre: string,
 *   telefono?: string,
 *   detalle: string,
 *   mostrarFlecha?: boolean,
 * }} props
 */
function TarjetaCliente({ nombre, telefono, detalle, mostrarFlecha = false }) {
  return (
    <View
      style={styles.tarjeta}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${nombre}. ${telefono ? `Teléfono: ${telefono}. ` : ''}${detalle}`}
    >
      <View style={styles.textos}>
        <Text style={styles.nombre}>{nombre}</Text>
        <Text style={styles.detalle}>
          {telefono ? <>{telefono} · {detalle}</> : detalle}
        </Text>
      </View>
      {mostrarFlecha ? (
        <Ionicons name="chevron-forward" size={20} color="#38271F" accessible={false} aria-hidden />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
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
  textos: {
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
});

export default memo(TarjetaCliente);
