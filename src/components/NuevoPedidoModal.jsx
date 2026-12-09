import { Ionicons } from '@react-native-vector-icons/ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';
import {
  Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { guardarPedidoConNotificacion } from '../servicios/notificaciones';
import { formatoDinero } from '../utils/formato';
import {
  armarDatosPedido, ETIQUETAS_METODO, METODOS_PAGO, parsearMonto, TIPOS_PRODUCTO, validarPedido, valoresIniciales,
} from '../utils/formularioPedido';
import InputTexto from './InputTexto';
import AvisoFeriado from './AvisoFeriado';
import SelectorCliente, { MensajeError } from './SelectorCliente';
import SelectorFechaHora from './SelectorFechaHora';

/** @typedef {import('../utils/formularioPedido').ValoresPedido} ValoresPedido */
/**
 * Lo que devuelve `alGuardar`. `status` debe ser 2xx para confirmar el guardado.
 * @typedef {{ status: number, pedido?: { codigo: string }, imagenesFallidas?: { tipo: string, mensaje: string }[] }} RespuestaGuardado
 */
/** @typedef {Record<string, ImagePicker.ImagePickerAsset | null>} Adjuntos */
/**
 * Lo que recibe `alGuardar`: el cliente nuevo (si hay que crearlo), el pedido para la API y las imágenes.
 * @typedef {ReturnType<typeof armarDatosPedido> & { imagenes: Adjuntos }} RegistroPedido
 */

const ADJUNTOS = [
  { clave: 'referencia', titulo: 'Referencia del pastel' },
  { clave: 'comprobante', titulo: 'Comprobante de pago' },
];

const OPCIONES_IMAGEN = {
  mediaTypes: /** @type {ImagePicker.MediaType[]} */ (['images']),
  allowsEditing: false,
  quality: 1,
};

/** Errores que se borran al editar cada campo (por defecto, el error con el mismo nombre). */
const ERRORES_DE_CAMPO = /** @type {Record<string, string[]>} */ ({
  nombreClienteNuevo: ['cliente.nombreCompleto'],
  telefonoClienteNuevo: ['cliente.telefono'],
  anticipo: ['anticipo.monto', 'anticipo'],
  metodoAnticipo: ['anticipo.metodo'],
  cliente: ['clienteId'],
  clienteEsNuevo: ['clienteId', 'cliente.nombreCompleto', 'cliente.telefono'],
  costoTotal: ['costoTotal', 'anticipo.monto', 'anticipo'],
});

/**
 * @param {{
 *   alCerrar: () => void,
 *   alGuardar: (
 *     registro: RegistroPedido,
 *     opciones: { alCrearCliente: (cliente: import('../entidades/cliente').Cliente) => void },
 *   ) => Promise<RespuestaGuardado>,
 * }} props
 */
export default function NuevoPedidoModal({ alCerrar, alGuardar }) {
  const [valores, setValores] = useState(valoresIniciales);
  const [errores, setErrores] = useState(/** @type {Record<string, string>} */ ({}));
  const [imagenes, setImagenes] = useState(/** @type {Adjuntos} */ ({ referencia: null, comprobante: null }));
  const [ocupado, setOcupado] = useState(false);
  const seleccionando = useRef(false);
  const [estadoRegistro, setEstadoRegistro] = useState('inactivo');
  const registro = useRef('inactivo');
  const guardando = estadoRegistro === 'guardando';
  const bloqueado = ocupado || estadoRegistro !== 'inactivo';

  /**
   * @template {keyof ValoresPedido} K
   * @param {K} campo
   * @param {ValoresPedido[K]} valor
   */
  const cambiar = (campo, valor) => {
    setValores((actuales) => ({ ...actuales, [campo]: valor }));
    const claves = ERRORES_DE_CAMPO[campo] ?? [campo];
    setErrores((actuales) => {
      if (!claves.some((clave) => actuales[clave])) return actuales;
      return Object.fromEntries(Object.entries(actuales).filter(([clave]) => !claves.includes(clave)));
    });
  };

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

  /** Si el cliente nuevo ya se creó, un reintento debe usarlo en lugar de crearlo otra vez. */
  const usarClienteCreado = (/** @type {import('../entidades/cliente').Cliente} */ creado) => {
    setValores((actuales) => ({
      ...actuales,
      cliente: { id: creado.id, nombreCompleto: creado.nombreCompleto, telefono: creado.telefono },
      clienteEsNuevo: false,
    }));
  };

  const registrar = async () => {
    if (seleccionando.current || registro.current !== 'inactivo') return;

    const encontrados = validarPedido(valores);
    setErrores(encontrados);
    if (Object.keys(encontrados).length) {
      Alert.alert('Revisa el pedido', 'Corrige los campos marcados en rojo antes de guardar.');
      return;
    }
    const datos = armarDatosPedido(valores);

    registro.current = 'guardando';
    setEstadoRegistro('guardando');

    try {
      const { respuesta, notificacion } = await guardarPedidoConNotificacion(
        () => alGuardar({ ...datos, imagenes }, { alCrearCliente: usarClienteCreado })
      );
      registro.current = 'guardado';
      setEstadoRegistro('guardado');
      Alert.alert('Pedido guardado', mensajeGuardado(respuesta, notificacion), [{ text: 'Aceptar', onPress: cerrar }], {
        cancelable: false,
      });
    } catch (error) {
      registro.current = 'inactivo';
      setEstadoRegistro('inactivo');
      // Los 400 de la API traen un mensaje por campo con los mismos nombres que este formulario.
      const delServidor = error?.errores && typeof error.errores === 'object' ? error.errores : {};
      if (Object.keys(delServidor).length) setErrores(delServidor);
      const mensaje = Object.keys(delServidor).length
        ? `${error.message} Corrige los campos marcados en rojo y vuelve a intentarlo.`
        : error instanceof Error ? error.message : 'Inténtalo de nuevo.';
      Alert.alert('No se pudo guardar el pedido', mensaje);
    }
  };

  const costo = parsearMonto(valores.costoTotal);
  const abono = valores.anticipo.trim() ? parsearMonto(valores.anticipo) : 0;
  const saldo = Number.isNaN(costo) || Number.isNaN(abono) ? null : Math.max(0, Math.round((costo - abono) * 100) / 100);
  const ahora = new Date();

  return (
    <Modal visible animationType="slide" onRequestClose={cerrar}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.pantalla}>
          <KeyboardAvoidingView style={styles.pantalla} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
              <View style={styles.encabezado}>
                <Text style={styles.titulo} accessibilityRole="header">Nuevo pedido</Text>
                <Pressable
                  onPress={cerrar}
                  disabled={ocupado || guardando}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar registro de pedido"
                  style={[styles.cerrar, (ocupado || guardando) && styles.deshabilitado]}
                >
                  <Ionicons name="close" size={26} color="#8E3B4D" />
                </Pressable>
              </View>

              <Seccion titulo="Cliente">
                <SelectorCliente
                  cliente={valores.cliente}
                  esNuevo={valores.clienteEsNuevo}
                  nombreNuevo={valores.nombreClienteNuevo}
                  telefonoNuevo={valores.telefonoClienteNuevo}
                  errores={errores}
                  deshabilitado={bloqueado}
                  alElegir={(cliente) => cambiar('cliente', cliente)}
                  alCambiarModo={(esNuevo) => cambiar('clienteEsNuevo', esNuevo)}
                  alCambiarNombre={(texto) => cambiar('nombreClienteNuevo', texto)}
                  alCambiarTelefono={(texto) => cambiar('telefonoClienteNuevo', texto)}
                />
              </Seccion>

              <Seccion titulo="Producto">
                <Text style={styles.etiqueta}>Tipo</Text>
                <Opciones
                  opciones={TIPOS_PRODUCTO.map((tipo) => ({ valor: tipo, texto: tipo }))}
                  elegido={valores.tipoProducto}
                  deshabilitado={bloqueado}
                  etiqueta="Tipo de producto"
                  alElegir={(tipo) => cambiar('tipoProducto', tipo)}
                />
                <MensajeError texto={errores.tipoProducto} />
                <Campo
                  etiqueta="Sabor"
                  placeholder="Chocolate"
                  valor={valores.sabor}
                  error={errores.sabor}
                  deshabilitado={bloqueado}
                  maxCaracteres={60}
                  alCambiar={(texto) => cambiar('sabor', texto)}
                />
                <Campo
                  etiqueta="Relleno (opcional)"
                  placeholder="Manjar"
                  valor={valores.relleno}
                  error={errores.relleno}
                  deshabilitado={bloqueado}
                  maxCaracteres={60}
                  alCambiar={(texto) => cambiar('relleno', texto)}
                />
                <Campo
                  etiqueta="Porciones"
                  placeholder="20"
                  valor={valores.porciones}
                  error={errores.porciones}
                  deshabilitado={bloqueado}
                  tipoTeclado="number-pad"
                  maxCaracteres={4}
                  alCambiar={(texto) => cambiar('porciones', texto)}
                />
                <Campo
                  etiqueta="Diseño o decoración"
                  placeholder={'Crema rosa; "Feliz cumple, Ana"'}
                  valor={valores.diseno}
                  error={errores.diseno}
                  deshabilitado={bloqueado}
                  multilinea
                  maxCaracteres={500}
                  alCambiar={(texto) => cambiar('diseno', texto)}
                />
              </Seccion>

              <Seccion titulo="Entrega">
                <SelectorFechaHora
                  valor={valores.fechaEntrega}
                  minimo={ahora}
                  deshabilitado={bloqueado}
                  alCambiar={(fecha) => cambiar('fechaEntrega', fecha)}
                />
                <View style={styles.separador} />
                <MensajeError texto={errores.fechaEntrega} />
                <AvisoFeriado fecha={valores.fechaEntrega} />
              </Seccion>

              <Seccion titulo="Pago">
                <Campo
                  etiqueta="Costo total (USD)"
                  placeholder="35,00"
                  valor={valores.costoTotal}
                  error={errores.costoTotal}
                  deshabilitado={bloqueado}
                  tipoTeclado="decimal-pad"
                  alCambiar={(texto) => cambiar('costoTotal', texto)}
                />
                <Campo
                  etiqueta="Abono inicial (opcional)"
                  placeholder="15,00"
                  valor={valores.anticipo}
                  error={errores['anticipo.monto'] ?? errores.anticipo}
                  deshabilitado={bloqueado}
                  tipoTeclado="decimal-pad"
                  alCambiar={(texto) => cambiar('anticipo', texto)}
                />
                {valores.anticipo.trim() ? (
                  <>
                    <Text style={styles.etiqueta}>Forma de pago del abono</Text>
                    <Opciones
                      opciones={METODOS_PAGO.map((metodo) => ({ valor: metodo, texto: ETIQUETAS_METODO[metodo] }))}
                      elegido={valores.metodoAnticipo}
                      deshabilitado={bloqueado}
                      etiqueta="Forma de pago del abono"
                      alElegir={(metodo) => cambiar('metodoAnticipo', /** @type {any} */ (metodo))}
                    />
                    <MensajeError texto={errores['anticipo.metodo']} />
                  </>
                ) : null}
                {saldo !== null && costo > 0 ? (
                  <Text style={styles.saldo} accessibilityLiveRegion="polite">
                    Saldo pendiente: {formatoDinero(saldo)}
                  </Text>
                ) : null}
              </Seccion>

              <Seccion titulo="Notas (opcional)">
                <Campo
                  etiqueta="Indicaciones para la familia"
                  placeholder="Entregar en la puerta lateral"
                  valor={valores.notas}
                  error={errores.notas}
                  deshabilitado={bloqueado}
                  multilinea
                  maxCaracteres={500}
                  alCambiar={(texto) => cambiar('notas', texto)}
                />
              </Seccion>

              <Text style={styles.tituloSeccion} accessibilityRole="header">Imágenes</Text>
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
                  {estadoRegistro === 'guardado' ? 'Pedido guardado' : 'Guardar pedido'}
                </Text>
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const NOMBRES_ADJUNTO = { referencia: 'la referencia del pastel', comprobante: 'el comprobante de pago' };

/**
 * "El pedido DJ-1005 se guardó…", con avisos si faltó una imagen o la notificación.
 * @param {RespuestaGuardado} respuesta
 * @param {string} notificacion
 */
export function mensajeGuardado(respuesta, notificacion) {
  const codigo = respuesta?.pedido?.codigo;
  let mensaje = codigo ? `El pedido ${codigo} se guardó correctamente.` : 'El nuevo encargo se guardó correctamente.';
  for (const { tipo, mensaje: motivo } of respuesta?.imagenesFallidas ?? []) {
    mensaje += `\n\nNo se pudo subir ${NOMBRES_ADJUNTO[tipo] ?? 'una imagen'}: ${motivo}`;
  }
  if (notificacion === 'sin-permiso') {
    mensaje += '\n\nLas notificaciones están desactivadas en este dispositivo.';
  } else if (notificacion === 'error') {
    mensaje += '\n\nNo se pudo mostrar la notificación local.';
  }
  return mensaje;
}

/** @param {{ titulo: string, children: import('react').ReactNode }} props */
function Seccion({ titulo, children }) {
  return (
    <View style={styles.seccion}>
      <Text style={styles.tituloSeccion} accessibilityRole="header">{titulo}</Text>
      {children}
    </View>
  );
}

/**
 * @param {{
 *   etiqueta: string, placeholder: string, valor: string, error?: string, deshabilitado: boolean,
 *   alCambiar: (texto: string) => void, tipoTeclado?: import('react-native').KeyboardTypeOptions,
 *   multilinea?: boolean, maxCaracteres?: number,
 * }} props
 */
function Campo({ etiqueta, placeholder, valor, error, deshabilitado, alCambiar, tipoTeclado, multilinea, maxCaracteres }) {
  return (
    <>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <InputTexto
        placeholder={placeholder}
        valor={valor}
        alCambiar={alCambiar}
        etiquetaAccesible={etiqueta}
        tipoTeclado={tipoTeclado}
        editable={!deshabilitado}
        mayusculas="sentences"
        multilinea={multilinea}
        maxCaracteres={maxCaracteres}
        estilo={error ? styles.inputError : undefined}
      />
      <MensajeError texto={error} />
    </>
  );
}

/**
 * Botones de una sola elección (tipo de producto, forma de pago).
 * @param {{
 *   opciones: { valor: string, texto: string }[], elegido: string, etiqueta: string,
 *   deshabilitado: boolean, alElegir: (valor: string) => void,
 * }} props
 */
function Opciones({ opciones, elegido, etiqueta, deshabilitado, alElegir }) {
  return (
    <View style={styles.opciones} accessibilityRole="radiogroup" accessibilityLabel={etiqueta}>
      {opciones.map(({ valor, texto }) => {
        const activo = valor === elegido;
        return (
          <Pressable
            key={valor}
            onPress={() => alElegir(valor)}
            disabled={deshabilitado}
            accessibilityRole="radio"
            accessibilityLabel={texto}
            accessibilityState={{ checked: activo, disabled: deshabilitado }}
            style={[styles.opcion, activo && styles.opcionActiva, deshabilitado && styles.deshabilitado]}
          >
            <Text style={[styles.textoOpcion, activo && styles.textoOpcionActiva]}>{texto}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  seccion: {
    marginBottom: 20,
  },
  tituloSeccion: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3B2A25',
    marginBottom: 12,
  },
  etiqueta: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B2A25',
    marginBottom: 6,
  },
  inputError: {
    borderColor: '#B3261E',
  },
  opciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  opcion: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E8D9D3',
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
  },
  opcionActiva: {
    backgroundColor: '#F7E5E9',
    borderColor: '#8E3B4D',
  },
  textoOpcion: {
    fontSize: 14,
    color: '#3B2A25',
  },
  textoOpcionActiva: {
    color: '#8E3B4D',
    fontWeight: 'bold',
  },
  separador: {
    height: 12,
  },
  saldo: {
    fontSize: 15,
    fontWeight: '600',
    color: '#8E3B4D',
  },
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
