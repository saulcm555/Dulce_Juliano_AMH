import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Campo from '../components/Campo';
import Boton from '../components/Boton';
import { useSesion } from '../contexto/AccesoLocal';
import { colores, contenidoPantalla, espacio, tipografia } from '../tema';

export default function Cuenta() {
  const { modo } = useLocalSearchParams();
  const clave = modo === 'clave';
  const { usuario, actualizarCuenta, validarSesion } = useSesion();
  const [nombre, setNombre] = useState(usuario?.nombre ?? '');
  const [correo, setCorreo] = useState(usuario?.correo ?? '');
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetida, setRepetida] = useState('');
  const [error, setError] = useState('');
  const [errores, setErrores] = useState(/** @type {Record<string, string>} */ ({}));
  const [guardando, setGuardando] = useState(false);
  const enviando = useRef(false);
  const cambiaCorreo = correo.trim().toLowerCase() !== usuario?.correo;
  const guardar = async () => {
    if (enviando.current) return;
    setError(''); setErrores({});
    if (clave && (nueva.length < 12 || nueva.length > 256)) { setErrores({ nuevaPassword: 'Usa entre 12 y 256 caracteres.' }); return; }
    if (clave && nueva !== repetida) { setErrores({ repetida: 'Las contraseñas no coinciden.' }); return; }
    if ((clave || cambiaCorreo) && !actual) { setErrores({ passwordActual: 'Ingresa tu contraseña actual.' }); return; }
    enviando.current = true; setGuardando(true);
    try {
      const datos = clave ? { passwordActual: actual, nuevaPassword: nueva } : {
        nombre: nombre.trim(), ...(cambiaCorreo ? { correo: correo.trim(), passwordActual: actual } : {}),
      };
      await actualizarCuenta(datos);
      router.back();
    } catch (error) {
      setErrores(error.errores ?? {});
      setError(error.message || 'No se pudo guardar. Inténtalo de nuevo.');
      if (error.status === 401) void validarSesion(true);
    } finally { enviando.current = false; setGuardando(false); }
  };
  return <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.pantalla}>
    <KeyboardAvoidingView style={styles.pantalla} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.contenido}>
        <Text accessibilityRole="header" style={styles.titulo}>{clave ? 'Cambiar contraseña' : 'Editar perfil'}</Text>
        {!clave && <>
          <Campo etiqueta="Nombre" placeholder="Nombre" valor={nombre} alCambiar={setNombre} error={errores.nombre} editable={!guardando} />
          <Campo etiqueta="Correo electrónico" placeholder="correo@ejemplo.com" valor={correo} alCambiar={setCorreo} error={errores.correo} tipoTeclado="email-address" autocompletar="email" editable={!guardando} />
        </>}
        {(clave || cambiaCorreo) && <Campo etiqueta="Contraseña actual" placeholder="Contraseña actual" valor={actual} alCambiar={setActual} error={errores.passwordActual} esPassword autocompletar="current-password" editable={!guardando} />}
        {clave && <>
          <Campo etiqueta="Nueva contraseña" placeholder="Mínimo 12 caracteres" valor={nueva} alCambiar={setNueva} error={errores.nuevaPassword} esPassword autocompletar="new-password" editable={!guardando} />
          <Campo etiqueta="Repetir contraseña" placeholder="Repite la nueva contraseña" valor={repetida} alCambiar={setRepetida} error={errores.repetida} esPassword autocompletar="new-password" editable={!guardando} />
        </>}
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        <Boton texto="Guardar cambios" icono="checkmark-outline" cargando={guardando} alPresionar={() => { void guardar(); }} />
        <Boton texto="Cancelar" variante="texto" deshabilitado={guardando} alPresionar={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({ pantalla: { flex: 1, backgroundColor: colores.fondo }, contenido: { ...contenidoPantalla, paddingVertical: espacio.xl, gap: espacio.l }, titulo: { ...tipografia.seccion, color: colores.texto }, error: { ...tipografia.cuerpo, color: colores.peligro } });
