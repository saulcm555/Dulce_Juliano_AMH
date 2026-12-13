import { useRef, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { router } from 'expo-router';
import Boton from '../components/Boton';
import Campo from '../components/Campo';
import MensajeError from '../components/MensajeError';
import { registrarPersonal } from '../servicios/autenticacion';
import { colores, contenidoPantalla, espacio, tipografia } from '../tema';

export default function Registro() {
  const [datos, setDatos] = useState({ nombre: '', correo: '', password: '', codigo: '' });
  const [errores, setErrores] = useState(/** @type {Record<string, string>} */ ({}));
  const [estado, setEstado] = useState('inicio');
  const enviando = useRef(false);
  const ingresar = () => router.canGoBack() ? router.back() : router.replace('/login');
  const campo = (nombre) => ({
    valor: datos[nombre], editable: estado !== 'guardando', error: errores[nombre],
    alCambiar: (valor) => {
      setDatos((previo) => ({ ...previo, [nombre]: valor }));
      setErrores((previo) => ({ ...previo, [nombre]: '', cuerpo: '' }));
    },
  });

  const guardar = async () => {
    if (enviando.current) return;
    enviando.current = true;
    setEstado('guardando');
    setErrores({});
    try {
      await registrarPersonal(datos);
      setDatos({ nombre: '', correo: '', password: '', codigo: '' });
      setEstado('creada');
    } catch (error) {
      setErrores({ cuerpo: error.message, ...error.errores });
      setEstado('inicio');
    } finally {
      enviando.current = false;
    }
  };

  return (
    <ScrollView style={{ backgroundColor: colores.fondo }} keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ ...contenidoPantalla, gap: espacio.l, paddingVertical: espacio.xl }}>
      {estado === 'creada' ? (
        <Text accessibilityRole="alert" style={tipografia.cuerpo}>Cuenta creada. Ya puedes ingresar con tu correo y contraseña.</Text>
      ) : (
        <>
          <Text style={tipografia.cuerpo}>Pide el código de invitación a la persona que administra la pastelería.</Text>
          <Campo etiqueta="Nombre" placeholder="Tu nombre" mayusculas="words" {...campo('nombre')} />
          <Campo etiqueta="Correo" placeholder="usuario@ejemplo.com" tipoTeclado="email-address" {...campo('correo')} />
          <Campo etiqueta="Nueva contraseña" placeholder="Mínimo 12 caracteres" esPassword autocompletar="new-password" {...campo('password')} />
          <Campo etiqueta="Código de invitación" placeholder="Código de la pastelería" esPassword {...campo('codigo')} />
          <MensajeError texto={errores.cuerpo} />
          <Boton texto="Registrarme" cargando={estado === 'guardando'} alPresionar={guardar} />
        </>
      )}
      <Boton texto="Volver al inicio de sesión" variante="secundario" deshabilitado={estado === 'guardando'} alPresionar={ingresar} />
    </ScrollView>
  );
}
