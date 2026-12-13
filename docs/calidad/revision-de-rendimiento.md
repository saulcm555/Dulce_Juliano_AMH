# Revisión de listas

| Archivo | Problema o patrón | Cambio y justificación |
|---|---|---|
| ClientesScreen.jsx y TarjetaCliente.jsx | La búsqueda volvía a presentar tarjetas con los mismos textos | Se mantiene FlatList con ID y filtro diferido. React.memo compara las props primitivas de la tarjeta. |
| PedidosScreens.jsx y App.js | La referencia al abrir un pedido cambiaba al abrir el modal | useCallback estabiliza la acción que reciben las tarjetas ya memorizadas. Se conserva la consulta filtrada y el orden del servidor. |
| InicioScreens.jsx | Resumen limitado a dos entregas | Se conserva ScrollView, TarjetaPedido y EstadoLista. |
| FinanzasScreen.jsx | Resumen agregado y gráfico de seis meses | Los totales los calcula el servidor. Se mantiene la estructura acotada. |
| FeriadosScreen.jsx | El filtro anual se repetía al ampliar el grupo visible | useMemo conserva las fechas futuras por datos y día. FlatList conserva los grupos de tres y las cabeceras de mes. FilaFeriado usa memo y una clave de fecha y nombre. |
| NegocioContext.jsx | Posibles avisos por cambio de identidad | El provider ya memoriza su valor. No se dividió el contexto sin medir. |

EstadoLista y useConsulta ya resuelven carga, error, vacío, reintento y caché en las consultas de Inicio, Pedidos, Clientes, Finanzas y Feriados. Los formateadores siguen en utils/formato.js. Se mantienen las ventanas predeterminadas de virtualización hasta medir en dispositivo.

Mediciones de tiempo, memoria y fluidez pendientes en la [plantilla de rendimiento](../pruebas/plan-de-pruebas-manuales.md#pruebas-de-rendimiento).

## Paginación de la versión 4

Pedidos y Clientes conservan FlatList y los filtros diferidos. Se pueden solicitar páginas de hasta 100 elementos. La prueba `Paginacion.test.jsx` recorre 205 registros y comprueba doble toque y recarga. La prueba de Clientes cubre error en la segunda página y reintento. Siguen pendientes los tiempos y la observación de fluidez en dispositivo.
