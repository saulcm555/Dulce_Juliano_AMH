import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSolicitudes } from '../contexto/SolicitudesContext';
import BotonPrincipal from './BotonPrincipal';
import InputTexto from './InputTexto';

export default function FormularioSolicitud() {
  const { agregarSolicitud } = useSolicitudes();
  const [cliente, setCliente] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [error, setError] = useState('');

  /** @param {(texto: string) => void} actualizar */
  const alEscribir = (actualizar) => (texto) => {
    actualizar(texto);
    if (error) setError('');
  };

  const registrar = () => {
    try {
      agregarSolicitud({ cliente, descripcion });
      setCliente('');
      setDescripcion('');
    } catch (errorRegistro) {
      setError(errorRegistro instanceof Error ? errorRegistro.message : 'No se pudo registrar.');
    }
  };

  return (
    <View style={styles.tarjeta}>
      <Text style={styles.titulo}>Nueva solicitud</Text>

      <Text style={styles.etiqueta}>Cliente</Text>
      <InputTexto
        placeholder="Nombre del cliente"
        valor={cliente}
        alCambiar={alEscribir(setCliente)}
        etiquetaAccesible="Nombre del cliente"
      />

      <Text style={styles.etiqueta}>Descripción</Text>
      <InputTexto
        placeholder="Ej.: pastel de chocolate, 20 porciones"
        valor={descripcion}
        alCambiar={alEscribir(setDescripcion)}
        etiquetaAccesible="Descripción de la solicitud"
      />

      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <BotonPrincipal texto="Registrar solicitud" alPresionar={registrar} />
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8D9D3',
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
  },
  titulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3B2A25',
    marginBottom: 12,
  },
  etiqueta: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B2A25',
    marginBottom: 6,
  },
  error: {
    fontSize: 14,
    color: '#B3261E',
    marginBottom: 12,
  },
});
