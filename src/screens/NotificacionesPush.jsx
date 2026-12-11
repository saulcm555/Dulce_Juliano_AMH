import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Boton from '../components/Boton';
import Encabezado from '../components/Encabezado';
import Seccion from '../components/Seccion';
import { configurarCanalAndroid, mostrarAviso, pushNoDisponibleEnExpoGo, solicitarPermisos } from '../servicios/notificaciones';
import { colores, contenidoPantalla, espacio, radio, tipografia } from '../tema';

const RESULTADO_AVISO = {
  enviada: 'Aviso enviado. Revisa la bandeja de notificaciones de este teléfono.',
  'sin-permiso': 'Permiso denegado. Actívalo en los ajustes del dispositivo.',
  'no-disponible': 'Los avisos están disponibles en Android y iOS.',
};

async function obtenerTokenDispositivo() {
  // El projectId lo agrega EAS en app.json (extra.eas.projectId).
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    throw new Error('Falta el projectId de EAS en app.json.');
  }

  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  return data;
}

/** @param {{ alCerrarSesion?: () => void }} props */
export default function NotificacionesPush({ alCerrarSesion }) {
  const [estado, setEstado] = useState('Todavía no se ha hecho ninguna prueba.');
  const [token, setToken] = useState('');
  const [ocupado, setOcupado] = useState(/** @type {'token' | 'aviso' | null} */ (null));

  const generarToken = async () => {
    if (Platform.OS === 'web') {
      setEstado('La generación de tokens está disponible en Android y iOS.');
      return;
    }

    if (pushNoDisponibleEnExpoGo()) {
      setEstado('Expo Go no permite generar el token en Android. Instala el APK de Dulce Juliano para generarlo.');
      return;
    }

    setOcupado('token');
    setEstado('Solicitando permisos…');

    try {
      await configurarCanalAndroid();

      const permitido = await solicitarPermisos();
      if (!permitido) {
        setEstado('Permiso denegado. Actívalo en los ajustes del dispositivo.');
        return;
      }

      setEstado('Permiso concedido. Generando token…');
      setToken(await obtenerTokenDispositivo());
      setEstado('Token generado correctamente.');
    } catch (error) {
      console.error('No se pudo generar el token de notificaciones:', error);
      const mensaje = error instanceof Error ? error.message : 'Inténtalo de nuevo.';
      setEstado(`No se pudo generar el token: ${mensaje}`);
    } finally {
      setOcupado(null);
    }
  };

  const enviarAviso = async () => {
    setOcupado('aviso');
    try {
      const resultado = await mostrarAviso({
        titulo: 'Aviso de prueba',
        cuerpo: 'Este teléfono puede recibir los avisos de Dulce Juliano.',
      });
      setEstado(RESULTADO_AVISO[resultado]);
    } catch (error) {
      console.warn('No se pudo mostrar el aviso de prueba:', error?.message ?? error);
      setEstado('No se pudo mostrar el aviso. Inténtalo de nuevo.');
    } finally {
      setOcupado(null);
    }
  };

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido}>
      <Encabezado titulo="Notificaciones" alCerrarSesion={alCerrarSesion} />
      <Text style={styles.texto}>
        Comprueba que este teléfono muestra los avisos de los pedidos.
      </Text>

      <View style={styles.estado} accessible accessibilityLiveRegion="polite">
        <Text style={styles.etiqueta}>Estado</Text>
        <Text style={styles.texto}>{estado}</Text>
      </View>
      <Boton
        texto="Enviar notificación local"
        icono="notifications-outline"
        cargando={ocupado === 'aviso'}
        deshabilitado={ocupado !== null}
        alPresionar={() => { void enviarAviso(); }}
      />

      <Seccion titulo="Token de este dispositivo">
        <Text style={styles.suave}>Identifica al teléfono para enviarle notificaciones desde fuera de la app.</Text>
        <Text style={[styles.token, !token && styles.sinToken]} selectable>
          {token || 'Token no generado aún'}
        </Text>
        <Boton
          texto="Generar token"
          variante="secundario"
          cargando={ocupado === 'token'}
          deshabilitado={ocupado !== null}
          alPresionar={() => { void generarToken(); }}
        />
      </Seccion>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
  },
  contenido: {
    ...contenidoPantalla,
    paddingBottom: espacio.xl,
    gap: espacio.l,
  },
  texto: {
    ...tipografia.cuerpo,
    color: colores.texto,
  },
  suave: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
  estado: {
    padding: espacio.l,
    gap: espacio.xs,
    borderRadius: radio.l,
    backgroundColor: colores.acentoSuave,
  },
  etiqueta: {
    ...tipografia.apoyoFuerte,
    color: colores.acento,
  },
  token: {
    ...tipografia.apoyo,
    padding: espacio.l,
    borderRadius: radio.m,
    backgroundColor: colores.hundido,
    color: colores.texto,
  },
  sinToken: {
    color: colores.textoSuave,
  },
});
