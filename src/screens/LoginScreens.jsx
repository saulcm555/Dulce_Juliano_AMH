import { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import BotonPrincipal from '../components/BotonPrincipal';
import InputTexto from '../components/InputTexto';

export default function LoginScreens({ onLogin }) {
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');

  const iniciarSesion = async () => {
    if (correo.trim().toLowerCase() === 'admin@dulcejuliano.com' && clave === '123456') {
      await onLogin({ correo: correo.trim().toLowerCase() });
    } else {
      Alert.alert('Error', 'Correo o clave incorrectos');
    }
  };

  return (
    <View style={styles.pantalla}>
      <Image source={require('../../assets/logorepo.png')} style={styles.logo} resizeMode="contain" />
      <Text style={styles.titulo}>Dulce Juliano</Text>
      <Text style={styles.lema}>Cada encargo, en su lugar.</Text>
      <Text style={styles.descripcion}>Accede a los pedidos compartidos con tu familia.</Text>

      <Text style={styles.etiqueta}>Correo del integrante</Text>
      <InputTexto placeholder="usuario@ejemplo.com" valor={correo} alCambiar={setCorreo} />

      <Text style={styles.etiqueta}>Contraseña</Text>
      <InputTexto placeholder="Contraseña" valor={clave} alCambiar={setClave} esPassword={true} />

      <BotonPrincipal texto="Entrar a mi negocio" alPresionar={iniciarSesion} />

      <Pressable style={styles.olvido}>
        <Text style={styles.olvidoTexto}>Olvidé mi contraseña</Text>
      </Pressable>

      <Text style={styles.aviso}>El acceso es para integrantes autorizados.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: '#FDF8F5',
    paddingHorizontal: 20,
    paddingTop: 56,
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
  olvido: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  olvidoTexto: {
    fontSize: 14,
    color: '#8E3B4D',
  },
  aviso: {
    fontSize: 12,
    color: '#7A6A64',
  },
});
