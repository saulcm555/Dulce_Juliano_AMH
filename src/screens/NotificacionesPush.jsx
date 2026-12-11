import { colores, contenidoPantalla, espacio, radio, tipografia, ALTO_TACTIL } from '../tema';
import { BottomSheet, Host } from '@expo/ui';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { ActivityIndicator, FlatList, Linking, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useCallback, useMemo, useState } from 'react';
import Pestanas from '../components/Pestanas';
import FilaNotificacion from '../components/FilaNotificacion';
import { useRecordatorios } from '../contexto/RecordatoriosContext';
import { configurarCanalAndroid, solicitarPermisos } from '../servicios/notificaciones';
import { filtrarAvisos } from '../utils/bandejaNotificaciones';

const POR_PAGINA = 15;
const FILTROS = ['Todas', 'Sin leer', 'Hoy'];
export default function NotificacionesPush({ alAbrirPedido, alCerrarSesion = undefined }) {
  const recordatorios = useRecordatorios();
  return <BandejaNotificaciones recordatorios={recordatorios} alAbrirPedido={alAbrirPedido} alCerrarSesion={alCerrarSesion} />;
}

export function BandejaNotificaciones({ recordatorios, alAbrirPedido, alCerrarSesion = undefined }) {
  const { consulta, bandeja, ahora, habilitados, cambiarHabilitados, dispositivo, error, refrescar } = recordatorios;
  const { avisos, marcarLeidas, borrar, restaurar } = bandeja;
  const [filtro, setFiltro] = useState('Todas');
  const [busqueda, setBusqueda] = useState('');
  const [pagina, setPagina] = useState(0);
  const [opciones, setOpciones] = useState(false);
  const [deshechos, setDeshechos] = useState([]);
  const [ocupado, setOcupado] = useState(false);
  const [errorPermiso, setErrorPermiso] = useState('');
  const sinLeer = avisos.filter((aviso) => !aviso.leida).length;
  const filtradas = useMemo(() => filtrarAvisos(avisos, filtro, busqueda, ahora), [avisos, filtro, busqueda, ahora]);
  const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const actual = Math.min(pagina, paginas - 1);
  const visibles = filtradas.slice(actual * POR_PAGINA, (actual + 1) * POR_PAGINA);
  const alBorrar = useCallback((aviso) => { borrar([aviso.id]); setDeshechos([aviso]); }, [borrar]);
  const alLeer = useCallback((aviso) => marcarLeidas([aviso.id]), [marcarLeidas]);
  const alAbrir = useCallback((aviso) => {
    marcarLeidas([aviso.id]);
    alAbrirPedido({ id: aviso.pedidoId });
  }, [marcarLeidas, alAbrirPedido]);
  const borrarTodo = () => { setDeshechos(avisos); borrar(avisos.map((aviso) => aviso.id)); };
  const gestionarPermisos = async () => {
    setOcupado(true);
    setErrorPermiso('');
    try {
      if (dispositivo.permiso?.granted || dispositivo.permiso?.canAskAgain === false) await Linking.openSettings();
      else { await configurarCanalAndroid(); await solicitarPermisos(); }
      refrescar();
    } catch { setErrorPermiso('No se pudo abrir la configuración. Reintenta.'); }
    finally { setOcupado(false); }
  };
  const cargando = bandeja.cargando || consulta.estado === 'cargando';
  const fallo = bandeja.error || error || consulta.error;
  return (
    <GestureHandlerRootView style={styles.pantalla}>
      <View style={styles.cuerpo}>
        <View style={styles.cabecera}>
          <View style={styles.titulos}><Text accessibilityRole="header" style={styles.titulo}>Notificaciones</Text>
            {sinLeer > 0 && <Text style={styles.contador}>{sinLeer} sin leer</Text>}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Borrar todas las notificaciones" disabled={!avisos.length} onPress={borrarTodo} style={styles.iconoBoton}>
            <Ionicons name="trash-outline" size={22} color={avisos.length ? colores.acento : colores.bordeCampo} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Opciones de notificaciones" onPress={() => setOpciones(true)} style={styles.iconoBoton}>
            <Ionicons name="ellipsis-horizontal" size={24} color={colores.texto} />
          </Pressable>
        </View>
        <View style={styles.busqueda}>
          <Ionicons name="search-outline" size={20} color={colores.textoSuave} />
          <TextInput value={busqueda} onChangeText={(texto) => { setBusqueda(texto); setPagina(0); }} placeholder="Buscar aviso o pedido" placeholderTextColor={colores.textoSuave} accessibilityLabel="Buscar notificaciones" style={styles.input} returnKeyType="search" />
          {!!busqueda && <Pressable accessibilityRole="button" accessibilityLabel="Limpiar búsqueda" onPress={() => { setBusqueda(''); setPagina(0); }} style={styles.limpiar}><Ionicons name="close-circle" size={20} color={colores.textoSuave} /></Pressable>}
        </View>
        <Pestanas opciones={FILTROS.map((valor) => ({ valor }))} elegida={filtro} alElegir={(valor) => { setFiltro(valor); setPagina(0); }} etiqueta="Filtrar notificaciones" estilo={styles.filtros} />
        {!!fallo && <View style={styles.fallo}><Text style={styles.error}>{fallo}</Text><Pressable accessibilityRole="button" onPress={refrescar} style={styles.iconoBoton}><Text style={styles.enlace}>Reintentar</Text></Pressable></View>}
        <FlatList key={`${filtro}:${actual}:${busqueda}`} data={visibles} keyExtractor={(aviso) => aviso.id}
          renderItem={({ item }) => <FilaNotificacion aviso={item} alAbrir={alAbrir} alBorrar={alBorrar} alLeer={alLeer} />}
          contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled"
          refreshing={consulta.actualizando} onRefresh={refrescar} contentContainerStyle={!visibles.length && styles.listaVacia}
          ListEmptyComponent={<View style={styles.vacio}>{cargando && !fallo ? <ActivityIndicator color={colores.acento} accessibilityLabel="Cargando notificaciones" /> : <><Ionicons name="notifications-outline" size={34} color={colores.textoSuave} /><Text style={styles.vacioTitulo}>{fallo ? 'No pudimos cargar los avisos' : filtro === 'Sin leer' && !busqueda ? 'Estás al día' : busqueda || filtro !== 'Todas' ? 'Sin resultados' : 'No tienes notificaciones'}</Text></>}</View>}
          ListFooterComponent={filtradas.length > POR_PAGINA ? <View style={styles.paginacion}>
            <Pressable accessibilityRole="button" accessibilityLabel="Página anterior" disabled={actual === 0} onPress={() => setPagina(actual - 1)} style={styles.iconoBoton}><Ionicons name="chevron-back" size={22} color={actual === 0 ? colores.bordeCampo : colores.acento} /></Pressable>
            <Text accessibilityLiveRegion="polite" style={styles.pagina}>{actual + 1} de {paginas} · {filtradas.length} avisos</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Página siguiente" disabled={actual === paginas - 1} onPress={() => setPagina(actual + 1)} style={styles.iconoBoton}><Ionicons name="chevron-forward" size={22} color={actual === paginas - 1 ? colores.bordeCampo : colores.acento} /></Pressable>
          </View> : null} />
        {deshechos.length > 0 && <View style={styles.snackbar} accessibilityLiveRegion="polite">
          <Text style={styles.snackTexto}>{deshechos.length === 1 ? 'Aviso borrado' : `${deshechos.length} avisos borrados`}</Text>
          <Pressable accessibilityRole="button" onPress={() => { restaurar(deshechos); setDeshechos([]); }} style={styles.snackAccion}><Text style={styles.deshacer}>Deshacer</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Cerrar aviso de borrado" onPress={() => setDeshechos([])} style={styles.iconoBoton}><Ionicons name="close" size={18} color={colores.sobreAcento} /></Pressable>
        </View>}
      </View>
      {opciones && <Host style={styles.host}><BottomSheet isPresented onDismiss={() => setOpciones(false)} containerColor={colores.fondo}>
        <View style={styles.opciones}>
          <Text accessibilityRole="header" style={styles.opcionesTitulo}>Opciones</Text>
          <Pressable disabled={!sinLeer} accessibilityRole="button" onPress={() => { marcarLeidas(avisos.map((aviso) => aviso.id)); setOpciones(false); }} style={styles.opcion}><Ionicons name="checkmark-done-outline" size={22} color={colores.acento} /><Text style={styles.textoOpcion}>Marcar todas como leídas</Text></Pressable>
          {Platform.OS !== 'web' && <>
            <Pressable accessibilityRole="button" disabled={ocupado} onPress={async () => { await cambiarHabilitados(!habilitados); }} style={styles.opcion}><Ionicons name={habilitados ? 'notifications-off-outline' : 'notifications-outline'} size={22} color={colores.acento} /><Text style={styles.textoOpcion}>{habilitados ? 'Pausar recordatorios' : 'Reanudar recordatorios'}</Text></Pressable>
            <Pressable accessibilityRole="button" disabled={ocupado} onPress={gestionarPermisos} style={styles.opcion}><Ionicons name="settings-outline" size={22} color={colores.acento} /><Text style={styles.textoOpcion}>Ajustes del dispositivo</Text></Pressable>
          </>}
          {alCerrarSesion && <Pressable accessibilityRole="button" onPress={() => { setOpciones(false); void alCerrarSesion(); }} style={styles.opcion}><Ionicons name="log-out-outline" size={22} color={colores.textoSuave} /><Text style={styles.textoOpcion}>Cerrar sesión</Text></Pressable>}
          {!!errorPermiso && <Text accessibilityRole="alert" style={styles.error}>{errorPermiso}</Text>}
          <Pressable accessibilityRole="button" onPress={() => setOpciones(false)} style={styles.opcion}><Text style={styles.enlace}>Cerrar</Text></Pressable>
        </View>
      </BottomSheet></Host>}
    </GestureHandlerRootView>
  );
}
const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  cuerpo: { flex: 1, width: '100%', maxWidth: contenidoPantalla.maxWidth, alignSelf: 'center' },
  cabecera: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: contenidoPantalla.paddingHorizontal, paddingTop: 20, paddingBottom: 16 },
  titulos: { flex: 1, minWidth: 0, gap: 4 },
  titulo: { ...tipografia.titular, color: colores.texto, flexShrink: 1 },
  contador: { ...tipografia.apoyo, color: colores.acento },
  iconoBoton: { minWidth: 48, minHeight: ALTO_TACTIL, alignItems: 'center', justifyContent: 'center' },
  busqueda: { marginHorizontal: 20, flexDirection: 'row', alignItems: 'center', minHeight: ALTO_TACTIL, backgroundColor: colores.hundido, borderRadius: radio.m, paddingLeft: 14, gap: 10 },
  input: { flex: 1, minWidth: 0, paddingVertical: 12, ...tipografia.apoyo, color: colores.texto },
  limpiar: { minWidth: 44, minHeight: ALTO_TACTIL, alignItems: 'center', justifyContent: 'center' },
  filtros: { marginHorizontal: contenidoPantalla.paddingHorizontal, marginVertical: espacio.l },
  listaVacia: { flexGrow: 1 },
  vacio: { paddingVertical: 64, paddingHorizontal: 24, alignItems: 'center', gap: 16 },
  vacioTitulo: { ...tipografia.cuerpo, color: colores.textoSuave, textAlign: 'center' },
  paginacion: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: contenidoPantalla.paddingHorizontal, paddingVertical: 12 },
  pagina: { ...tipografia.apoyo, color: colores.textoSuave },
  fallo: { marginHorizontal: 20, marginBottom: 12, gap: espacio.s },
  error: { ...tipografia.apoyo, color: colores.peligro },
  enlace: { color: colores.acento, ...tipografia.apoyo, fontFamily: tipografia.apoyoFuerte.fontFamily },
  snackbar: { margin: 12, paddingLeft: 16, backgroundColor: colores.texto, borderRadius: radio.m, flexDirection: 'row', alignItems: 'center' },
  snackTexto: { flex: 1, ...tipografia.apoyo, color: colores.sobreAcento },
  snackAccion: { minHeight: ALTO_TACTIL, paddingHorizontal: 12, justifyContent: 'center' },
  deshacer: { ...tipografia.apoyo, color: colores.sobreAcentoSuave },
  host: { position: 'absolute', width: '100%', height: '100%' },
  opciones: { padding: 20, paddingBottom: 32, gap: espacio.s },
  opcionesTitulo: { ...tipografia.seccion, color: colores.texto, marginBottom: 8 },
  opcion: { flexDirection: 'row', alignItems: 'center', gap: espacio.m, minHeight: 52, paddingVertical: 12 },
  textoOpcion: { ...tipografia.cuerpo, color: colores.texto, flexShrink: 1 },
});
