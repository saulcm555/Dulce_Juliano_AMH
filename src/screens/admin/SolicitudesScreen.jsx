import { StyleSheet } from 'react-native';
import Encabezado from '../../components/Encabezado';
import FormularioSolicitud from '../../components/FormularioSolicitud';
import ListaSolicitudes from '../../components/ListaSolicitudes';

/** @param {{ alCerrarSesion: () => void }} props */
export default function SolicitudesScreen({ alCerrarSesion }) {
  return (
    <ListaSolicitudes contentContainerStyle={styles.contenido}>
      <Encabezado
        titulo="Solicitudes"
        subtitulo="Registra y revisa los encargos"
        alCerrarSesion={alCerrarSesion}
      />
      <FormularioSolicitud />
    </ListaSolicitudes>
  );
}

const styles = StyleSheet.create({
  contenido: {
    padding: 16,
  },
});
