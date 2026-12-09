import { fechaDeClave } from './formato';

// Etiquetas traducidas; las fechas siempre proceden del calendario consultado.
const CONTENIDO = {
  "new year's day": ['Año Nuevo', 'Acuerda los retiros antes de organizar el descanso de Año Nuevo.'],
  carnival: ['Carnaval', 'Confirma si el cliente estará de viaje y quién recibirá el pedido.'],
  'good friday': ['Viernes Santo', 'Acuerda con anticipación el horario de retiro para Semana Santa.'],
  "international workers' day": ['Día del Trabajo', 'Revisa con la familia quién estará disponible para preparar y entregar.'],
  'labour day': ['Día del Trabajo', 'Revisa con la familia quién estará disponible para preparar y entregar.'],
  'the battle of pichincha': ['Batalla de Pichincha', 'Confirma el horario de entrega antes de comprometer nuevos pedidos.'],
  'declaration of independence of quito': ['Primer Grito de Independencia', 'Coordina las entregas con los clientes que saldrán de la ciudad.'],
  'independence of guayaquil': ['Independencia de Guayaquil', 'Confirma la dirección y el horario de los encargos para celebraciones.'],
  "all souls' day": ['Día de los Difuntos', 'Si ofreces productos de temporada, acuerda cantidades y fechas de retiro.'],
  'independence of cuenca': ['Independencia de Cuenca', 'Revisa los encargos de estos días junto con los del Día de los Difuntos.'],
  'christmas day': ['Navidad', 'Organiza las compras y acuerda una hora de retiro para cada encargo navideño.'],
};

/** @param {string} nombre @returns {{ nombre: string, consejo: string }} */
export function contenidoFeriado(nombre) {
  const clave = nombre.trim().toLowerCase().replace(/[’‘]/g, "'");
  const [traducido, consejo] = CONTENIDO[clave] ?? ['Feriado nacional', 'Confirma quién recibirá el pedido y a qué hora antes de organizar la entrega.'];
  return { nombre: traducido, consejo };
}

/** Diferencia entre días civiles, independiente del horario de verano. */
export function tiempoHastaFeriado(fecha, hoy) {
  const civil = (clave) => {
    const d = fechaDeClave(clave);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  };
  const dias = Math.round((civil(fecha) - civil(hoy)) / 86400000);
  return dias === 0 ? 'Hoy' : dias === 1 ? 'Mañana' : `En ${dias} días`;
}
