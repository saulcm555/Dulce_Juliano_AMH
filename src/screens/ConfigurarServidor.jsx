import { useRef, useState } from 'react';
import { Image, Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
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
    Keyboard.dismiss();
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
      <KeyboardAvoidingView style={styles.pantalla} behavior="padding">
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
          <Image source={require('../../assets/logorepo.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="Dulce Juliano" />
          <Text style={styles.titulo} accessibilityRole="header">Configurar servidor</Text>
          <Campo etiqueta="IP o dirección del servidor" placeholder="IP de la computadora o URL HTTPS"
            valor={direccion} tipoTeclado="url" autocompletar="off" maxCaracteres={320} editable={!probando}
            alCambiar={(texto) => { setDireccion(texto); setError(''); }} error={error} />
          <Text style={styles.nota}>Si escribes solo la IP, se usará el puerto 3000.</Text>
          <Boton texto={probando ? 'Comprobando…' : 'Probar y guardar'} icono="link-outline"
            cargando={probando} alPresionar={guardar} />
          {servidor ? <Boton texto="Cancelar" variante="secundario" alPresionar={volver} deshabilitado={probando} /> : null}
          <View style={styles.ayuda}>
            <Text style={styles.etiqueta}>¿Dónde encuentro la dirección?</Text>
            <Text style={styles.cuerpo}>Conecta ambos equipos a la misma red. En la computadora, ejecuta este comando en la carpeta del proyecto y busca «Red local».</Text>
            <Text style={styles.comando} selectable>npm run backend:start</Text>
          </View>
          <Text style={styles.nota}>Usa HTTP solo en una red privada de confianza con datos de prueba. Para otra red, ingresa una URL HTTPS.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { ...contenidoPantalla, paddingVertical: espacio.xl, gap: espacio.l },
  logo: { width: 72, height: 72, alignSelf: 'center' },
  titulo: { ...tipografia.titular, color: colores.texto },
  cuerpo: { ...tipografia.cuerpo, color: colores.texto },
  ayuda: { marginTop: espacio.m, gap: espacio.s, borderLeftWidth: 3, borderLeftColor: colores.acentoMedio, paddingLeft: espacio.m },
  etiqueta: { ...tipografia.cuerpoFuerte, color: colores.texto },
  comando: { ...tipografia.cuerpoFuerte, color: colores.acento },
  nota: { ...tipografia.apoyo, color: colores.textoSuave },
});
