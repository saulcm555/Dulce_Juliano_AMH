import { useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Boton from '../components/Boton';
import Campo from '../components/Campo';
import { AMPLIACION_MAXIMA, colores, contenidoPantalla, espacio, tipografia } from '../tema';

export default function LoginScreens({ onLogin, mensajeSesion = '', alRegistrarse = undefined, servidor = '', cambiarServidor = undefined }) {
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
          <Text style={styles.titulo} accessibilityRole="header" maxFontSizeMultiplier={AMPLIACION_MAXIMA}>
            Iniciar sesión
          </Text>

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
            texto={cargando ? 'Ingresando…' : 'Entrar'}
            cargando={cargando}
            alPresionar={() => { void iniciarSesion(); }}
          />

          {alRegistrarse ? (
            <Boton texto="Crear cuenta con invitación" variante="secundario" deshabilitado={cargando} alPresionar={alRegistrarse} />
          ) : null}
          {servidor ? (
            <>
              <Text style={styles.servidor} selectable>{servidor}</Text>
              <Boton texto="Cambiar servidor" icono="server-outline" variante="texto" deshabilitado={cargando} alPresionar={cambiarServidor} />
            </>
          ) : null}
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
  titulo: {
    ...tipografia.titular,
    color: colores.texto,
    marginBottom: espacio.s,
  },
  error: {
    ...tipografia.cuerpo,
    color: colores.peligro,
  },
  servidor: { ...tipografia.apoyo, textAlign: 'center', color: colores.textoSuave },
});
