import { useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Boton from '../components/Boton';
import Campo from '../components/Campo';
import { AMPLIACION_MAXIMA, colores, contenidoPantalla, espacio, tipografia } from '../tema';

export default function LoginScreens({ onLogin, mensajeSesion = '' }) {
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const enviando = useRef(false);

  const iniciarSesion = async () => {
    if (enviando.current) return;
    if (!correo.trim() || !clave) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }
    enviando.current = true;
    setCargando(true);
    setError('');
    try {
      await onLogin(correo, clave);
    } catch (error) {
      setError(error.message || 'No pudimos iniciar sesión. Intenta de nuevo.');
    } finally {
      enviando.current = false;
      setCargando(false);
    }
  };

  return (
    <SafeAreaView style={styles.pantalla}>
      <KeyboardAvoidingView style={styles.pantalla} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
          <Image
            source={require('../../assets/logorepo.png')}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Dulce Juliano"
          />
          <View style={styles.presentacion}>
            <Text style={styles.lema} accessibilityRole="header" maxFontSizeMultiplier={AMPLIACION_MAXIMA}>
              Cada encargo, en su lugar.
            </Text>
            <Text style={styles.descripcion}>Organiza tus pedidos, clientes y entregas en un solo lugar.</Text>
          </View>

          <Campo
            etiqueta="Tu correo"
            placeholder="usuario@ejemplo.com"
            valor={correo}
            alCambiar={setCorreo}
            tipoTeclado="email-address"
            autocompletar="email"
            editable={!cargando}
          />
          <Campo
            etiqueta="Contraseña"
            placeholder="Contraseña"
            valor={clave}
            alCambiar={setClave}
            esPassword
            autocompletar="current-password"
            editable={!cargando}
          />

          {error || mensajeSesion ? (
            <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
              {error || mensajeSesion}
            </Text>
          ) : null}
          <Boton
            texto={cargando ? 'Ingresando…' : 'Entrar a mi negocio'}
            cargando={cargando}
            alPresionar={() => { void iniciarSesion(); }}
          />

          <Text style={styles.ayuda}>
            Si olvidaste tu contraseña, contacta al administrador del negocio. Accede a tu organizador personal de pedidos.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: colores.fondo,
  },
  contenido: {
    ...contenidoPantalla,
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: espacio.xxl,
    gap: espacio.l,
  },
  logo: {
    alignSelf: 'center',
    width: 120,
    height: 120,
  },
  presentacion: {
    gap: espacio.s,
    marginBottom: espacio.s,
  },
  lema: {
    ...tipografia.titular,
    color: colores.texto,
  },
  descripcion: {
    ...tipografia.cuerpo,
    color: colores.textoSuave,
  },
  error: {
    ...tipografia.cuerpo,
    color: colores.peligro,
  },
  ayuda: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
});
