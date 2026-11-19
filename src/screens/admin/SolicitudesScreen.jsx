import { ScrollView, StyleSheet } from 'react-native';
import Encabezado from '../../components/Encabezado';
import FormularioSolicitud from '../../components/FormularioSolicitud';
import ListaSolicitudes from '../../components/ListaSolicitudes';

/** @param {{ alCerrarSesion: () => void }} props */
export default function SolicitudesScreen({ alCerrarSesion }) {
  return (
    <ScrollView
      style={styles.pantalla}
      contentContainerStyle={styles.contenido}
      keyboardShouldPersistTaps="handled"
    >
      <Encabezado
        titulo="Solicitudes"
        subtitulo="Registra y revisa los encargos"
        alCerrarSesion={alCerrarSesion}
      />
      <FormularioSolicitud />
      <ListaSolicitudes />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
  },
  contenido: {
    padding: 16,
  },
});
