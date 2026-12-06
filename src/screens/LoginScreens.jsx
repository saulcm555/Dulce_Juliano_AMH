import { useRef, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import BotonPrincipal from '../components/BotonPrincipal';
import InputTexto from '../components/InputTexto';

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
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView style={{ backgroundColor: '#FDF8F5' }} contentContainerStyle={styles.pantalla} keyboardShouldPersistTaps="handled">
      <Image source={require('../../assets/logorepo.png')} style={styles.logo} resizeMode="contain" />
      <Text style={styles.titulo}>Dulce Juliano</Text>
      <Text style={styles.lema}>Cada encargo, en su lugar.</Text>
      <Text style={styles.descripcion}>Accede a los pedidos compartidos con tu familia.</Text>

      <Text style={styles.etiqueta}>Correo del integrante</Text>
      <InputTexto placeholder="usuario@ejemplo.com" valor={correo} alCambiar={setCorreo}
        etiquetaAccesible="Correo del integrante" tipoTeclado="email-address" autocompletar="email" editable={!cargando} />

      <Text style={styles.etiqueta}>Contraseña</Text>
      <InputTexto placeholder="Contraseña" valor={clave} alCambiar={setClave} esPassword={true}
        etiquetaAccesible="Contraseña" autocompletar="current-password" editable={!cargando} />

      {!!(error || mensajeSesion) && <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">{error || mensajeSesion}</Text>}
      {cargando && <ActivityIndicator color="#8E3B4D" accessibilityLabel="Ingresando" style={{ marginBottom: 12 }} />}
      <BotonPrincipal texto={cargando ? 'Ingresando…' : 'Entrar a mi negocio'} alPresionar={() => { void iniciarSesion(); }} deshabilitado={cargando} />

      <Text style={styles.ayuda}>Si olvidaste tu contraseña, contacta al administrador del negocio.</Text>

      <Text style={styles.aviso}>El acceso es para integrantes autorizados.</Text>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flexGrow: 1,
    backgroundColor: '#FDF8F5',
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 32,
  },
  logo: {
    width: 112,
    height: 112,
    alignSelf: 'center',
    marginBottom: 16,
  },
  titulo: {
    fontSize: 34,
    fontWeight: 'bold',
    fontFamily: 'serif',
    color: '#3B2A25',
    textAlign: 'center',
    marginBottom: 16,
  },
  lema: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3B2A25',
    marginBottom: 12,
  },
  descripcion: {
    fontSize: 14,
    color: '#7A6A64',
    marginBottom: 20,
  },
  etiqueta: {
    fontSize: 15,
    fontWeight: '600',
    color: '#3B2A25',
    marginBottom: 8,
  },
  ayuda: {
    marginVertical: 20,
    fontSize: 14,
    color: '#8E3B4D',
  },
  aviso: {
    fontSize: 12,
    color: '#7A6A64',
  },
  error: { fontSize: 15, color: '#8E3B4D', marginBottom: 16 },
});
