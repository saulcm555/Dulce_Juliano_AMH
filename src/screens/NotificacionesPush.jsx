import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform } from 'react-native';

// Android exige un canal para mostrar notificaciones y para que aparezca el aviso de permisos.
async function configurarCanalAndroid() {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync('pedidos', {
    name: 'Pedidos',
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#722F37',
  });
}

async function solicitarPermisos() {
  const { status: estadoActual } = await Notifications.getPermissionsAsync();
  if (estadoActual === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

async function obtenerTokenDispositivo() {
  // El projectId lo agrega EAS en app.json (extra.eas.projectId).
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    throw new Error('Falta el projectId de EAS en app.json.');
  }

  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  return data;
}

export default function NotificacionesPush() {
  const [estado, setEstado] = useState('Esperando notificaciones...');
  const [token, setToken] = useState('');
  const [generando, setGenerando] = useState(false);

  const generarToken = async () => {
    setGenerando(true);
    setEstado('Solicitando permisos...');

    try {
      await configurarCanalAndroid();

      const permitido = await solicitarPermisos();
      if (!permitido) {
        setEstado('Permiso denegado. Actívalo en los ajustes del dispositivo.');
        return;
      }

      setEstado('Permiso concedido. Generando token...');
      setToken(await obtenerTokenDispositivo());
      setEstado('Token generado correctamente.');
    } catch (error) {
      console.error('No se pudo generar el token de notificaciones:', error);
      setEstado(`No se pudo generar el token: ${error.message}`);
    } finally {
      setGenerando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.titulo}>Panel de Notificaciones</Text>

      <View style={styles.tarjeta}>
        <Text style={styles.etiqueta}>Estado de la Solicitud:</Text>
        <Text style={styles.textoEstado}>{estado}</Text>
      </View>

      <View style={styles.tarjeta}>
        <Text style={styles.etiqueta}>Token de Dispositivo:</Text>
        <Text style={styles.textoToken} selectable>
          {token || 'Token no generado aún'}
        </Text>
      </View>

      <View style={styles.contenedorBotones}>
        <TouchableOpacity
          style={[styles.botonSecundario, generando && styles.deshabilitado]}
          onPress={generarToken}
          disabled={generando}
        >
          <Text style={styles.textoBotonSecundario}>
            {generando ? 'Generando...' : 'Generar Token'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.botonPrincipal}>
          <Text style={styles.textoBotonPrincipal}>Enviar Notificación Local</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#F9F6F0',
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#722F37',
    marginBottom: 30,
  },
  tarjeta: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
    borderLeftWidth: 5,
    borderLeftColor: '#722F37',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  etiqueta: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 5,
  },
  textoEstado: {
    fontSize: 16,
    color: '#666666',
    fontStyle: 'italic',
  },
  textoToken: {
    fontSize: 14,
    color: '#722F37',
    backgroundColor: '#F5EBEB',
    padding: 10,
    borderRadius: 5,
    marginTop: 5,
  },
  contenedorBotones: {
    width: '100%',
    marginTop: 10,
  },
  botonPrincipal: {
    backgroundColor: '#722F37',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 15,
  },
  textoBotonPrincipal: {
    color: '#F9F6F0',
    fontSize: 16,
    fontWeight: 'bold',
  },
  botonSecundario: {
    backgroundColor: '#F9F6F0',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#722F37',
  },
  textoBotonSecundario: {
    color: '#722F37',
    fontSize: 16,
    fontWeight: 'bold',
  },
  deshabilitado: {
    opacity: 0.5,
  },
});