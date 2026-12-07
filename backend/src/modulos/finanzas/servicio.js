import { ESTADOS_ACTIVOS } from '../../compartido/estados.js';
import { centavosADolares, entero, opcional, validar } from '../../http/validacion.js';

const ACTIVOS_SQL = ESTADOS_ACTIVOS.map((estado) => `'${estado}'`).join(', ');

const aMinutos = (offset) => {
  const signo = offset.startsWith('-') ? -1 : 1;
  const [horas, minutos] = offset.slice(1).split(':').map(Number);
  return signo * (horas * 60 + minutos);
};

const claveMes = (anio, mes) => `${anio}-${String(mes + 1).padStart(2, '0')}`;

/**
 * Resumen para la pantalla de Finanzas. Los meses se cortan en la hora local del negocio
 * (OFFSET_ZONA_HORARIA), no en UTC: un pago del 31 a las 21:00 en Ecuador cuenta en ese mes.
 */
export function crearServicioFinanzas({ db, pagos, offsetZonaHoraria, reloj = () => new Date() }) {
  const offsetMs = aMinutos(offsetZonaHoraria) * 60 * 1000;
  const saldos = db.prepare(`SELECT count(*) AS activos, COALESCE(sum(saldo), 0) AS saldo, COALESCE(sum(saldo > 0), 0) AS con_saldo
    FROM (SELECT max(p.costo_total_centavos - COALESCE((SELECT sum(g.monto_centavos) FROM pagos g WHERE g.pedido_id = p.id AND g.anulado_en IS NULL), 0), 0) AS saldo
          FROM pedidos p WHERE p.estado IN (${ACTIVOS_SQL}))`);
  const inicioDeMesUtc = (anio, mes) => new Date(Date.UTC(anio, mes, 1) - offsetMs).toISOString();

  return {
    resumen(query) {
      const meses = validar({ meses: query.meses }, {
        meses: opcional((valor) => entero({ min: 1, max: 24 })(Number(valor))),
      }).meses ?? 6;
      const local = new Date(reloj().getTime() + offsetMs);
      const anio = local.getUTCFullYear();
      const mes = local.getUTCMonth();

      const ingresos = new Map();
      for (let indice = meses - 1; indice >= 0; indice--) {
        const fecha = new Date(Date.UTC(anio, mes - indice, 1));
        ingresos.set(claveMes(fecha.getUTCFullYear(), fecha.getUTCMonth()), { centavos: 0, cantidadPagos: 0 });
      }
      for (const pago of pagos.listarEnRango(inicioDeMesUtc(anio, mes - meses + 1), inicioDeMesUtc(anio, mes + 1))) {
        const fechaLocal = new Date(Date.parse(pago.fecha_pago) + offsetMs);
        const acumulado = ingresos.get(claveMes(fechaLocal.getUTCFullYear(), fechaLocal.getUTCMonth()));
        if (!acumulado) continue;
        acumulado.centavos += pago.monto_centavos;
        acumulado.cantidadPagos += 1;
      }

      const totales = saldos.get();
      const mesActual = claveMes(anio, mes);
      return {
        mesActual,
        cobradoMesActual: centavosADolares(ingresos.get(mesActual).centavos),
        saldoPendiente: centavosADolares(totales.saldo),
        pedidosActivos: totales.activos,
        pedidosConSaldo: totales.con_saldo,
        ingresosMensuales: [...ingresos].map(([clave, valor]) => ({
          mes: clave, ingresoTotal: centavosADolares(valor.centavos), cantidadPagos: valor.cantidadPagos,
        })),
      };
    },
  };
}
