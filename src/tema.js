/**
 * Sistema visual de Dulce Juliano: la única fuente de colores, letras, espacios y radios.
 * Las pantallas no escriben valores sueltos; las decisiones están explicadas en MOBILE-DESIGN.md.
 */

export const colores = {
  fondo: '#FDF8F5',
  superficie: '#FFFFFF',
  hundido: '#F3E8E3',
  texto: '#3B2A25',
  textoSuave: '#6B5B55',
  placeholder: '#82726C',
  borde: '#E8D9D3',
  bordeCampo: '#A3918A',

  acento: '#8E3B4D',
  acentoSuave: '#F7E5E9',
  acentoMedio: '#E3BCC5',
  sobreAcento: '#FFFFFF',
  sobreAcentoSuave: '#F7DDE3',

  peligro: '#B3261E',
  aviso: '#7A5A12',
  avisoSuave: '#FCEBCB',
  exito: '#2E6B3F',
};

/** Fondo y texto de la etiqueta de cada estado de un pedido. */
export const coloresEstado = {
  pendiente: { fondo: colores.avisoSuave, texto: colores.aviso },
  en_proceso: { fondo: colores.acentoSuave, texto: colores.acento },
  listo: { fondo: '#DCEFE0', texto: colores.exito },
  entregado: { fondo: '#ECE5E1', texto: '#4F4440' },
  cancelado: { fondo: '#ECE5E1', texto: '#4F4440' },
};

/** Se cargan una sola vez en src/app/_layout.jsx (ver hooks/useFuentes.js). */
const fuentes = {
  titular: 'AbrilFatface_400Regular',
  normal: 'Manrope_400Regular',
  media: 'Manrope_500Medium',
  fuerte: 'Manrope_600SemiBold',
  negrita: 'Manrope_700Bold',
};

/** Cifras del mismo ancho, para que el dinero y las horas queden alineados. */
const cifrasAlineadas = /** @type {import('react-native').TextStyle['fontVariant']} */ (['tabular-nums']);

/**
 * Escala de texto. El peso va en la familia y no en `fontWeight`: en Android, combinar ambos hace
 * que el sistema ignore la fuente o simule la negrita.
 */
export const tipografia = {
  cifra: { fontFamily: fuentes.titular, fontSize: 40, lineHeight: 50 },
  titular: { fontFamily: fuentes.titular, fontSize: 28, lineHeight: 36 },
  seccion: { fontFamily: fuentes.negrita, fontSize: 18, lineHeight: 26 },
  cuerpo: { fontFamily: fuentes.normal, fontSize: 16, lineHeight: 24 },
  cuerpoFuerte: { fontFamily: fuentes.fuerte, fontSize: 16, lineHeight: 24 },
  monto: { fontFamily: fuentes.negrita, fontSize: 16, lineHeight: 24, fontVariant: cifrasAlineadas },
  apoyo: { fontFamily: fuentes.normal, fontSize: 14, lineHeight: 20 },
  apoyoFuerte: { fontFamily: fuentes.fuerte, fontSize: 14, lineHeight: 20 },
  menu: { fontFamily: fuentes.media, fontSize: 11, lineHeight: 16 },
};

export const espacio = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 };

export const radio = { s: 8, m: 12, l: 16, pildora: 999 };

/** Alto mínimo de todo lo que se toca (Android pide 48; iOS, 44). */
export const ALTO_TACTIL = 48;

/** Tope de ampliación para títulos y botones; el texto de lectura crece sin límite. */
export const AMPLIACION_MAXIMA = 1.4;

/** Margen lateral de las pantallas y ancho máximo de lectura en tabletas y web. */
export const contenidoPantalla = /** @type {const} */ ({
  width: '100%',
  maxWidth: 720,
  alignSelf: 'center',
  paddingHorizontal: 20,
});

/** Respuesta visual al tocar, igual en toda la app. */
export const presionado = { opacity: 0.7 };
export const inactivo = { opacity: 0.5 };
