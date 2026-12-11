import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ALTO_TACTIL, colores, espacio, inactivo, presionado, radio, tipografia } from '../tema';
import { conDia, conHora, leerFechaHora } from '../utils/formularioPedido';
import { claveDelDia, formatoDia, formatoHora } from '../utils/formato';
import Boton from './Boton';
import Campo from './Campo';

/**
 * Fecha y hora de entrega.
 * - Android: cada botón abre el diálogo nativo de fecha o de hora (`@expo/ui`, incluido en Expo Go).
 * - iOS: cada botón despliega el selector nativo debajo, con un botón Listo.
 * - Web: `@expo/ui` no tiene selector, así que se escriben la fecha (AAAA-MM-DD) y la hora (HH:MM).
 * @param {{
 *   valor: Date | null,
 *   alCambiar: (fecha: Date | null) => void,
 *   minimo?: Date,
 *   deshabilitado?: boolean,
 * }} props
 */
export default function SelectorFechaHora({ valor, alCambiar, minimo, deshabilitado = false }) {
  if (Platform.OS === 'web') return <FechaHoraEscrita valor={valor} alCambiar={alCambiar} deshabilitado={deshabilitado} />;
  return <FechaHoraNativa valor={valor} alCambiar={alCambiar} minimo={minimo} deshabilitado={deshabilitado} />;
}

/** @param {{ valor: Date | null, alCambiar: (fecha: Date) => void, minimo?: Date, deshabilitado: boolean }} props */
function FechaHoraNativa({ valor, alCambiar, minimo, deshabilitado }) {
  const [abierto, setAbierto] = useState(/** @type {'fecha' | 'hora' | null} */ (null));
  const esAndroid = Platform.OS === 'android';
  // Valor que muestra el selector antes de que se elija algo: mañana a las 10:00.
  const inicial = valor ?? conHora(new Date(2000, 0, 1, 10, 0), null);

  /** @param {Date} elegido */
  const elegir = (elegido) => {
    alCambiar(abierto === 'fecha' ? conDia(elegido, valor) : conHora(elegido, valor));
    if (esAndroid) setAbierto(null);
  };

  return (
    <View>
      <View style={styles.fila}>
        <BotonSelector
          etiqueta="Fecha de entrega"
          texto={valor ? formatoDia(valor) : 'Elegir fecha'}
          activo={abierto === 'fecha'}
          deshabilitado={deshabilitado}
          alPresionar={() => setAbierto(abierto === 'fecha' ? null : 'fecha')}
        />
        <BotonSelector
          etiqueta="Hora de entrega"
          texto={valor ? formatoHora(valor) : 'Elegir hora'}
          activo={abierto === 'hora'}
          deshabilitado={deshabilitado}
          alPresionar={() => setAbierto(abierto === 'hora' ? null : 'hora')}
        />
      </View>

      {abierto && !deshabilitado ? (
        <View style={esAndroid ? null : styles.panel}>
          <DateTimePicker
            value={inicial}
            mode={abierto === 'fecha' ? 'date' : 'time'}
            display={abierto === 'fecha' ? 'inline' : 'spinner'}
            minimumDate={abierto === 'fecha' && minimo ? minimo : undefined}
            onValueChange={(_evento, elegido) => elegir(elegido)}
            onDismiss={() => setAbierto(null)}
            accentColor={colores.acento}
            locale="es_EC"
            is24Hour
            presentation="dialog"
            positiveButton={{ label: 'Aceptar' }}
            negativeButton={{ label: 'Cancelar' }}
          />
          {esAndroid ? null : (
            <Boton
              texto="Listo"
              variante="texto"
              estilo={styles.listo}
              alPresionar={() => {
                if (!valor) alCambiar(inicial);
                setAbierto(null);
              }}
            />
          )}
        </View>
      ) : null}
    </View>
  );
}

/**
 * @param {{ etiqueta: string, texto: string, activo: boolean, deshabilitado: boolean, alPresionar: () => void }} props
 */
function BotonSelector({ etiqueta, texto, activo, deshabilitado, alPresionar }) {
  return (
    <Pressable
      onPress={alPresionar}
      disabled={deshabilitado}
      accessibilityRole="button"
      accessibilityLabel={`${etiqueta}: ${texto}`}
      accessibilityState={{ expanded: activo, disabled: deshabilitado }}
      style={({ pressed }) => [styles.boton, activo && styles.botonActivo, pressed && presionado, deshabilitado && inactivo]}
    >
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <Text style={styles.valor}>{texto}</Text>
    </Pressable>
  );
}

/** @param {{ valor: Date | null, alCambiar: (fecha: Date | null) => void, deshabilitado: boolean }} props */
function FechaHoraEscrita({ valor, alCambiar, deshabilitado }) {
  const [dia, setDia] = useState(valor ? claveDelDia(valor) : '');
  const [hora, setHora] = useState(valor ? formatoHora(valor) : '');

  /** @param {string} nuevoDia @param {string} nuevaHora */
  const actualizar = (nuevoDia, nuevaHora) => {
    setDia(nuevoDia);
    setHora(nuevaHora);
    alCambiar(leerFechaHora(nuevoDia, nuevaHora));
  };

  return (
    <View style={styles.fila}>
      <View style={styles.columna}>
        <Campo
          etiqueta="Fecha (AAAA-MM-DD)"
          placeholder="2027-01-10"
          valor={dia}
          alCambiar={(texto) => actualizar(texto, hora)}
          etiquetaAccesible="Fecha de entrega, año-mes-día"
          editable={!deshabilitado}
        />
      </View>
      <View style={styles.columna}>
        <Campo
          etiqueta="Hora (HH:MM)"
          placeholder="14:30"
          valor={hora}
          alCambiar={(texto) => actualizar(dia, texto)}
          etiquetaAccesible="Hora de entrega, horas y minutos"
          editable={!deshabilitado}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    gap: espacio.m,
  },
  columna: {
    flex: 1,
  },
  boton: {
    flex: 1,
    minHeight: ALTO_TACTIL + espacio.l,
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.bordeCampo,
    borderRadius: radio.m,
    paddingHorizontal: espacio.l,
    paddingVertical: espacio.s,
    justifyContent: 'center',
  },
  botonActivo: {
    borderColor: colores.acento,
    backgroundColor: colores.acentoSuave,
  },
  etiqueta: {
    ...tipografia.apoyo,
    color: colores.textoSuave,
  },
  valor: {
    ...tipografia.cuerpoFuerte,
    color: colores.texto,
  },
  panel: {
    marginTop: espacio.m,
    backgroundColor: colores.superficie,
    borderRadius: radio.m,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: espacio.s,
  },
  listo: {
    alignSelf: 'flex-end',
    paddingHorizontal: espacio.l,
  },
});
