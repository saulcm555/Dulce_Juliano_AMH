import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colores, espacio, tipografia } from '../tema';

/**
 * @param {{
 *   nombre: string,
 *   telefono?: string,
 *   detalle: string,
 *   ubicacion?: string | null,
 *   descripcion?: string | null,
 * }} props
 */
function TarjetaCliente({ nombre, telefono, detalle, ubicacion, descripcion }) {
  const etiqueta = [nombre, telefono && `Teléfono: ${telefono}`, detalle, ubicacion && `Ubicación: ${ubicacion}`, descripcion]
    .filter(Boolean).join('. ');

  return (
    <View
      style={styles.fila}
      accessible
      accessibilityRole="text"
      accessibilityLabel={etiqueta}
    >
      <Text style={styles.nombre}>{nombre}</Text>
      <Text style={styles.detalle}>
        {telefono ? <>{telefono} · {detalle}</> : detalle}
      </Text>
      {ubicacion ? <Text style={styles.detalle}>Ubicación: {ubicacion}</Text> : null}
      {descripcion ? <Text style={styles.detalle}>{descripcion}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    gap: espacio.xs,
    paddingVertical: espacio.l,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
  },
  nombre: {
    ...tipografia.cuerpoFuerte,
    color: colores.texto,
  },
  detalle: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
});

export default memo(TarjetaCliente);
