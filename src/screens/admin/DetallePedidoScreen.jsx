import { useEffect, useState } from 'react';
import {
  Alert, Image, Platform, RefreshControl, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import EliminarPedido from '../../components/EliminarPedido';
import EditarPedido from '../../components/EditarPedido';
import Boton from '../../components/Boton';
import Campo from '../../components/Campo';
import EstadoLista from '../../components/EstadoLista';
import EtiquetaEstado from '../../components/EtiquetaEstado';
import Opciones from '../../components/Opciones';
import Seccion from '../../components/Seccion';
import { useSesion } from '../../contexto/AccesoLocal';
import { useNegocio } from '../../contexto/NegocioContext';
import { usePedido } from '../../hooks/useDatosNegocio';
import { obtenerFotoLocal } from '../../servicios/fotosPedido';
import { subirImagen, TIPOS_IMAGEN } from '../../servicios/pedidos';
import { elegirImagen } from '../../servicios/seleccionImagen';
import { obtenerToken } from '../../servicios/tokenSesion';
import { colores, contenidoPantalla, espacio, radio, tipografia } from '../../tema';
import {
  ACCIONES_ESTADO, esFinal, ETIQUETAS_TIPO_PAGO, motivoBloqueoEstado, validarAbono, validarMotivo,
} from '../../utils/detallePedido';
import {
  conMayuscula, estaAtrasado, formatoDia, formatoDinero, formatoFechaCorta, formatoHora, textoProducto,
} from '../../utils/formato';
import { ETIQUETAS_METODO, METODOS_PAGO, parsearMonto } from '../../utils/formularioPedido';

/** @typedef {import('../../entidades/pedido').PedidoDetalle} PedidoDetalle */
/** @typedef {import('../../entidades/pedido').EstadoPedido} EstadoPedido */
/** @typedef {import('../../entidades/pago').Pago} Pago */
/** @typedef {import('../../entidades/pago').MetodoPago} MetodoPago */

const FORMAS_DE_PAGO = METODOS_PAGO.map((metodo) => ({ valor: metodo, texto: ETIQUETAS_METODO[metodo] }));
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
 * @param {{ id: number, alEliminar?: () => void }} props
 */
export default function DetallePedidoScreen({ id, alEliminar }) {
  const administra = useSesion()?.usuario?.rol === 'admin';
  const consulta = usePedido(id);
  const [edicion, editar] = useState(null);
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
      refreshControl={<RefreshControl refreshing={consulta.actualizando} onRefresh={consulta.reintentar} tintColor={colores.acento} />}
    >
      <EstadoLista consulta={consulta} textoCargando="Cargando el pedido…" textoVacio="" />
      {pedido && !esFinal(pedido.estado) ? <Boton texto="Editar pedido" variante="secundario" alPresionar={() => editar(pedido)} /> : null}
      {edicion ? <EditarPedido pedido={edicion} alCerrar={() => editar(null)} recargar={consulta.reintentar} /> : null}
      {pedido ? <Contenido pedido={pedido} token={token} /> : null}
      {administra && pedido && !esFinal(pedido.estado) && !pedido.pagos.length ? (
        <EliminarPedido pedido={pedido} alEliminar={alEliminar ?? consulta.reintentar} />
      ) : null}
    </ScrollView>
  );
}

/** @param {{ pedido: PedidoDetalle, token: string | null }} props */
function Contenido({ pedido, token }) {
  const { ocupado, cambiar } = useCambioEstado(pedido);
  const atrasado = estaAtrasado(pedido);
  const entrega = new Date(pedido.fechaEntrega);
  const { especificaciones: e } = pedido;

  return (
    <>
      <View style={styles.cabecera}>
        <EtiquetaEstado estado={pedido.estado} />
        <Text style={styles.cliente} accessibilityRole="header">{pedido.cliente.nombreCompleto}</Text>
        <Text style={[styles.entrega, atrasado && styles.atrasado]}>
          {atrasado ? 'Atrasado · ' : 'Entrega · '}{conMayuscula(formatoDia(entrega))}, {formatoHora(entrega)}
        </Text>
        <Text style={styles.suave} selectable>Teléfono: {pedido.cliente.telefono}</Text>
      </View>

      <Dinero pedido={pedido} />
      <CambioEstado pedido={pedido} ocupado={ocupado} alCambiar={cambiar} />

      <Seccion titulo="Producto">
        <Text style={styles.cuerpo}>{textoProducto(pedido)}</Text>
        {e.relleno ? <Text style={styles.cuerpo}>Relleno: {e.relleno}</Text> : null}
        <Text style={styles.cuerpo}>{e.diseno}</Text>
        {pedido.notas ? <Text style={styles.cuerpo}>Notas: {pedido.notas}</Text> : null}
      </Seccion>

      <Pagos pedido={pedido} />
      <Imagenes pedido={pedido} token={token} />

      {esFinal(pedido.estado) ? null : (
        <Boton
          texto="Cancelar pedido"
          variante="peligro"
          deshabilitado={ocupado}
          alPresionar={() => confirmar(
            'Cancelar pedido',
            `¿Cancelar ${pedido.codigo}? Es definitivo: no se podrá editar ni recibir pagos.`,
            'Cancelar pedido',
            () => void cambiar('cancelado'),
          )}
        />
      )}
    </>
  );
}

/** Lo que falta por cobrar, destacado, y de dónde sale. @param {{ pedido: PedidoDetalle }} props */
function Dinero({ pedido }) {
  const cancelado = pedido.estado === 'cancelado';
  const debe = pedido.saldoPendiente > 0 && !cancelado;
  const saldo = cancelado ? 'Sin saldo' : formatoDinero(pedido.saldoPendiente);

  return (
    <View style={styles.dinero}>
      <View accessible accessibilityLabel={`Saldo pendiente: ${saldo}`}>
        <Text style={styles.etiquetaDinero}>Saldo pendiente</Text>
        <Text
          style={[styles.saldo, debe && styles.saldoPendiente]}
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.2}
        >
          {saldo}
        </Text>
      </View>
      <Fila etiqueta="Costo total" valor={formatoDinero(pedido.costoTotal)} />
      <Fila etiqueta="Pagado" valor={formatoDinero(pedido.montoPagado)} />
    </View>
  );
}

/** @param {PedidoDetalle} pedido */
function useCambioEstado(pedido) {
  const { cambiarEstadoPedido } = useNegocio();
  const [ocupado, setOcupado] = useState(false);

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

  return { ocupado, cambiar };
}

/** @param {{ pedido: PedidoDetalle, ocupado: boolean, alCambiar: (destino: EstadoPedido) => void }} props */
function CambioEstado({ pedido, ocupado, alCambiar }) {
  if (esFinal(pedido.estado)) {
    return (
      <Text style={styles.cuerpo}>
        {pedido.estado === 'entregado' ? 'El pedido ya se entregó.' : 'El pedido está cancelado.'} No admite más cambios ni pagos.
      </Text>
    );
  }

  return (
    <View style={styles.acciones}>
      {(ACCIONES_ESTADO[pedido.estado] ?? []).map(({ estado, texto }, indice) => {
        const bloqueo = motivoBloqueoEstado(pedido, estado);
        return (
          <View key={estado} style={styles.accion}>
            <Boton
              texto={texto}
              variante={indice === 0 ? 'primario' : 'secundario'}
              deshabilitado={ocupado || Boolean(bloqueo)}
              alPresionar={() => alCambiar(estado)}
            />
            {bloqueo ? <Text style={styles.suave}>{bloqueo}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

/** @param {{ pedido: PedidoDetalle }} props */
function Pagos({ pedido }) {
  const administra = useSesion()?.usuario?.rol === 'admin';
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
    <Seccion titulo="Pagos">
      {pedido.pagos.length === 0 ? <Text style={styles.suave}>Todavía no hay pagos registrados.</Text> : null}

      {pedido.pagos.map((pago) => {
        const fecha = new Date(pago.fechaPago);
        const anulado = pago.anulacion !== null;
        return (
          <View key={pago.id} style={styles.pago}>
            <View style={styles.fila}>
              <Text style={[styles.monto, anulado && styles.tachado]}>{formatoDinero(pago.monto)}</Text>
              <Text style={styles.suave}>
                {anulado ? 'Anulado' : ETIQUETAS_TIPO_PAGO[pago.tipo] ?? 'Pago'} · {ETIQUETAS_METODO[pago.metodo] ?? pago.metodo}
              </Text>
            </View>
            <Text style={styles.suave}>
              {formatoFechaCorta(fecha)} {formatoHora(fecha)} · Recibió {pago.recibidoPor.nombre}
            </Text>
            {anulado ? (
              <Text style={styles.suave}>Motivo: {pago.anulacion.motivo} ({pago.anulacion.anuladoPor.nombre})</Text>
            ) : null}

            {administra && !anulado && admitePagos && anulando !== pago.id ? (
              <Boton
                texto="Anular pago"
                etiqueta={`Anular pago de ${formatoDinero(pago.monto)}`}
                variante="texto"
                deshabilitado={ocupado}
                alPresionar={() => {
                  setAnulando(pago.id);
                  setMotivo('');
                  setErrorMotivo(null);
                }}
              />
            ) : null}

            {administra && anulando === pago.id ? (
              <View style={styles.anulacion}>
                <Campo
                  etiqueta="Motivo de la anulación"
                  placeholder="Ej.: monto mal escrito"
                  valor={motivo}
                  alCambiar={(texto) => {
                    setMotivo(texto);
                    setErrorMotivo(null);
                  }}
                  error={errorMotivo}
                  mayusculas="sentences"
                  maxCaracteres={300}
                  editable={!ocupado}
                />
                <View style={styles.filaBotones}>
                  <Boton
                    texto="Confirmar anulación"
                    variante="peligro"
                    estilo={styles.botonFlexible}
                    deshabilitado={ocupado}
                    alPresionar={() => anular(pago)}
                  />
                  <Boton
                    texto="Volver"
                    variante="secundario"
                    estilo={styles.botonFlexible}
                    deshabilitado={ocupado}
                    alPresionar={() => setAnulando(null)}
                  />
                </View>
              </View>
            ) : null}
          </View>
        );
      })}

      {admitePagos && pedido.saldoPendiente > 0 ? (
        <View style={styles.formulario}>
          <Campo
            etiqueta="Monto del abono"
            placeholder={formatoDinero(pedido.saldoPendiente).replace('$', '')}
            valor={monto}
            alCambiar={(texto) => {
              setMonto(texto);
              setError(null);
            }}
            error={error}
            tipoTeclado="decimal-pad"
            editable={!ocupado}
          />
          <Opciones
            opciones={FORMAS_DE_PAGO}
            elegido={metodo}
            etiqueta="Forma de pago del abono"
            alElegir={(elegido) => setMetodo(elegido)}
            deshabilitado={ocupado}
          />
          <Boton
            texto={ocupado ? 'Guardando…' : 'Registrar abono'}
            icono="cash-outline"
            variante="secundario"
            deshabilitado={ocupado}
            alPresionar={registrar}
          />
        </View>
      ) : null}
      {admitePagos && pedido.saldoPendiente <= 0 ? <Text style={styles.pagado}>Pedido pagado por completo.</Text> : null}
    </Seccion>
  );
}

/** @param {{ pedido: PedidoDetalle, token: string | null }} props */
function Imagenes({ pedido, token }) {
  return (
    <Seccion titulo="Imágenes">
      {TIPOS_IMAGEN.map((tipo) => <Foto key={tipo} pedido={pedido} tipo={tipo} token={token} />)}
    </Seccion>
  );
}

/**
 * Una foto del pedido. Si no hay, se puede agregar desde aquí (por ejemplo, si la subida falló al
 * registrar el pedido); si hay, se puede cambiar. Si no carga, lo dice y permite reintentar.
 * @param {{ pedido: PedidoDetalle, tipo: import('../../entidades/pedido').TipoImagen, token: string | null }} props
 */
function Foto({ pedido, tipo, token }) {
  const cuenta = useSesion()?.usuario?.id;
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
    obtenerFotoLocal(pedido, tipo, token, cuenta)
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
    contenido = <Text style={styles.suave}>Sin foto.</Text>;
  } else if (fallo) {
    contenido = (
      <View>
        <Text style={styles.suave}>No se pudo cargar la foto. Revisa la conexión.</Text>
        <Boton texto="Reintentar" variante="texto" icono="refresh" alPresionar={reintentar} />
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
    contenido = <Text style={styles.suave}>Cargando foto…</Text>;
  }

  return (
    <View style={styles.foto}>
      <Text style={styles.tituloFoto}>{titulo}</Text>
      {contenido}
      {subiendo ? <Text style={styles.suave}>Subiendo foto…</Text> : null}
      <View style={styles.filaBotones}>
        <Boton
          texto="Tomar foto"
          variante="secundario"
          icono="camera-outline"
          estilo={styles.botonFlexible}
          deshabilitado={subiendo}
          alPresionar={() => subir('camara')}
        />
        <Boton
          texto={tieneFoto ? 'Cambiar desde galería' : 'Elegir de galería'}
          variante="secundario"
          icono="images-outline"
          estilo={styles.botonFlexible}
          deshabilitado={subiendo}
          alPresionar={() => subir('galeria')}
        />
      </View>
    </View>
  );
}

/** @param {{ etiqueta: string, valor: string }} props */
function Fila({ etiqueta, valor }) {
  return (
    <View style={styles.fila} accessible accessibilityLabel={`${etiqueta}: ${valor}`}>
      <Text style={styles.etiquetaDinero}>{etiqueta}</Text>
      <Text style={styles.monto}>{valor}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { ...contenidoPantalla, paddingTop: espacio.s, paddingBottom: espacio.xxl, gap: espacio.xl },

  cabecera: { gap: espacio.xs },
  cliente: { ...tipografia.titular, color: colores.texto },
  entrega: { ...tipografia.cuerpoFuerte, color: colores.texto },
  atrasado: { color: colores.peligro },

  cuerpo: { ...tipografia.cuerpo, color: colores.texto },
  suave: { ...tipografia.apoyo, color: colores.textoSuave },
  fila: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: espacio.m },
  monto: { ...tipografia.monto, color: colores.texto },

  dinero: { backgroundColor: colores.acentoSuave, borderRadius: radio.l, padding: espacio.l, gap: espacio.xs },
  etiquetaDinero: { ...tipografia.cuerpo, color: colores.texto },
  saldo: { ...tipografia.cifra, color: colores.exito },
  saldoPendiente: { color: colores.acento },

  acciones: { gap: espacio.m },
  accion: { gap: espacio.xs },

  pago: { gap: espacio.xs, paddingBottom: espacio.m, borderBottomWidth: 1, borderBottomColor: colores.borde },
  tachado: { textDecorationLine: 'line-through', color: colores.textoSuave },
  anulacion: { gap: espacio.m, paddingVertical: espacio.s },
  formulario: { gap: espacio.m },
  pagado: { ...tipografia.cuerpoFuerte, color: colores.exito },

  foto: { gap: espacio.s, marginBottom: espacio.m },
  tituloFoto: { ...tipografia.cuerpoFuerte, color: colores.texto },
  imagen: { width: '100%', height: 220, borderRadius: radio.m, backgroundColor: colores.hundido },
  filaBotones: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
  botonFlexible: { flexGrow: 1 },
});
