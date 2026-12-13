import { datosInvalidos } from './errores.js';

const FECHA_ISO_CON_ZONA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;
const MONTO_MAXIMO_CENTAVOS = 100_000_00;

/**
 * Valida un objeto plano campo por campo y acumula todos los errores en una sola respuesta 400.
 * Cada regla recibe el valor y devuelve el valor normalizado o lanza ErrorDeCampo.
 * Los campos desconocidos se rechazan para detectar errores de escritura del cliente.
 *
 * @template {Record<string, (valor: any) => any>} R
 * @param {unknown} cuerpo
 * @param {R} reglas
 * @param {{ parcial?: boolean }} [opciones] parcial: solo valida los campos presentes (PATCH).
 * @returns {{ [K in keyof R]?: ReturnType<R[K]> }}
 */
export function validar(cuerpo, reglas, { parcial = false } = {}) {
  if (cuerpo === null || typeof cuerpo !== 'object' || Array.isArray(cuerpo)) {
    throw datosInvalidos({ cuerpo: 'Envía un objeto JSON.' });
  }
  const errores = {};
  const resultado = {};
  for (const campo of Object.keys(cuerpo)) {
    if (!Object.hasOwn(reglas, campo)) errores[campo] = 'Campo no permitido.';
  }
  for (const [campo, regla] of Object.entries(reglas)) {
    if (parcial && !Object.hasOwn(cuerpo, campo)) continue;
    try {
      const valor = regla(cuerpo[campo]);
      if (valor !== undefined) resultado[campo] = valor;
    } catch (error) {
      if (!(error instanceof ErrorDeCampo)) throw error;
      errores[campo] = error.message;
    }
  }
  if (parcial && Object.keys(resultado).length === 0 && Object.keys(errores).length === 0) {
    errores.cuerpo = 'Envía al menos un campo para actualizar.';
  }
  if (Object.keys(errores).length) throw datosInvalidos(errores);
  return resultado;
}

/** Error de una regla: se convierte en el mensaje de ese campo dentro de la respuesta 400. */
export class ErrorDeCampo extends Error {}

const vacio = (valor) => valor === undefined || valor === null || (typeof valor === 'string' && !valor.trim());

/** Envuelve una regla para que el campo pueda omitirse o enviarse vacío (se guarda como null). */
export const opcional = (regla) => (valor) => (vacio(valor) ? null : regla(valor));

export const texto = ({ min = 1, max }) => (valor) => {
  if (typeof valor !== 'string' || !valor.trim()) throw new ErrorDeCampo('Es obligatorio.');
  const limpio = valor.trim().replace(/\s+/g, ' ');
  if (limpio.length < min) throw new ErrorDeCampo(`Debe tener al menos ${min} caracteres.`);
  if (limpio.length > max) throw new ErrorDeCampo(`Debe tener como máximo ${max} caracteres.`);
  return limpio;
};

/** Texto multilínea: conserva saltos de línea, solo recorta extremos. */
export const textoLargo = ({ max }) => (valor) => {
  if (typeof valor !== 'string' || !valor.trim()) throw new ErrorDeCampo('Es obligatorio.');
  const limpio = valor.trim();
  if (limpio.length > max) throw new ErrorDeCampo(`Debe tener como máximo ${max} caracteres.`);
  return limpio;
};

export const telefono = () => (valor) => {
  if (typeof valor !== 'string') throw new ErrorDeCampo('Es obligatorio.');
  const limpio = valor.replace(/[\s().-]/g, '');
  if (!/^\+?\d{7,15}$/.test(limpio)) throw new ErrorDeCampo('Ingresa un teléfono de 7 a 15 dígitos.');
  return limpio;
};

export const entero = ({ min, max }) => (valor) => {
  if (!Number.isInteger(valor)) throw new ErrorDeCampo('Debe ser un número entero.');
  if (valor < min || valor > max) throw new ErrorDeCampo(`Debe estar entre ${min} y ${max}.`);
  return valor;
};

export const enumeracion = (opciones) => (valor) => {
  if (!opciones.includes(valor)) throw new ErrorDeCampo(`Valores permitidos: ${opciones.join(', ')}.`);
  return valor;
};

/** Dólares con hasta 2 decimales → centavos enteros, para no acumular errores de coma flotante. */
export const montoEnCentavos = ({ permitirCero = false } = {}) => (valor) => {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) throw new ErrorDeCampo('Debe ser un número.');
  const centavos = Math.round(valor * 100);
  if (Math.abs(valor * 100 - centavos) > 1e-6) throw new ErrorDeCampo('Usa como máximo 2 decimales.');
  if (centavos < 0 || (!permitirCero && centavos === 0)) throw new ErrorDeCampo(permitirCero ? 'No puede ser negativo.' : 'Debe ser mayor que 0.');
  if (centavos > MONTO_MAXIMO_CENTAVOS) throw new ErrorDeCampo('El monto es demasiado alto.');
  return centavos;
};

/** Date convierte "30 de febrero" en "2 de marzo" sin avisar; aquí se rechaza. */
function esDiaReal(valor) {
  const [anio, mes, dia] = valor.slice(0, 10).split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
}

/** Fecha y hora ISO 8601 con zona (Z o ±hh:mm) → ISO en UTC. */
export const fechaHora = () => (valor) => {
  if (typeof valor !== 'string' || !FECHA_ISO_CON_ZONA.test(valor)) {
    throw new ErrorDeCampo('Usa fecha y hora ISO 8601 con zona, por ejemplo 2026-12-24T15:00:00-05:00.');
  }
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime()) || !esDiaReal(valor)) throw new ErrorDeCampo('La fecha no existe.');
  return fecha.toISOString();
};

/** Identificador entero positivo recibido en la ruta. */
export function idDeRuta(valor, recurso = 'recurso') {
  if (!/^[1-9]\d{0,14}$/.test(valor)) throw datosInvalidos({ id: `Identificador de ${recurso} inválido.` });
  return Number(valor);
}

/** Paginación común para listados: pagina ≥ 1, limite 1–100. */
export function paginacion(query) {
  const parametros = validar(
    { pagina: query.pagina, limite: query.limite },
    {
      pagina: opcional((v) => entero({ min: 1, max: 100_000 })(Number(v))),
      limite: opcional((v) => entero({ min: 1, max: 100 })(Number(v))),
    },
  );
  const pagina = parametros.pagina ?? 1;
  const limite = parametros.limite ?? 20;
  return { pagina, limite, desplazamiento: (pagina - 1) * limite };
}

export const centavosADolares = (centavos) => centavos / 100;
