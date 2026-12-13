import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useClientes } from '../hooks/useDatosNegocio';
import { useValorDiferido } from '../hooks/useValorDiferido';
import { colores, espacio, inactivo, presionado, radio, tipografia } from '../tema';
import { enmascararTelefono } from '../utils/formato';
import Boton from './Boton';
import Campo from './Campo';
import InputTexto from './InputTexto';
import MensajeError from './MensajeError';

/** @typedef {Pick<import('../entidades/cliente').Cliente, 'id' | 'nombreCompleto' | 'telefono'>} ClienteElegido */

/** @typedef {'nombreClienteNuevo' | 'telefonoClienteNuevo' | 'ubicacionClienteNuevo' | 'descripcionClienteNuevo'} CampoClienteNuevo */

const SUGERENCIAS = 5;

/**
 * Campos del cliente nuevo. `error` es el nombre con el que la API y `validarPedido` lo reportan.
 * @type {({ campo: CampoClienteNuevo, error: string, etiqueta: string, accesible: string } & Partial<Parameters<typeof InputTexto>[0]>)[]}
 */
const CAMPOS_NUEVO = [
  {
    campo: 'nombreClienteNuevo', error: 'cliente.nombreCompleto', etiqueta: 'Nombre completo',
    accesible: 'Nombre del cliente nuevo', placeholder: 'María Zambrano', mayusculas: 'words', maxCaracteres: 120,
  },
  {
    campo: 'telefonoClienteNuevo', error: 'cliente.telefono', etiqueta: 'Número telefónico',
    accesible: 'Teléfono del cliente nuevo', placeholder: '0991234567', tipoTeclado: 'phone-pad', autocompletar: 'tel',
  },
  {
    campo: 'ubicacionClienteNuevo', error: 'cliente.ubicacion', etiqueta: 'Ubicación (opcional)',
    accesible: 'Ubicación del cliente nuevo', placeholder: 'Av. Manabí y calle Córdova', mayusculas: 'sentences', maxCaracteres: 200,
  },
  {
    campo: 'descripcionClienteNuevo', error: 'cliente.notas', etiqueta: 'Descripción de la persona (opcional)',
    accesible: 'Descripción del cliente nuevo', placeholder: 'Prefiere coordinar por WhatsApp', mayusculas: 'sentences',
    multilinea: true, maxCaracteres: 500,
  },
];

export function CamposCliente({ nuevo, errores, alCambiarNuevo, deshabilitado }) {
  return (
    <>
      {CAMPOS_NUEVO.map(({ campo, error, etiqueta, accesible, placeholder = '', ...opciones }) => (
        <Campo
          key={campo}
          {...opciones}
          etiqueta={etiqueta}
          etiquetaAccesible={accesible}
          placeholder={placeholder}
          valor={nuevo[campo]}
          alCambiar={(texto) => alCambiarNuevo(campo, texto)}
          editable={!deshabilitado}
          error={errores[error]}
        />
      ))}
    </>
  );
}

/**
 * Elige un cliente existente (buscando por nombre o teléfono en la API) o pasa a registrar uno nuevo.
 * @param {{
 *   cliente: ClienteElegido | null,
 *   esNuevo: boolean,
 *   nuevo: Record<CampoClienteNuevo, string>,
 *   errores: Record<string, string>,
 *   deshabilitado?: boolean,
 *   alElegir: (cliente: ClienteElegido | null) => void,
 *   alCambiarModo?: (esNuevo: boolean) => void,
 *   alCambiarNuevo?: (campo: CampoClienteNuevo, texto: string) => void,
 * }} props
 */
export default function SelectorCliente({
  cliente, esNuevo, nuevo, errores, deshabilitado = false, alElegir, alCambiarModo, alCambiarNuevo,
}) {
  if (esNuevo) {
    return (
      <View style={styles.bloque}>
        <CamposCliente {...{ nuevo, errores, alCambiarNuevo, deshabilitado }} />
        <Boton
          texto="Buscar un cliente registrado"
          variante="texto"
          icono="search"
          alPresionar={() => alCambiarModo(false)}
          deshabilitado={deshabilitado}
        />
      </View>
    );
  }

  if (cliente) {
    return (
      <View style={styles.bloque}>
        <View style={styles.elegido}>
          <View style={styles.textos}>
            <Text style={styles.nombre}>{cliente.nombreCompleto}</Text>
            <Text style={styles.detalle}>{enmascararTelefono(cliente.telefono)}</Text>
          </View>
          <Boton
            texto="Cambiar"
            etiqueta="Cambiar cliente"
            variante="texto"
            alPresionar={() => alElegir(null)}
            deshabilitado={deshabilitado}
          />
        </View>
        <MensajeError texto={errores.clienteId} />
      </View>
    );
  }

  return (
    <BuscadorClientes
      error={errores.clienteId}
      deshabilitado={deshabilitado}
      alElegir={alElegir}
      alCrearNuevo={alCambiarModo ? () => alCambiarModo(true) : undefined}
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
    <View style={styles.bloque}>
      <InputTexto
        placeholder="Buscar por nombre o teléfono"
        valor={busqueda}
        alCambiar={setBusqueda}
        etiquetaAccesible="Buscar cliente por nombre o teléfono"
        editable={!deshabilitado}
        conError={Boolean(error)}
      />
      <MensajeError texto={error} />

      {consulta.estado === 'cargando' ? <ActivityIndicator color={colores.acento} accessibilityLabel="Buscando clientes" /> : null}
      {consulta.estado === 'error' ? (
        <View>
          <Text style={styles.detalle}>{consulta.error}</Text>
          <Boton texto="Reintentar" variante="texto" alPresionar={consulta.reintentar} deshabilitado={deshabilitado} />
        </View>
      ) : null}
      {consulta.estado === 'vacio' ? (
        <Text style={styles.detalle}>{diferida ? 'No hay clientes con esa búsqueda.' : 'Aún no hay clientes registrados.'}</Text>
      ) : null}

      <View>
        {clientes.map((cliente) => (
          <Pressable
            key={cliente.id}
            onPress={() => alElegir(cliente)}
            disabled={deshabilitado}
            accessibilityRole="button"
            accessibilityLabel={`Elegir a ${cliente.nombreCompleto}`}
            style={({ pressed }) => [styles.opcion, pressed && presionado, deshabilitado && inactivo]}
          >
            <Text style={styles.nombre}>{cliente.nombreCompleto}</Text>
            <Text style={styles.detalle}>{enmascararTelefono(cliente.telefono)}</Text>
          </Pressable>
        ))}
      </View>

      {alCrearNuevo ? <Boton
        texto="Cliente nuevo"
        etiqueta="Registrar cliente nuevo"
        variante="secundario"
        icono="person-add-outline"
        alPresionar={alCrearNuevo}
        deshabilitado={deshabilitado}
      /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: {
    gap: espacio.l,
  },
  elegido: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.m,
    backgroundColor: colores.acentoSuave,
    borderRadius: radio.m,
    paddingHorizontal: espacio.l,
    paddingVertical: espacio.s,
  },
  textos: {
    flex: 1,
    minWidth: 0,
  },
  nombre: {
    ...tipografia.cuerpoFuerte,
    color: colores.texto,
  },
  detalle: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
  opcion: {
    paddingVertical: espacio.m,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
});
