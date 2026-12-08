import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useClientes } from '../hooks/useDatosNegocio';
import { useValorDiferido } from '../hooks/useValorDiferido';
import { enmascararTelefono } from '../utils/formato';
import InputTexto from './InputTexto';

/** @typedef {Pick<import('../entidades/cliente').Cliente, 'id' | 'nombreCompleto' | 'telefono'>} ClienteElegido */

const SUGERENCIAS = 5;

/**
 * Elige un cliente existente (buscando por nombre o teléfono en la API) o pasa a registrar uno nuevo.
 * @param {{
 *   cliente: ClienteElegido | null,
 *   esNuevo: boolean,
 *   nombreNuevo: string,
 *   telefonoNuevo: string,
 *   errores: Record<string, string>,
 *   deshabilitado?: boolean,
 *   alElegir: (cliente: ClienteElegido | null) => void,
 *   alCambiarModo: (esNuevo: boolean) => void,
 *   alCambiarNombre: (texto: string) => void,
 *   alCambiarTelefono: (texto: string) => void,
 * }} props
 */
export default function SelectorCliente({
  cliente, esNuevo, nombreNuevo, telefonoNuevo, errores, deshabilitado = false,
  alElegir, alCambiarModo, alCambiarNombre, alCambiarTelefono,
}) {
  if (esNuevo) {
    return (
      <View>
        <Text style={styles.etiqueta}>Nombre completo</Text>
        <InputTexto
          placeholder="María Zambrano"
          valor={nombreNuevo}
          alCambiar={alCambiarNombre}
          etiquetaAccesible="Nombre del cliente nuevo"
          editable={!deshabilitado}
          estilo={errores['cliente.nombreCompleto'] ? styles.inputError : undefined}
        />
        <MensajeError texto={errores['cliente.nombreCompleto']} />
        <Text style={styles.etiqueta}>Teléfono</Text>
        <InputTexto
          placeholder="0991234567"
          valor={telefonoNuevo}
          alCambiar={alCambiarTelefono}
          etiquetaAccesible="Teléfono del cliente nuevo"
          tipoTeclado="phone-pad"
          autocompletar="tel"
          editable={!deshabilitado}
          estilo={errores['cliente.telefono'] ? styles.inputError : undefined}
        />
        <MensajeError texto={errores['cliente.telefono']} />
        <BotonTexto texto="Buscar un cliente registrado" alPresionar={() => alCambiarModo(false)} deshabilitado={deshabilitado} />
      </View>
    );
  }

  if (cliente) {
    return (
      <View>
        <View style={styles.elegido}>
          <View style={styles.textos}>
            <Text style={styles.nombre}>{cliente.nombreCompleto}</Text>
            <Text style={styles.detalle}>{enmascararTelefono(cliente.telefono)}</Text>
          </View>
          <BotonTexto texto="Cambiar" etiqueta="Cambiar cliente" alPresionar={() => alElegir(null)} deshabilitado={deshabilitado} />
        </View>
        {errores.clienteId ? <View style={styles.espacio} /> : null}
        <MensajeError texto={errores.clienteId} />
      </View>
    );
  }

  return (
    <BuscadorClientes
      error={errores.clienteId}
      deshabilitado={deshabilitado}
      alElegir={alElegir}
      alCrearNuevo={() => alCambiarModo(true)}
    />
  );
}

/**
 * @param {{ error?: string, deshabilitado: boolean, alElegir: (cliente: ClienteElegido) => void, alCrearNuevo: () => void }} props
 */
function BuscadorClientes({ error, deshabilitado, alElegir, alCrearNuevo }) {
  const [busqueda, setBusqueda] = useState('');
  const diferida = useValorDiferido(busqueda.trim());
  const filtros = useMemo(() => ({ busqueda: diferida || undefined, limite: SUGERENCIAS }), [diferida]);
  const consulta = useClientes(filtros);
  const clientes = consulta.datos?.datos ?? [];

  return (
    <View>
      <InputTexto
        placeholder="Buscar por nombre o teléfono"
        valor={busqueda}
        alCambiar={setBusqueda}
        etiquetaAccesible="Buscar cliente por nombre o teléfono"
        editable={!deshabilitado}
        estilo={error ? styles.inputError : undefined}
      />
      <MensajeError texto={error} />

      {consulta.estado === 'cargando' ? <ActivityIndicator color="#8E3B4D" accessibilityLabel="Buscando clientes" /> : null}
      {consulta.estado === 'error' ? (
        <View style={styles.filaAviso}>
          <Text style={styles.aviso}>{consulta.error}</Text>
          <BotonTexto texto="Reintentar" alPresionar={consulta.reintentar} deshabilitado={deshabilitado} />
        </View>
      ) : null}
      {consulta.estado === 'vacio' ? (
        <Text style={styles.aviso}>{diferida ? 'No hay clientes con esa búsqueda.' : 'Aún no hay clientes registrados.'}</Text>
      ) : null}

      {clientes.map((cliente) => (
        <Pressable
          key={cliente.id}
          onPress={() => alElegir(cliente)}
          disabled={deshabilitado}
          accessibilityRole="button"
          accessibilityLabel={`Elegir a ${cliente.nombreCompleto}`}
          style={({ pressed }) => [styles.opcion, pressed && styles.presionado]}
        >
          <Text style={styles.nombre}>{cliente.nombreCompleto}</Text>
          <Text style={styles.detalle}>{enmascararTelefono(cliente.telefono)}</Text>
        </Pressable>
      ))}

      <BotonTexto texto="+ Cliente nuevo" etiqueta="Registrar cliente nuevo" alPresionar={alCrearNuevo} deshabilitado={deshabilitado} />
    </View>
  );
}

/** @param {{ texto?: string }} props */
export function MensajeError({ texto }) {
  if (!texto) return null;
  return <Text style={styles.error} accessibilityLiveRegion="polite">{texto}</Text>;
}

/** @param {{ texto: string, etiqueta?: string, alPresionar: () => void, deshabilitado: boolean }} props */
function BotonTexto({ texto, etiqueta, alPresionar, deshabilitado }) {
  return (
    <Pressable
      onPress={alPresionar}
      disabled={deshabilitado}
      accessibilityRole="button"
      accessibilityLabel={etiqueta ?? texto}
      style={[styles.botonTexto, deshabilitado && styles.presionado]}
    >
      <Text style={styles.textoBoton}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  etiqueta: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B2A25',
    marginBottom: 6,
  },
  inputError: {
    borderColor: '#B3261E',
  },
  error: {
    fontSize: 13,
    color: '#B3261E',
    marginTop: -6,
    marginBottom: 10,
  },
  elegido: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7E5E9',
    borderRadius: 14,
    padding: 14,
  },
  textos: {
    flex: 1,
  },
  espacio: {
    height: 12,
  },
  nombre: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3B2A25',
  },
  detalle: {
    fontSize: 13,
    color: '#7A6A64',
    marginTop: 2,
  },
  opcion: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8D9D3',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  presionado: {
    opacity: 0.5,
  },
  filaAviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aviso: {
    flex: 1,
    fontSize: 13,
    color: '#7A6A64',
    marginBottom: 8,
  },
  botonTexto: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: 8,
  },
  textoBoton: {
    fontSize: 15,
    fontWeight: '600',
    color: '#8E3B4D',
  },
});
