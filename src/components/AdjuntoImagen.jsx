import { Image, StyleSheet, Text, View } from 'react-native';
import { colores, espacio, radio, tipografia } from '../tema';
import Boton from './Boton';

/**
 * Una foto del formulario: su vista previa, si la hay, y cómo agregarla.
 * @param {{
 *   titulo: string,
 *   conTitulo?: boolean,
 *   imagen: import('expo-image-picker').ImagePickerAsset | null,
 *   deshabilitado: boolean,
 *   alElegir: (origen: 'camara' | 'galeria') => void,
 *   alQuitar: () => void,
 * }} props `conTitulo` va en false si ya hay un encabezado que dice lo mismo.
 */
export default function AdjuntoImagen({ titulo, conTitulo = true, imagen, deshabilitado, alElegir, alQuitar }) {
  return (
    <View style={styles.adjunto}>
      {conTitulo ? <Text style={styles.titulo}>{titulo}</Text> : null}
      {imagen ? (
        <>
          <Image
            source={{ uri: imagen.uri }}
            style={styles.imagen}
            resizeMode="contain"
            accessibilityLabel={`Vista previa: ${titulo}`}
          />
          <Boton
            texto="Quitar imagen"
            etiqueta={`Quitar ${titulo.toLowerCase()}`}
            variante="texto"
            deshabilitado={deshabilitado}
            alPresionar={alQuitar}
          />
        </>
      ) : null}
      <View style={styles.acciones}>
        <Boton
          texto="Tomar foto"
          etiqueta={`Tomar foto: ${titulo}`}
          variante="secundario"
          icono="camera-outline"
          estilo={styles.accion}
          deshabilitado={deshabilitado}
          alPresionar={() => alElegir('camara')}
        />
        <Boton
          texto="Galería"
          etiqueta={`Elegir de galería: ${titulo}`}
          variante="secundario"
          icono="images-outline"
          estilo={styles.accion}
          deshabilitado={deshabilitado}
          alPresionar={() => alElegir('galeria')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  adjunto: {
    gap: espacio.s,
  },
  titulo: {
    ...tipografia.apoyoFuerte,
    color: colores.texto,
  },
  imagen: {
    width: '100%',
    height: 200,
    borderRadius: radio.m,
    backgroundColor: colores.hundido,
  },
  acciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.s,
  },
  accion: {
    flexGrow: 1,
    flexBasis: 140,
  },
});
