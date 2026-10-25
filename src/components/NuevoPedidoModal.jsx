import { Ionicons } from '@react-native-vector-icons/ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { guardarPedidoConNotificacion } from '../servicios/notificaciones';

const ADJUNTOS = [
  { clave: 'referencia', titulo: 'Referencia del pastel' },
  { clave: 'comprobante', titulo: 'Comprobante de pago' },
];

const OPCIONES_IMAGEN = {
  mediaTypes: /** @type {ImagePicker.MediaType[]} */ (['images']),
  allowsEditing: false,
  quality: 1,
};

/**
 * @param {{
 *   alCerrar: () => void,
 *   alGuardar?: (imagenes: Record<string, ImagePicker.ImagePickerAsset | null>) => Promise<{ status: number }>,
 * }} props
 */
export default function NuevoPedidoModal({ alCerrar, alGuardar }) {
  const [imagenes, setImagenes] = useState(
    /** @type {Record<string, ImagePicker.ImagePickerAsset | null>} */ ({
      referencia: null,
      comprobante: null,
    })
  );
  const [ocupado, setOcupado] = useState(false);
  const seleccionando = useRef(false);
  const [estadoRegistro, setEstadoRegistro] = useState('inactivo');
  const registro = useRef('inactivo');
  const guardando = estadoRegistro === 'guardando';
  const bloqueado = ocupado || estadoRegistro !== 'inactivo';

  const cerrar = () => {
    if (!seleccionando.current && registro.current !== 'guardando') alCerrar();
  };

  /** @param {string} clave @param {'camara' | 'galeria'} origen */
  const seleccionarImagen = async (clave, origen) => {
    if (seleccionando.current || registro.current !== 'inactivo') return;

    seleccionando.current = true;
    setOcupado(true);

    try {
      if (origen === 'camara') {
        const permiso = await ImagePicker.requestCameraPermissionsAsync();

        if (!permiso.granted) {
          Alert.alert(
            'Permiso de cámara',
            permiso.canAskAgain
              ? 'Permite el acceso a la cámara para tomar una foto. Puedes volver a intentarlo o usar la galería.'
              : 'El acceso a la cámara está bloqueado. Actívalo en los ajustes del dispositivo para esta app o usa la galería.'
          );
          return;
        }
      }

      // El selector de fotos del sistema no requiere acceso a toda la galería.
      const resultado = origen === 'camara'
        ? await ImagePicker.launchCameraAsync(OPCIONES_IMAGEN)
        : await ImagePicker.launchImageLibraryAsync(OPCIONES_IMAGEN);

      if (!resultado.canceled && resultado.assets?.[0]?.uri) {
        const imagen = resultado.assets[0];
        setImagenes((actuales) => ({ ...actuales, [clave]: imagen }));
      }
    } catch {
      Alert.alert(
        'No se pudo adjuntar la imagen',
        origen === 'camara'
          ? 'No se pudo abrir la cámara o tomar la foto. Inténtalo de nuevo en un teléfono con cámara o usa la galería.'
          : 'No se pudo abrir la galería o leer la imagen. Inténtalo de nuevo.'
      );
    } finally {
      seleccionando.current = false;
      setOcupado(false);
    }
  };

  const simularRegistro = () => {
    const seleccionados = ADJUNTOS.filter(({ clave }) => imagenes[clave]);

    if (!seleccionados.length) {
      Alert.alert('Adjunta una imagen', 'Toma una foto o elige una imagen para probar el registro.');
      return;
    }

    Alert.alert(
      'Registro simulado',
      `Adjuntos: ${seleccionados.map(({ titulo }) => titulo).join(' y ')}.\n\nLa prueba finalizó. Las imágenes son temporales y no se ha guardado un pedido.`,
      [{ text: 'Aceptar', onPress: cerrar }],
      { cancelable: false }
    );
  };

  const registrar = async () => {
    if (seleccionando.current || registro.current !== 'inactivo') return;

    if (!alGuardar) {
      simularRegistro();
      return;
    }

    registro.current = 'guardando';
    setEstadoRegistro('guardando');

    try {
      const { notificacion } = await guardarPedidoConNotificacion(() => alGuardar(imagenes));
      registro.current = 'guardado';
      setEstadoRegistro('guardado');

      let mensaje = 'El nuevo encargo se guardó correctamente.';
      if (notificacion === 'sin-permiso') {
        mensaje += ' Las notificaciones están desactivadas en este dispositivo.';
      } else if (notificacion === 'error') {
        mensaje += ' No se pudo mostrar la notificación local.';
      }

      Alert.alert('Pedido guardado', mensaje, [{ text: 'Aceptar', onPress: cerrar }], {
        cancelable: false,
      });
    } catch (error) {
      registro.current = 'inactivo';
      setEstadoRegistro('inactivo');
      const mensaje = error instanceof Error ? error.message : 'Inténtalo de nuevo.';
      Alert.alert('No se pudo guardar el pedido', mensaje);
    }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={cerrar}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.pantalla}>
          <ScrollView contentContainerStyle={styles.contenido}>
            <View style={styles.encabezado}>
              <Text style={styles.titulo}>Nuevo pedido</Text>
              <Pressable
                onPress={cerrar}
                disabled={ocupado || guardando}
                accessibilityRole="button"
                accessibilityLabel={alGuardar ? 'Cerrar registro de pedido' : 'Cerrar registro simulado'}
                style={[styles.cerrar, (ocupado || guardando) && styles.deshabilitado]}
              >
                <Ionicons name="close" size={26} color="#8E3B4D" />
              </Pressable>
            </View>

            <Text style={styles.descripcion}>
              {alGuardar
                ? 'Adjunta una referencia del pastel o un comprobante de pago al nuevo pedido.'
                : 'Adjunta una referencia del pastel o un comprobante de pago para simular el registro. Las imágenes se conservan solo mientras este formulario está abierto.'}
            </Text>

            {ADJUNTOS.map(({ clave, titulo }) => (
              <View key={clave} style={styles.tarjeta}>
                <Text style={styles.subtitulo}>{titulo}</Text>
                {imagenes[clave] ? (
                  <>
                    <Image
                      source={{ uri: imagenes[clave].uri }}
                      style={styles.imagen}
                      resizeMode="contain"
                      accessibilityLabel={`Vista previa: ${titulo}`}
                    />
                    <Pressable
                      onPress={() => setImagenes((actuales) => ({ ...actuales, [clave]: null }))}
                      disabled={bloqueado}
                      accessibilityRole="button"
                      accessibilityLabel={`Quitar ${titulo.toLowerCase()}`}
                      style={styles.quitar}
                    >
                      <Text style={styles.textoAccion}>Quitar imagen</Text>
                    </Pressable>
                  </>
                ) : (
                  <Text style={styles.sinImagen}>Sin imagen adjunta</Text>
                )}

                <View style={styles.acciones}>
                  <Pressable
                    onPress={() => seleccionarImagen(clave, 'camara')}
                    disabled={bloqueado}
                    accessibilityRole="button"
                    accessibilityLabel={`Tomar foto: ${titulo}`}
                    style={[styles.accion, bloqueado && styles.deshabilitado]}
                  >
                    <Ionicons name="camera-outline" size={22} color="#8E3B4D" />
                    <Text style={styles.textoAccion}>Tomar foto</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => seleccionarImagen(clave, 'galeria')}
                    disabled={bloqueado}
                    accessibilityRole="button"
                    accessibilityLabel={`Elegir de galería: ${titulo}`}
                    style={[styles.accion, bloqueado && styles.deshabilitado]}
                  >
                    <Ionicons name="images-outline" size={22} color="#8E3B4D" />
                    <Text style={styles.textoAccion}>Galería</Text>
                  </Pressable>
                </View>
              </View>
            ))}

            {ocupado && <Text style={styles.descripcion}>Seleccionando imagen…</Text>}
            {guardando && <Text style={styles.descripcion}>Guardando pedido…</Text>}
            <Pressable
              onPress={registrar}
              disabled={bloqueado}
              accessibilityRole="button"
              accessibilityState={{ disabled: bloqueado, busy: guardando }}
              style={[styles.boton, bloqueado && styles.deshabilitado]}
            >
              <Text style={styles.textoBoton}>
                {estadoRegistro === 'guardado' ? 'Pedido guardado' : alGuardar ? 'Guardar pedido' : 'Simular registro'}
              </Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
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
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titulo: {
    flex: 1,
    fontSize: 26,
    fontWeight: 'bold',
    color: '#3B2A25',
  },
  cerrar: {
    padding: 10,
  },
  descripcion: {
    fontSize: 14,
    lineHeight: 21,
    color: '#7A6A64',
    marginBottom: 20,
  },
  tarjeta: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8D9D3',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  subtitulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3B2A25',
    marginBottom: 12,
  },
  sinImagen: {
    fontSize: 14,
    color: '#7A6A64',
    marginBottom: 16,
  },
  imagen: {
    width: '100%',
    height: 200,
    borderRadius: 10,
    backgroundColor: '#FDF8F5',
  },
  quitar: {
    alignSelf: 'flex-start',
    paddingVertical: 14,
  },
  acciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  accion: {
    flexGrow: 1,
    flexBasis: 110,
    minHeight: 48,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#8E3B4D',
    borderRadius: 10,
    padding: 12,
  },
  textoAccion: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E3B4D',
  },
  boton: {
    backgroundColor: '#8E3B4D',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  textoBoton: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  deshabilitado: {
    opacity: 0.5,
  },
});
