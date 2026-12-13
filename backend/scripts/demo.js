import { loadConfig } from '../src/config.js';
import { openDatabase } from '../src/database.js';
import { crearRepositorioClientes } from '../src/modulos/clientes/repositorio.js';
import { crearServicioClientes } from '../src/modulos/clientes/servicio.js';
import { crearRepositorioPagos } from '../src/modulos/pagos/repositorio.js';
import { crearServicioPagos } from '../src/modulos/pagos/servicio.js';
import { crearRepositorioPedidos } from '../src/modulos/pedidos/repositorio.js';
import { crearServicioPedidos } from '../src/modulos/pedidos/servicio.js';

/**
 * Carga clientes y pedidos de ejemplo para la demostración y para que la app tenga datos
 * reales que mostrar. Usa los mismos servicios que la API, así que respeta todas las reglas.
 * Solo se ejecuta sobre una base sin clientes: nunca borra ni duplica datos.
 */
const config = loadConfig();
const db = openDatabase(config.databasePath);
const DIA_MS = 24 * 60 * 60 * 1000;

function cargarDemo() {
  const integrante = db.prepare('SELECT id, nombre FROM integrantes WHERE correo = ?')
    .get(process.env.LAB_EMAIL?.trim().toLowerCase() ?? '');
  if (!integrante) throw new Error('No existe la cuenta de LAB_EMAIL. Ejecuta primero npm run setup.');
  if (db.prepare('SELECT count(*) AS total FROM clientes').get().total > 0) {
    console.log('La base ya tiene clientes; no se cargaron datos de demostración.');
    return;
  }

  // Servicios con un reloj fijo: permite registrar pedidos "del pasado" para el historial y el gráfico.
  const servicios = (ahora) => {
    const reloj = () => new Date(ahora);
    const repoPedidos = crearRepositorioPedidos(db);
    const pagos = crearServicioPagos({ db, repositorio: crearRepositorioPagos(db), pedidos: repoPedidos, reloj });
    return { pagos, pedidos: crearServicioPedidos({ db, repositorio: repoPedidos, pagos, reloj }) };
  };

  /** Fecha local del negocio (p. ej. -05:00) a `dias` de hoy, a la hora indicada. */
  const fechaLocal = (dias, hora) => {
    const signo = config.offsetZonaHoraria.startsWith('-') ? -1 : 1;
    const [h, m] = config.offsetZonaHoraria.slice(1).split(':').map(Number);
    const local = new Date(Date.now() + signo * (h * 60 + m) * 60000 + dias * DIA_MS);
    return `${local.toISOString().slice(0, 10)}T${String(hora).padStart(2, '0')}:00:00${config.offsetZonaHoraria}`;
  };

  const clientes = crearServicioClientes({ repositorio: crearRepositorioClientes(db) });
  const [maria, diana, jose, andrea] = [
    ['María Zambrano', '0990000214', 'Prefiere coordinar por WhatsApp'],
    ['Diana Vera', '0990000632', null],
    ['José Cedeño', '0990000845', null],
    ['Andrea Mendoza', '0990000371', 'Cliente frecuente para eventos'],
  ].map(([nombreCompleto, telefono, notas]) => clientes.crear({ nombreCompleto, telefono, notas }, integrante));

  /** Registra un pedido "en" la fecha `registro`, con sus pagos y estados en orden. */
  const registrar = ({ registro, pedido, pagos = [], estados = [] }) => {
    const { pedidos, pagos: servicioPagos } = servicios(registro);
    const creado = pedidos.crear(pedido, integrante);
    for (const pago of pagos) servicioPagos.registrar(creado.id, { ...pago, fechaPago: registro }, integrante);
    for (const estado of estados) pedidos.cambiarEstado(creado.id, { estado });
    return creado;
  };
  const hace = (dias) => new Date(Date.now() - dias * DIA_MS).toISOString();

  // Historial de los últimos meses: pedidos entregados y pagados, para el gráfico de Finanzas.
  const historial = [
    [150, maria, 'Pastel', 'Tres leches', 80], [128, jose, 'Bocaditos', 'Dulces', 55],
    [118, andrea, 'Pastel', 'Chocolate', 120], [95, diana, 'Cupcakes', 'Vainilla', 36],
    [88, maria, 'Pastel', 'Naranja', 65], [62, andrea, 'Bocaditos', 'Salados', 90],
    [55, jose, 'Pastel', 'Red velvet', 70], [33, diana, 'Pastel', 'Chocolate', 110],
    [24, andrea, 'Cupcakes', 'Limón', 40], [12, maria, 'Pastel', 'Vainilla', 50],
  ];
  for (const [dias, cliente, tipoProducto, sabor, costo] of historial) {
    registrar({
      registro: hace(dias),
      pedido: {
        clienteId: cliente.id, tipoProducto, sabor, porciones: Math.round(costo / 2.5), diseno: 'Decoración clásica',
        fechaEntrega: new Date(Date.parse(hace(dias)) + 3 * DIA_MS).toISOString(), costoTotal: costo,
        anticipo: { monto: costo / 2, metodo: 'transferencia' },
      },
      pagos: [{ monto: costo / 2, metodo: 'efectivo' }],
      estados: ['en_proceso', 'listo', 'entregado'],
    });
  }

  // Pedidos activos: los mismos ejemplos que mostraban las pantallas.
  const ahora = new Date().toISOString();
  registrar({ registro: ahora, pedido: {
    clienteId: maria.id, tipoProducto: 'Pastel', sabor: 'Chocolate', porciones: 20,
    diseno: 'Crema rosa; "Feliz cumple, Ana"', fechaEntrega: fechaLocal(1, 14), costoTotal: 35,
    anticipo: { monto: 20, metodo: 'efectivo' },
  } });
  registrar({
    registro: ahora,
    pedido: {
      clienteId: diana.id, tipoProducto: 'Bocaditos', sabor: 'Salados', porciones: 60,
      diseno: '30 empanaditas + 30 mini sánduches', fechaEntrega: fechaLocal(1, 17), costoTotal: 45,
      anticipo: { monto: 45, metodo: 'transferencia' },
    },
    estados: ['en_proceso', 'listo'],
  });
  registrar({
    registro: ahora,
    pedido: {
      clienteId: jose.id, tipoProducto: 'Pastel', sabor: 'Vainilla', relleno: 'Manjar', porciones: 30,
      diseno: 'Tema de fútbol, colores azul y blanco', fechaEntrega: fechaLocal(5, 11), costoTotal: 60,
      anticipo: { monto: 25, metodo: 'transferencia' },
    },
    estados: ['en_proceso'],
  });
  registrar({ registro: ahora, pedido: {
    clienteId: andrea.id, tipoProducto: 'Cupcakes', sabor: 'Red velvet', porciones: 24,
    diseno: 'Toppers de graduación', fechaEntrega: fechaLocal(10, 16), costoTotal: 30,
  } });

  const total = db.prepare('SELECT count(*) AS total FROM pedidos').get().total;
  console.log(`Datos de demostración cargados: 4 clientes y ${total} pedidos (4 activos, ${total - 4} en el historial).`);
}

try {
  cargarDemo();
} finally {
  db.close();
}
