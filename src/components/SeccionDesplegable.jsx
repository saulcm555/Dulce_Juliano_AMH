import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ALTO_TACTIL, AMPLIACION_MAXIMA, colores, espacio, inactivo, presionado, radio, tipografia } from '../tema';

/** @typedef {'bloqueado' | 'pendiente' | 'completo' | 'error'} EstadoPaso */

const DESCRIPCION = {
  bloqueado: 'Completa antes los pasos anteriores',
  pendiente: '',
  completo: 'Completo',
  error: 'Tiene datos por corregir',
};

/**
 * Un paso de un formulario: un encabezado que se toca para mostrar u ocultar sus campos. Cerrado
 * enseña un resumen de lo llenado. `aviso` se ve aunque el paso esté cerrado.
 * @template {string} Id
 * @param {{
 *   id: Id,
 *   numero: number,
 *   titulo: string,
 *   resumen?: string,
 *   estado: EstadoPaso,
 *   abierta: boolean,
 *   alAlternar: () => void,
 *   alMedir?: (id: Id, y: number) => void,
 *   aviso?: import('react').ReactNode,
 *   children: import('react').ReactNode,
 * }} props
 */
export default function SeccionDesplegable({
  id, numero, titulo, resumen = '', estado, abierta, alAlternar, alMedir, aviso, children,
}) {
  const bloqueada = estado === 'bloqueado';
  const conError = estado === 'error';
  const detalle = conError ? DESCRIPCION.error : resumen;
  const etiqueta = [`Paso ${numero}: ${titulo}`, DESCRIPCION[estado], conError ? '' : resumen].filter(Boolean).join('. ');

  return (
    <View style={styles.seccion} onLayout={({ nativeEvent }) => alMedir?.(id, nativeEvent.layout.y)}>
      <Pressable
        onPress={alAlternar}
        disabled={bloqueada}
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        accessibilityState={{ expanded: abierta, disabled: bloqueada }}
        style={({ pressed }) => [styles.encabezado, pressed && presionado, bloqueada && inactivo]}
      >
        <Marca numero={numero} estado={estado} abierta={abierta} />
        <View style={styles.textos}>
          <Text style={styles.titulo}>{titulo}</Text>
          {detalle && !abierta ? (
            <Text style={[styles.resumen, conError && styles.resumenError]} numberOfLines={1}>{detalle}</Text>
          ) : null}
        </View>
        {bloqueada ? null : (
          <Ionicons
            name={abierta ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={colores.textoSuave}
            accessible={false}
            aria-hidden
          />
        )}
      </Pressable>
      {abierta ? <View style={styles.contenido}>{children}</View> : null}
      {aviso}
    </View>
  );
}

const ICONO_MARCA = /** @type {const} */ ({ completo: 'checkmark', error: 'alert' });

/** El número del paso, o su estado cuando ya se llenó. @param {{ numero: number, estado: EstadoPaso, abierta: boolean }} props */
function Marca({ numero, estado, abierta }) {
  const icono = ICONO_MARCA[estado];
  return (
    <View
      style={[
        styles.marca,
        abierta && styles.marcaAbierta,
        estado === 'completo' && styles.marcaCompleta,
        estado === 'error' && styles.marcaError,
      ]}
    >
      {icono ? (
        <Ionicons name={icono} size={18} color={colores.sobreAcento} accessible={false} aria-hidden />
      ) : (
        <Text style={[styles.numero, abierta && styles.numeroAbierta]} maxFontSizeMultiplier={AMPLIACION_MAXIMA}>{numero}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  seccion: {
    borderTopWidth: 1,
    borderTopColor: colores.borde,
  },
  encabezado: {
    minHeight: ALTO_TACTIL + espacio.l,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.m,
    paddingVertical: espacio.s,
  },
  marca: {
    width: espacio.xxl,
    height: espacio.xxl,
    borderRadius: radio.pildora,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.hundido,
  },
  marcaAbierta: {
    backgroundColor: colores.acento,
  },
  marcaCompleta: {
    backgroundColor: colores.exito,
  },
  marcaError: {
    backgroundColor: colores.peligro,
  },
  numero: {
    ...tipografia.apoyoFuerte,
    color: colores.textoSuave,
  },
  numeroAbierta: {
    color: colores.sobreAcento,
  },
  textos: {
    flex: 1,
    minWidth: 0,
  },
  titulo: {
    ...tipografia.seccion,
    color: colores.texto,
  },
  resumen: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
  resumenError: {
    color: colores.peligro,
  },
  contenido: {
    gap: espacio.l,
    paddingTop: espacio.s,
    paddingBottom: espacio.xl,
  },
});
