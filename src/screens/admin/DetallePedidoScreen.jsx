import { useEffect, useState } from 'react';
import {
  Alert, Image, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import EstadoLista from '../../components/EstadoLista';
import InputTexto from '../../components/InputTexto';
import { MensajeError } from '../../components/SelectorCliente';
import { useNegocio } from '../../contexto/NegocioContext';
import { usePedido } from '../../hooks/useDatosNegocio';
import { obtenerFotoLocal } from '../../servicios/fotosPedido';
import { subirImagen, TIPOS_IMAGEN } from '../../servicios/pedidos';
import { elegirImagen } from '../../servicios/seleccionImagen';
import { obtenerToken } from '../../servicios/tokenSesion';
import {
  ACCIONES_ESTADO, esFinal, ETIQUETAS_TIPO_PAGO, motivoBloqueoEstado, validarAbono, validarMotivo,
} from '../../utils/detallePedido';
import {
  ETIQUETAS_ESTADO, estaAtrasado, formatoDinero, formatoEntrega, formatoFechaCorta, formatoHora, textoProducto,
} from '../../utils/formato';
import { ETIQUETAS_METODO, METODOS_PAGO, parsearMonto } from '../../utils/formularioPedido';

/** @typedef {import('../../entidades/pedido').PedidoDetalle} PedidoDetalle */
/** @typedef {import('../../entidades/pedido').EstadoPedido} EstadoPedido */
/** @typedef {import('../../entidades/pago').Pago} Pago */
/** @typedef {import('../../entidades/pago').MetodoPago} MetodoPago */

const VINO = '#8E3B4D';
const TITULOS_IMAGEN = { referencia: 'Referencia del pastel', comprobante: 'Comprobante de pago' };

/** Pide confirmación con Alert en el teléfono y con confirm() en web, donde Alert no tiene botones. */
function confirmar(titulo, mensaje, textoAceptar, alAceptar) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${titulo}\n\n${mensaje}`)) alAceptar();
    return;
  }
  Alert.alert(titulo, mensaje, [
    { text: 'No', style: 'cancel' },
    { text: textoAceptar, style: 'destructive', onPress: alAceptar },
  ]);
}

/**
 * Detalle de un pedido: datos, saldo, fotos, historial de pagos, registrar abonos, anular pagos y
 * cambiar el estado. Los cambios usan las acciones de NegocioContext, así que al volver a las listas
 * ya están actualizadas.
 * @param {{ id: number }} props
 */
export default function DetallePedidoScreen({ id }) {
  const consulta = usePedido(id);
  const pedido = consulta.datos;
  const [token, setToken] = useState(/** @type {string | null} */ (null));

  useEffect(() => {
    let activo = true;
    obtenerToken().then((valor) => {
      if (activo) setToken(valor);
    }).catch(() => {});
    return () => {
      activo = false;
    };
  }, []);

  return (
    <ScrollView
      style={styles.pantalla}
      contentContainerStyle={styles.contenido}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={consulta.actualizando} onRefresh={consulta.reintentar} tintColor={VINO} />}
    >
      <EstadoLista consulta={consulta} textoCargando="Cargando el pedido…" textoVacio="" />
      {pedido ? <Contenido pedido={pedido} token={token} /> : null}
    </ScrollView>
  );
}

/** @param {{ pedido: PedidoDetalle, token: string | null }} props */
function Contenido({ pedido, token }) {
  const atrasado = estaAtrasado(pedido);
  const { especificaciones: e } = pedido;

  return (
    <>
      <View style={styles.cabecera}>
        <Text style={styles.codigo} accessibilityRole="header">{pedido.codigo}</Text>
        <Etiqueta estado={pedido.estado} />
      </View>
      <Text style={styles.cliente}>{pedido.cliente.nombreCompleto}</Text>
      <Text style={styles.detalle}>Teléfono: {pedido.cliente.telefono}</Text>
      <Text style={[styles.detalle, atrasado && styles.atrasado]}>
        {atrasado ? 'Atrasado · ' : ''}Entrega: {formatoEntrega(pedido.fechaEntrega)}
      </Text>

      <Tarjeta titulo="Producto">
        <Text style={styles.textoFuerte}>{textoProducto(pedido)}</Text>
        {e.relleno ? <Text style={styles.detalle}>Relleno: {e.relleno}</Text> : null}
        <Text style={styles.detalle}>{e.diseno}</Text>
        {pedido.notas ? <Text style={styles.detalle}>Notas: {pedido.notas}</Text> : null}
        <Text style={styles.pequeno}>Registró {pedido.registradoPor.nombre}</Text>
      </Tarjeta>

      <Tarjeta titulo="Dinero">
        <Fila etiqueta="Costo total" valor={formatoDinero(pedido.costoTotal)} />
        <Fila etiqueta="Pagado" valor={formatoDinero(pedido.montoPagado)} />
        <Fila
          etiqueta="Saldo pendiente"
          valor={pedido.estado === 'cancelado' ? 'Sin saldo' : formatoDinero(pedido.saldoPendiente)}
          resaltado={pedido.saldoPendiente > 0 && pedido.estado !== 'cancelado'}
        />
      </Tarjeta>

      <CambioEstado pedido={pedido} />
      <Pagos pedido={pedido} />
      <Imagenes pedido={pedido} token={token} />
    </>
  );
}

/** @param {{ pedido: PedidoDetalle }} props */
function CambioEstado({ pedido }) {
  const { cambiarEstadoPedido } = useNegocio();
  const [ocupado, setOcupado] = useState(false);
  const acciones = ACCIONES_ESTADO[pedido.estado] ?? [];

  if (esFinal(pedido.estado)) {
    return (
      <Tarjeta titulo="Estado">
        <Text style={styles.detalle}>
          {pedido.estado === 'entregado' ? 'El pedido ya se entregó.' : 'El pedido está cancelado.'} No admite más cambios ni pagos.
        </Text>
      </Tarjeta>
    );
  }

  /** @param {EstadoPedido} destino */
  const cambiar = async (destino) => {
    setOcupado(true);
    try {
      await cambiarEstadoPedido(pedido.id, destino);
    } catch (error) {
      Alert.alert('No se pudo cambiar el estado', error instanceof Error ? error.message : 'Inténtalo de nuevo.');
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Tarjeta titulo="Estado">
      {acciones.map(({ estado, texto }, indice) => {
        const bloqueo = motivoBloqueoEstado(pedido, estado);
        return (
          <View key={estado}>
            <Boton
              texto={texto}
              principal={indice === 0}
              deshabilitado={ocupado || Boolean(bloqueo)}
              alPresionar={() => cambiar(estado)}
            />
            {bloqueo ? <Text style={styles.pequeno}>{bloqueo}</Text> : null}
          </View>
        );
      })}
      <Boton
        texto="Cancelar pedido"
        peligro
        deshabilitado={ocupado}
        alPresionar={() => confirmar(
          'Cancelar pedido',
          `¿Cancelar ${pedido.codigo}? Es definitivo: no se podrá editar ni recibir pagos.`,
          'Cancelar pedido',
          () => void cambiar('cancelado'),
        )}
      />
    </Tarjeta>
  );
}

/** @param {{ pedido: PedidoDetalle }} props */
function Pagos({ pedido }) {
  const { registrarPago, anularPago } = useNegocio();
  const [monto, setMonto] = useState('');
  const [metodo, setMetodo] = useState(/** @type {MetodoPago} */ ('efectivo'));
  const [error, setError] = useState(/** @type {string | null} */ (null));
  const [ocupado, setOcupado] = useState(false);
  const [anulando, setAnulando] = useState(/** @type {number | null} */ (null));
  const [motivo, setMotivo] = useState('');
  const [errorMotivo, setErrorMotivo] = useState(/** @type {string | null} */ (null));
  const admitePagos = !esFinal(pedido.estado);

  const registrar = async () => {
    const encontrado = validarAbono(monto, pedido.saldoPendiente);
    setError(encontrado);
    if (encontrado) return;
    setOcupado(true);
    try {
      await registrarPago(pedido.id, { monto: parsearMonto(monto), metodo });
      setMonto('');
    } catch (fallo) {
      // Un 409 trae la regla que no se cumplió (por ejemplo, saldo cambiado por otra persona).
      setError(fallo instanceof Error ? fallo.message : 'No se pudo registrar el abono.');
    } finally {
      setOcupado(false);
    }
  };

  /** @param {Pago} pago */
  const anular = async (pago) => {
    const encontrado = validarMotivo(motivo);
    setErrorMotivo(encontrado);
    if (encontrado) return;
    setOcupado(true);
    try {
      await anularPago(pedido.id, pago.id, motivo);
      setAnulando(null);
      setMotivo('');
    } catch (fallo) {
      setErrorMotivo(fallo instanceof Error ? fallo.message : 'No se pudo anular el pago.');
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Tarjeta titulo="Pagos">
      {pedido.pagos.length === 0 ? <Text style={styles.detalle}>Todavía no hay pagos registrados.</Text> : null}

      {pedido.pagos.map((pago) => {
        const fecha = new Date(pago.fechaPago);
        const anulado = pago.anulacion !== null;
        return (
          <View key={pago.id} style={styles.pago}>
            <View style={styles.filaPago}>
              <Text style={[styles.textoFuerte, anulado && styles.tachado]}>{formatoDinero(pago.monto)}</Text>
              <Text style={styles.pequeno}>
                {anulado ? 'Anulado' : ETIQUETAS_TIPO_PAGO[pago.tipo] ?? 'Pago'} · {ETIQUETAS_METODO[pago.metodo] ?? pago.metodo}
              </Text>
            </View>
            <Text style={styles.pequeno}>
              {formatoFechaCorta(fecha)} {formatoHora(fecha)} · Recibió {pago.recibidoPor.nombre}
            </Text>
            {anulado ? (
              <Text style={styles.pequeno}>Motivo: {pago.anulacion.motivo} ({pago.anulacion.anuladoPor.nombre})</Text>
            ) : null}

            {!anulado && admitePagos && anulando !== pago.id ? (
              <Pressable
                onPress={() => {
                  setAnulando(pago.id);
                  setMotivo('');
                  setErrorMotivo(null);
                }}
                disabled={ocupado}
                accessibilityRole="button"
                accessibilityLabel={`Anular pago de ${formatoDinero(pago.monto)}`}
                style={styles.enlace}
              >
                <Text style={styles.textoEnlace}>Anular pago</Text>
              </Pressable>
            ) : null}

            {anulando === pago.id ? (
              <View style={styles.anulacion}>
                <InputTexto
                  placeholder="Ej.: monto mal escrito"
                  valor={motivo}
                  alCambiar={(texto) => {
                    setMotivo(texto);
                    setErrorMotivo(null);
                  }}
                  etiquetaAccesible="Motivo de la anulación"
                  mayusculas="sentences"
                  maxCaracteres={300}
                  editable={!ocupado}
                />
                <MensajeError texto={errorMotivo ?? undefined} />
                <View style={styles.filaBotones}>
                  <Boton texto="Confirmar anulación" peligro deshabilitado={ocupado} alPresionar={() => anular(pago)} />
                  <Boton texto="Volver" deshabilitado={ocupado} alPresionar={() => setAnulando(null)} />
                </View>
              </View>
            ) : null}
          </View>
        );
      })}

      {admitePagos && pedido.saldoPendiente > 0 ? (
        <View style={styles.formulario}>
          <Text style={styles.subtitulo}>Registrar abono</Text>
          <InputTexto
            placeholder={formatoDinero(pedido.saldoPendiente).replace('$', '')}
            valor={monto}
            alCambiar={(texto) => {
              setMonto(texto);
              setError(null);
            }}
            etiquetaAccesible="Monto del abono"
            tipoTeclado="decimal-pad"
            editable={!ocupado}
          />
          <MensajeError texto={error ?? undefined} />
          <View style={styles.opciones} accessibilityRole="radiogroup" accessibilityLabel="Forma de pago del abono">
            {METODOS_PAGO.map((opcion) => (
              <Pressable
                key={opcion}
                onPress={() => setMetodo(opcion)}
                disabled={ocupado}
                accessibilityRole="radio"
                accessibilityLabel={ETIQUETAS_METODO[opcion]}
                accessibilityState={{ checked: metodo === opcion }}
                style={[styles.opcion, metodo === opcion && styles.opcionActiva]}
              >
                <Text style={[styles.textoOpcion, metodo === opcion && styles.textoOpcionActiva]}>
                  {ETIQUETAS_METODO[opcion]}
                </Text>
              </Pressable>
            ))}
          </View>
          <Boton texto={ocupado ? 'Guardando…' : 'Registrar abono'} principal deshabilitado={ocupado} alPresionar={registrar} />
        </View>
      ) : null}
      {admitePagos && pedido.saldoPendiente <= 0 ? <Text style={styles.pagado}>Pedido pagado por completo.</Text> : null}
    </Tarjeta>
  );
}

/** @param {{ pedido: PedidoDetalle, token: string | null }} props */
function Imagenes({ pedido, token }) {
  return (
    <Tarjeta titulo="Imágenes">
      {TIPOS_IMAGEN.map((tipo) => <Foto key={tipo} pedido={pedido} tipo={tipo} token={token} />)}
    </Tarjeta>
  );
}

/**
 * Una foto del pedido. Si no hay, se puede agregar desde aquí (por ejemplo, si la subida falló al
 * registrar el pedido); si hay, se puede cambiar. Si no carga, lo dice y permite reintentar.
 * @param {{ pedido: PedidoDetalle, tipo: import('../../entidades/pedido').TipoImagen, token: string | null }} props
 */
function Foto({ pedido, tipo, token }) {
  const { ejecutar } = useNegocio();
  const [intento, setIntento] = useState(0);
  const [subiendo, setSubiendo] = useState(false);
  const [descarga, setDescarga] = useState(
    /** @type {{ clave: string | null, uri: string | null, fallo: boolean }} */ ({ clave: null, uri: null, fallo: false })
  );
  const titulo = TITULOS_IMAGEN[tipo];
  const ruta = pedido.imagenes[tipo];
  const tieneFoto = Boolean(ruta);
  // Cambia si cambia la foto (actualizadoEn), el token o se pide reintentar: entonces se descarga de nuevo.
  const clave = token && ruta ? `${pedido.id}|${tipo}|${pedido.actualizadoEn}|${token}|${intento}` : null;

  useEffect(() => {
    if (!clave) return undefined;
    let vigente = true;
    obtenerFotoLocal(pedido, tipo, token)
      .then((uri) => {
        if (vigente) setDescarga({ clave, uri, fallo: false });
      })
      .catch((error) => {
        if (__DEV__) console.warn(`[fotos] No se pudo descargar ${tipo} de ${pedido.codigo}:`, error?.message ?? error);
        if (vigente) setDescarga({ clave, uri: null, fallo: true });
      });
    return () => {
      vigente = false;
    };
    // `clave` ya resume pedido.id, tipo, actualizadoEn, token e intento.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  const reintentar = () => setIntento((n) => n + 1);
  const lista = descarga.clave === clave;
  const fallo = lista && descarga.fallo;

  /** @param {'camara' | 'galeria'} origen */
  const subir = async (origen) => {
    let imagen;
    try {
      imagen = await elegirImagen(origen);
    } catch (error) {
      Alert.alert('No se pudo adjuntar la foto', error instanceof Error ? error.message : 'Inténtalo de nuevo.');
      return;
    }
    if (!imagen) return;
    setSubiendo(true);
    try {
      // ejecutar() recarga el pedido; su nueva fecha de actualización hace descargar la foto nueva.
      await ejecutar(() => subirImagen(pedido.id, tipo, imagen));
    } catch (error) {
      Alert.alert('No se pudo subir la foto', error instanceof Error ? error.message : 'Inténtalo de nuevo.');
    } finally {
      setSubiendo(false);
    }
  };

  let contenido;
  if (!tieneFoto) {
    contenido = <Text style={styles.pequeno}>Sin foto.</Text>;
  } else if (fallo) {
    contenido = (
      <View>
        <Text style={styles.pequeno}>No se pudo cargar la foto. Revisa la conexión.</Text>
        <Boton texto="Reintentar" alPresionar={reintentar} />
      </View>
    );
  } else if (lista && descarga.uri) {
    contenido = (
      <Image
        source={{ uri: descarga.uri }}
        style={styles.imagen}
        resizeMode="contain"
        accessibilityLabel={titulo}
        onError={() => setDescarga((actual) => ({ ...actual, fallo: true }))}
      />
    );
  } else {
    contenido = <Text style={styles.pequeno}>Cargando foto…</Text>;
  }

  return (
    <View style={styles.imagenBloque}>
      <Text style={styles.subtitulo}>{titulo}</Text>
      {contenido}
      {subiendo ? <Text style={styles.pequeno}>Subiendo foto…</Text> : null}
      <View style={styles.filaBotones}>
        <Boton
          texto="Tomar foto"
          deshabilitado={subiendo}
          alPresionar={() => subir('camara')}
        />
        <Boton
          texto={tieneFoto ? 'Cambiar desde galería' : 'Elegir de galería'}
          deshabilitado={subiendo}
          alPresionar={() => subir('galeria')}
        />
      </View>
    </View>
  );
}

/** @param {{ titulo: string, children: import('react').ReactNode }} props */
function Tarjeta({ titulo, children }) {
  return (
    <View style={styles.tarjeta}>
      <Text style={styles.tituloTarjeta} accessibilityRole="header">{titulo}</Text>
      {children}
    </View>
  );
}

/** @param {{ etiqueta: string, valor: string, resaltado?: boolean }} props */
function Fila({ etiqueta, valor, resaltado = false }) {
  return (
    <View style={styles.fila} accessible accessibilityLabel={`${etiqueta}: ${valor}`}>
      <Text style={styles.detalle}>{etiqueta}</Text>
      <Text style={[styles.textoFuerte, resaltado && styles.resaltado]}>{valor}</Text>
    </View>
  );
}

const COLORES_ESTADO = {
  pendiente: { fondo: '#FCEBCB', texto: '#7A5A12' },
  en_proceso: { fondo: '#F7E5E9', texto: VINO },
  listo: { fondo: '#DCEFE0', texto: '#2E6B3F' },
  entregado: { fondo: '#E8E4E2', texto: '#4F4440' },
  cancelado: { fondo: '#E8E4E2', texto: '#4F4440' },
};

/** @param {{ estado: EstadoPedido }} props */
function Etiqueta({ estado }) {
  const colores = COLORES_ESTADO[estado];
  return (
    <View style={[styles.etiqueta, { backgroundColor: colores.fondo }]}>
      <Text style={[styles.textoEtiqueta, { color: colores.texto }]}>{ETIQUETAS_ESTADO[estado]}</Text>
    </View>
  );
}

/**
 * @param {{ texto: string, alPresionar: () => void, principal?: boolean, peligro?: boolean, deshabilitado?: boolean }} props
 */
function Boton({ texto, alPresionar, principal = false, peligro = false, deshabilitado = false }) {
  return (
    <Pressable
      onPress={alPresionar}
      disabled={deshabilitado}
      accessibilityRole="button"
      accessibilityLabel={texto}
      accessibilityState={{ disabled: deshabilitado }}
      style={({ pressed }) => [
        styles.boton,
        principal && styles.botonPrincipal,
        peligro && styles.botonPeligro,
        (deshabilitado || pressed) && styles.deshabilitado,
      ]}
    >
      <Text style={[styles.textoBoton, principal && styles.textoBotonPrincipal, peligro && styles.textoPeligro]}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: '#FDF8F5' },
  contenido: { padding: 16, paddingBottom: 40 },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  codigo: { fontSize: 24, fontWeight: 'bold', color: '#3B2A25' },
  cliente: { fontSize: 20, fontWeight: 'bold', color: '#3B2A25', marginTop: 8 },
  detalle: { fontSize: 15, lineHeight: 22, color: '#7A6A64', marginTop: 4 },
  atrasado: { color: '#B3261E', fontWeight: '600' },
  textoFuerte: { fontSize: 16, fontWeight: '600', color: '#3B2A25' },
  pequeno: { fontSize: 13, color: '#7A6A64', marginTop: 4 },
  resaltado: { color: VINO },
  tachado: { textDecorationLine: 'line-through', color: '#7A6A64' },
  tarjeta: {
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8D9D3', borderRadius: 14, padding: 16, marginTop: 16, gap: 4,
  },
  tituloTarjeta: { fontSize: 18, fontWeight: 'bold', color: '#3B2A25', marginBottom: 6 },
  subtitulo: { fontSize: 15, fontWeight: '600', color: '#3B2A25', marginBottom: 8 },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  etiqueta: { borderRadius: 14, paddingVertical: 6, paddingHorizontal: 14 },
  textoEtiqueta: { fontSize: 13, fontWeight: '600' },
  pago: { borderTopWidth: 1, borderTopColor: '#F0E6E1', paddingVertical: 10 },
  filaPago: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  enlace: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  textoEnlace: { fontSize: 14, fontWeight: '600', color: VINO },
  anulacion: { marginTop: 8 },
  filaBotones: { flexDirection: 'row', gap: 8 },
  formulario: { borderTopWidth: 1, borderTopColor: '#F0E6E1', paddingTop: 12, marginTop: 4 },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  opcion: {
    minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderWidth: 1, borderColor: '#E8D9D3',
    borderRadius: 22, backgroundColor: '#FFFFFF',
  },
  opcionActiva: { backgroundColor: '#F7E5E9', borderColor: VINO },
  textoOpcion: { fontSize: 14, color: '#3B2A25' },
  textoOpcionActiva: { color: VINO, fontWeight: 'bold' },
  pagado: { fontSize: 15, fontWeight: '600', color: '#2E6B3F', marginTop: 8 },
  imagenBloque: { marginTop: 8, paddingBottom: 8 },
  imagen: { width: '100%', height: 220, borderRadius: 10, backgroundColor: '#FDF8F5' },
  boton: {
    flexGrow: 1, minHeight: 48, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: VINO,
    borderRadius: 12, paddingHorizontal: 16, marginTop: 8,
  },
  botonPrincipal: { backgroundColor: VINO },
  botonPeligro: { borderColor: '#B3261E' },
  deshabilitado: { opacity: 0.5 },
  textoBoton: { fontSize: 15, fontWeight: '600', color: VINO },
  textoBotonPrincipal: { color: '#FFFFFF' },
  textoPeligro: { color: '#B3261E' },
});
