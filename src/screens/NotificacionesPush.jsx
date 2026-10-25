import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';

export default function NotificacionesPush() {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.titulo}>Panel de Notificaciones</Text>

      <View style={styles.tarjeta}>
        <Text style={styles.etiqueta}>Estado de la Solicitud:</Text>
        <Text style={styles.textoEstado}>Esperando notificaciones...</Text>
      </View>

      <View style={styles.tarjeta}>
        <Text style={styles.etiqueta}>Token de Dispositivo:</Text>
        <Text style={styles.textoToken}>Token no generado aún</Text>
      </View>

      <View style={styles.contenedorBotones}>
        <TouchableOpacity style={styles.botonSecundario}>
          <Text style={styles.textoBotonSecundario}>Generar Token</Text>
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
});