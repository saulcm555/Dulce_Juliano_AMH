import { useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Boton from '../components/Boton';
import Campo from '../components/Campo';
import { colores, contenidoPantalla, espacio, tipografia } from '../tema';

export default function ConfigurarServidor({ servidor, conectar, volver }) {
  const [direccion, setDireccion] = useState(servidor);
  const [error, setError] = useState('');
  const [probando, setProbando] = useState(false);
  const enviando = useRef(false);

  const guardar = async () => {
    if (enviando.current) return;
    enviando.current = true;
    setProbando(true);
    setError('');
    try {
      await conectar(direccion);
      volver();
    } catch (fallo) {
      setError(fallo.message || 'Revisa la dirección e inténtalo de nuevo.');
    } finally {
      enviando.current = false;
      setProbando(false);
    }
  };

  return (
    <SafeAreaView style={styles.pantalla}>
      <KeyboardAvoidingView style={styles.pantalla} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
          <Image source={require('../../assets/logorepo.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="Dulce Juliano" />
          <Text style={styles.titulo} accessibilityRole="header">Configurar servidor</Text>
          <Text style={styles.cuerpo}>Conecta el teléfono a la misma red que la computadora donde se ejecuta Dulce Juliano.</Text>
          <View style={styles.ayuda}>
            <Text style={styles.etiqueta}>En la computadora</Text>
            <Text style={styles.cuerpo}>Ejecuta el siguiente comando desde la carpeta del proyecto y busca «Red local».</Text>
            <Text style={styles.comando} selectable>npm run backend:start</Text>
          </View>
          <Campo etiqueta="IP o dirección del servidor" placeholder="IP de la computadora o URL HTTPS"
            valor={direccion} tipoTeclado="url" autocompletar="off" maxCaracteres={320} editable={!probando}
            alCambiar={(texto) => { setDireccion(texto); setError(''); }} error={error} />
          <Text style={styles.nota}>Si escribes solo la IP, se usará el puerto 3000. Usa HTTP solo en una red privada de confianza con datos de prueba. Para otra red, ingresa una URL HTTPS.</Text>
          <Boton texto={probando ? 'Comprobando…' : 'Probar y guardar'} icono="link-outline"
            cargando={probando} alPresionar={guardar} />
          {servidor ? <Boton texto="Cancelar" variante="secundario" alPresionar={volver} deshabilitado={probando} /> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { ...contenidoPantalla, flexGrow: 1, justifyContent: 'center', paddingVertical: espacio.xl, gap: espacio.l },
  logo: { width: 96, height: 96, alignSelf: 'center' },
  titulo: { ...tipografia.titular, color: colores.texto },
  cuerpo: { ...tipografia.cuerpo, color: colores.texto },
  ayuda: { gap: espacio.s, borderLeftWidth: 3, borderLeftColor: colores.acentoMedio, paddingLeft: espacio.m },
  etiqueta: { ...tipografia.apoyoFuerte, color: colores.textoSuave },
  comando: { ...tipografia.cuerpoFuerte, color: colores.acento },
  nota: { ...tipografia.apoyo, color: colores.textoSuave },
});
