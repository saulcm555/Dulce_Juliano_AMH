import { Ionicons } from '@react-native-vector-icons/ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';
import {
  Alert, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { usePasosPedido } from '../hooks/usePasosPedido';
import { guardarPedidoConNotificacion } from '../servicios/notificaciones';
import {
  ALTO_TACTIL, AMPLIACION_MAXIMA, colores, contenidoPantalla, espacio, inactivo, presionado, tipografia,
} from '../tema';
import { formatoDinero } from '../utils/formato';
import {
  armarDatosPedido, ETIQUETAS_METODO, METODOS_PAGO, parsearMonto, saldoDelFormulario, TIPOS_PRODUCTO, validarPedido,
  valoresIniciales,
} from '../utils/formularioPedido';
import { erroresDePaso, indiceDePaso, PASOS, primerPasoConErrores, resumenPasos } from '../utils/pasosPedido';
import AdjuntoImagen from './AdjuntoImagen';
import AvisoFeriado from './AvisoFeriado';
import Boton from './Boton';
import Campo from './Campo';
import MensajeError from './MensajeError';
import Opciones from './Opciones';
import SeccionDesplegable from './SeccionDesplegable';
import SelectorCliente from './SelectorCliente';
import SelectorFechaHora from './SelectorFechaHora';

/** @typedef {import('../utils/formularioPedido').ValoresPedido} ValoresPedido */
/**
 * Lo que devuelve `alGuardar`. `status` debe ser 2xx para confirmar el guardado.
 * @typedef {{ status: number, pedido?: { codigo: string }, imagenesFallidas?: { tipo: string, mensaje: string }[] }} RespuestaGuardado
 */
/** @typedef {import('../utils/pasosPedido').IdPaso} IdPaso */
/** @typedef {Record<string, ImagePicker.ImagePickerAsset | null>} Adjuntos */
/**
 * Lo que recibe `alGuardar`: el cliente nuevo (si hay que crearlo), el pedido para la API y las imágenes.
 * @typedef {ReturnType<typeof armarDatosPedido> & { imagenes: Adjuntos }} RegistroPedido
 */

const OPCIONES_PRODUCTO = TIPOS_PRODUCTO.map((tipo) => ({ valor: tipo, texto: tipo }));
const FORMAS_DE_PAGO = METODOS_PAGO.map((metodo) => ({ valor: metodo, texto: ETIQUETAS_METODO[metodo] }));

const OPCIONES_IMAGEN = {
  mediaTypes: /** @type {ImagePicker.MediaType[]} */ (['images']),
  allowsEditing: false,
  quality: 1,
};

/** Errores que se borran al editar cada campo (por defecto, el error con el mismo nombre). */
const ERRORES_DE_CAMPO = /** @type {Record<string, string[]>} */ ({
  nombreClienteNuevo: ['cliente.nombreCompleto'],
  telefonoClienteNuevo: ['cliente.telefono'],
  ubicacionClienteNuevo: ['cliente.ubicacion'],
  descripcionClienteNuevo: ['cliente.notas'],
  anticipo: ['anticipo.monto', 'anticipo'],
  metodoAnticipo: ['anticipo.metodo'],
  cliente: ['clienteId'],
  clienteEsNuevo: ['clienteId', 'cliente.nombreCompleto', 'cliente.telefono', 'cliente.ubicacion', 'cliente.notas'],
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
  const pasos = usePasosPedido();
  const lista = useRef(/** @type {import('react').ComponentRef<typeof ScrollView> | null} */ (null));
  const posiciones = useRef(/** @type {Partial<Record<IdPaso, number>>} */ ({}));
  const porMostrar = useRef(/** @type {IdPaso | null} */ (null));

  /** Sube hasta un paso. Si al abrirse cambia de sitio, `medirPaso` corrige la posición. */
  const mostrarPaso = (/** @type {IdPaso} */ id) => {
    porMostrar.current = id;
    const y = posiciones.current[id];
    if (y !== undefined) lista.current?.scrollTo({ y, animated: true });
  };

  /** @param {IdPaso} id @param {number} y */
  const medirPaso = (id, y) => {
    posiciones.current[id] = y;
    if (porMostrar.current !== id) return;
    porMostrar.current = null;
    lista.current?.scrollTo({ y, animated: true });
  };

  /** Revisa solo el paso abierto; si está bien, abre el siguiente. */
  const continuar = () => {
    Keyboard.dismiss();
    const { abierto } = pasos;
    if (abierto) {
      const encontrados = erroresDePaso(validarPedido(valores), abierto);
      if (Object.keys(encontrados).length) {
        setErrores((actuales) => ({ ...actuales, ...encontrados }));
        mostrarPaso(abierto);
        return;
      }
    }
    mostrarPaso(pasos.avanzar());
  };

  /** Marca los errores y abre el primer paso que los tiene. @param {Record<string, string>} encontrados */
  const marcarErrores = (encontrados) => {
    setErrores(encontrados);
    const paso = primerPasoConErrores(encontrados);
    if (!paso) return;
    pasos.abrir(paso);
    mostrarPaso(paso);
  };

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
    if (Object.keys(encontrados).length) {
      marcarErrores(encontrados);
      Alert.alert('Revisa el pedido', 'Corrige los campos marcados en rojo antes de guardar.');
      return;
    }
    setErrores({});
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
      if (Object.keys(delServidor).length) marcarErrores(delServidor);
      const mensaje = Object.keys(delServidor).length
        ? `${error.message} Corrige los campos marcados en rojo y vuelve a intentarlo.`
        : error instanceof Error ? error.message : 'Inténtalo de nuevo.';
      Alert.alert('No se pudo guardar el pedido', mensaje);
    }
  };

  const costo = parsearMonto(valores.costoTotal);
  const saldo = saldoDelFormulario(valores);
  const ahora = new Date();
  const pendientes = validarPedido(valores, ahora);
  const resumenes = resumenPasos(valores, imagenes);

  /** @param {IdPaso} id @returns {import('./SeccionDesplegable').EstadoPaso} */
  const estadoDe = (id) => {
    const indice = indiceDePaso(id);
    if (indice > pasos.alcanzado) return 'bloqueado';
    if (Object.keys(erroresDePaso(errores, id)).length) return 'error';
    const recorrido = indice < pasos.alcanzado || pasos.recorridos;
    const lleno = resumenes[id] !== '' && Object.keys(erroresDePaso(pendientes, id)).length === 0;
    return recorrido && lleno ? 'completo' : 'pendiente';
  };

  /** Lo común a todos los pasos. @param {IdPaso} id */
  const paso = (id) => ({
    id,
    numero: indiceDePaso(id) + 1,
    titulo: PASOS[indiceDePaso(id)].titulo,
    resumen: resumenes[id],
    estado: estadoDe(id),
    abierta: pasos.abierto === id,
    alAlternar: () => pasos.alternar(id),
  });

  /** @param {'referencia' | 'comprobante'} clave */
  const quitarImagen = (clave) => setImagenes((actuales) => ({ ...actuales, [clave]: null }));

  return (
    <Modal visible animationType="slide" onRequestClose={cerrar}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.pantalla}>
          <KeyboardAvoidingView style={styles.pantalla} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={styles.encabezado}>
              <Text style={styles.titulo} accessibilityRole="header" maxFontSizeMultiplier={AMPLIACION_MAXIMA}>Nuevo pedido</Text>
              <Pressable
                onPress={cerrar}
                disabled={ocupado || guardando}
                accessibilityRole="button"
                accessibilityLabel="Cerrar registro de pedido"
                style={({ pressed }) => [styles.cerrar, pressed && presionado, (ocupado || guardando) && inactivo]}
              >
                <Ionicons name="close" size={24} color={colores.texto} accessible={false} aria-hidden />
              </Pressable>
            </View>

            <ScrollView ref={lista} style={styles.formulario} contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
              <SeccionDesplegable {...paso('cliente')} alMedir={medirPaso}>
                <SelectorCliente
                  cliente={valores.cliente}
                  esNuevo={valores.clienteEsNuevo}
                  nuevo={valores}
                  errores={errores}
                  deshabilitado={bloqueado}
                  alElegir={(cliente) => cambiar('cliente', cliente)}
                  alCambiarModo={(esNuevo) => cambiar('clienteEsNuevo', esNuevo)}
                  alCambiarNuevo={cambiar}
                />
              </SeccionDesplegable>

              <SeccionDesplegable {...paso('producto')} alMedir={medirPaso}>
                <Text style={styles.etiqueta}>Tipo</Text>
                <Opciones
                  opciones={OPCIONES_PRODUCTO}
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
                  editable={!bloqueado}
                  mayusculas="sentences"
                  maxCaracteres={60}
                  alCambiar={(texto) => cambiar('sabor', texto)}
                />
                <Campo
                  etiqueta="Relleno (opcional)"
                  placeholder="Manjar"
                  valor={valores.relleno}
                  error={errores.relleno}
                  editable={!bloqueado}
                  mayusculas="sentences"
                  maxCaracteres={60}
                  alCambiar={(texto) => cambiar('relleno', texto)}
                />
                <Campo
                  etiqueta="Porciones"
                  placeholder="20"
                  valor={valores.porciones}
                  error={errores.porciones}
                  editable={!bloqueado}
                  tipoTeclado="number-pad"
                  maxCaracteres={4}
                  alCambiar={(texto) => cambiar('porciones', texto)}
                />
                <Campo
                  etiqueta="Diseño o decoración"
                  placeholder={'Crema rosa; "Feliz cumple, Ana"'}
                  valor={valores.diseno}
                  error={errores.diseno}
                  editable={!bloqueado}
                  mayusculas="sentences"
                  multilinea
                  maxCaracteres={500}
                  alCambiar={(texto) => cambiar('diseno', texto)}
                />
                <AdjuntoImagen
                  titulo="Referencia del pastel"
                  imagen={imagenes.referencia}
                  deshabilitado={bloqueado}
                  alElegir={(origen) => seleccionarImagen('referencia', origen)}
                  alQuitar={() => quitarImagen('referencia')}
                />
              </SeccionDesplegable>

              <SeccionDesplegable
                {...paso('entrega')}
                alMedir={medirPaso}
                aviso={valores.fechaEntrega ? (
                  <AvisoFeriado fecha={valores.fechaEntrega} soloCoincidencias={pasos.abierto !== 'entrega'} />
                ) : null}
              >
                <SelectorFechaHora
                  valor={valores.fechaEntrega}
                  minimo={ahora}
                  deshabilitado={bloqueado}
                  alCambiar={(fecha) => cambiar('fechaEntrega', fecha)}
                />
                <MensajeError texto={errores.fechaEntrega} />
              </SeccionDesplegable>

              <SeccionDesplegable {...paso('pago')} alMedir={medirPaso}>
                <Campo
                  etiqueta="Costo total (USD)"
                  placeholder="35,00"
                  valor={valores.costoTotal}
                  error={errores.costoTotal}
                  editable={!bloqueado}
                  tipoTeclado="decimal-pad"
                  alCambiar={(texto) => cambiar('costoTotal', texto)}
                />
                <Campo
                  etiqueta="Abono inicial (opcional)"
                  placeholder="15,00"
                  valor={valores.anticipo}
                  error={errores['anticipo.monto'] ?? errores.anticipo}
                  editable={!bloqueado}
                  tipoTeclado="decimal-pad"
                  alCambiar={(texto) => cambiar('anticipo', texto)}
                />
                {valores.anticipo.trim() ? (
                  <>
                    <Text style={styles.etiqueta}>Forma de pago del abono</Text>
                    <Opciones
                      opciones={FORMAS_DE_PAGO}
                      elegido={valores.metodoAnticipo}
                      deshabilitado={bloqueado}
                      etiqueta="Forma de pago del abono"
                      alElegir={(metodo) => cambiar('metodoAnticipo', /** @type {any} */ (metodo))}
                    />
                    <MensajeError texto={errores['anticipo.metodo']} />
                  </>
                ) : null}
              </SeccionDesplegable>

              <SeccionDesplegable {...paso('notas')} alMedir={medirPaso}>
                <Campo
                  etiqueta="Indicaciones para la familia"
                  placeholder="Entregar en la puerta lateral"
                  valor={valores.notas}
                  error={errores.notas}
                  editable={!bloqueado}
                  mayusculas="sentences"
                  multilinea
                  maxCaracteres={500}
                  alCambiar={(texto) => cambiar('notas', texto)}
                />
              </SeccionDesplegable>

              <SeccionDesplegable {...paso('comprobante')} alMedir={medirPaso}>
                <AdjuntoImagen
                  titulo="Comprobante de pago"
                  conTitulo={false}
                  imagen={imagenes.comprobante}
                  deshabilitado={bloqueado}
                  alElegir={(origen) => seleccionarImagen('comprobante', origen)}
                  alQuitar={() => quitarImagen('comprobante')}
                />
              </SeccionDesplegable>
            </ScrollView>

            <View style={styles.pie}>
              {ocupado ? <Text style={styles.suave}>Seleccionando imagen…</Text> : null}
              {saldo !== null && costo > 0 ? (
                <Text style={styles.saldo} accessibilityLiveRegion="polite">
                  Saldo pendiente: {formatoDinero(saldo)}
                </Text>
              ) : null}
              {pasos.recorridos ? (
                <Boton
                  texto={estadoRegistro === 'guardado' ? 'Pedido guardado' : 'Guardar pedido'}
                  cargando={guardando}
                  deshabilitado={bloqueado}
                  alPresionar={registrar}
                />
              ) : (
                <Boton texto="Continuar" deshabilitado={bloqueado} alPresionar={continuar} />
              )}
            </View>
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

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: colores.fondo,
  },
  encabezado: {
    ...contenidoPantalla,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.m,
    paddingVertical: espacio.m,
  },
  titulo: {
    ...tipografia.titular,
    flex: 1,
    color: colores.texto,
  },
  cerrar: {
    width: ALTO_TACTIL,
    height: ALTO_TACTIL,
    marginRight: -espacio.m,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formulario: {
    flex: 1,
  },
  contenido: {
    ...contenidoPantalla,
    paddingBottom: espacio.xl,
  },
  etiqueta: {
    ...tipografia.apoyoFuerte,
    color: colores.texto,
  },
  suave: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
  pie: {
    ...contenidoPantalla,
    gap: espacio.s,
    paddingVertical: espacio.m,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
  },
  saldo: {
    ...tipografia.monto,
    color: colores.acento,
  },
});
