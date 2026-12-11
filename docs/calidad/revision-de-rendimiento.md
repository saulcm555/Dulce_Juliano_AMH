# Revisión de listas

| Archivo | Problema o patrón | Cambio y justificación |
|---|---|---|
| SolicitudesScreen.jsx y ListaSolicitudes.jsx | ScrollView montaba todas las solicitudes locales | Una FlatList con ID persistido, cabecera compuesta por formulario y contador, fila FilaSolicitud memorizada y renderItem estable. La descripción admite varias líneas, por lo que no se presupone una altura fija. |
| ClientesScreen.jsx y TarjetaCliente.jsx | La búsqueda volvía a presentar tarjetas con los mismos textos | Se mantiene FlatList con ID y filtro diferido. React.memo compara las props primitivas de la tarjeta. |
| PedidosScreens.jsx y App.js | La referencia al abrir un pedido cambiaba al abrir el modal | useCallback estabiliza la acción que reciben las tarjetas ya memorizadas. Se conserva la consulta filtrada y el orden del servidor. |
| InicioScreens.jsx | Resumen limitado a dos entregas | Se conserva ScrollView, TarjetaPedido y EstadoLista. |
| FinanzasScreen.jsx | Resumen agregado y gráfico de seis meses | Los totales los calcula el servidor. Se mantiene la estructura acotada. |
| FeriadosScreen.jsx | El filtro anual se repetía al ampliar el grupo visible | useMemo conserva las fechas futuras por datos y día. FlatList conserva los grupos de tres y las cabeceras de mes. FilaFeriado usa memo y una clave de fecha y nombre. |
| NegocioContext.jsx y SolicitudesContext.jsx | Posibles avisos por cambio de identidad | Ambos providers ya memorizan su valor. No se dividieron contextos sin medir. |

EstadoLista y useConsulta ya resuelven carga, error, vacío, reintento y caché en las consultas de Inicio, Pedidos, Clientes, Finanzas y Feriados. Solicitudes utiliza persistencia local con aviso de almacenamiento y formulario siempre disponible. Se conservan sus mensajes. Los formateadores siguen en utils/formato.js. Se mantienen las ventanas predeterminadas de virtualización hasta medir en dispositivo.

Mediciones de tiempo, memoria y fluidez pendientes en la [plantilla de rendimiento](../pruebas/plan-de-pruebas-manuales.md#pruebas-de-rendimiento).
