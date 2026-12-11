# Plan y registro de pruebas

Usa una cuenta y datos de laboratorio. Anota la versión instalada, la fecha y la persona que ejecuta cada prueba. En los casos pendientes deja el resultado obtenido en blanco hasta observarlo. Los casos API se pueden repetir en Swagger con el JWT de la cuenta local. Conserva únicamente capturas sin credenciales ni datos personales.

| ID | Objetivo | Precondiciones | Pasos | Resultado esperado | Resultado obtenido | Estado | Fecha | Responsable | Correcciones aplicadas |
|---|---|---|---|---|---|---|---|---|---|
| M01 | Sesión | APK y cuenta del seed | Entrar, cerrar sesión y volver atrás | Abre Inicio y después protege las rutas privadas | | Pendiente | | | |
| M02 | CRUD de clientes (Swagger) | JWT y teléfono nuevo | POST cliente, GET por ID, PATCH teléfono, DELETE y consultar de nuevo | 201, lectura y edición 200, borrado 204, consulta 404 | | Pendiente | | | |
| M03 | Pedido en feriado | Cliente y fecha futura de Nager.Date | Desde Inicio registrar pastel, elegir el feriado, revisar aviso y guardar | Alerta informativa y detalle persistido con la fecha elegida | | Pendiente | | | |
| M04 | Filtrar entregas | Pedidos activos, entregados y cancelados en días distintos | Comparar Activos, Hoy e Historial con sus fechas y estados | Hoy incluye entregados de hoy y excluye cancelados. Historial incluye entregados y cancelados | | Pendiente | | | |
| M05 | Registrar abono | Pedido activo de $45 sin pagos | Abonar $15, recargar detalle, liquidar los $30 restantes | Saldo $30 tras el abono y $0 después de liquidar | | Pendiente | | | |
| M06 | Finanzas | Anotar totales del mes y saldo antes del pago | Registrar un abono vigente de $15 y actualizar Finanzas | Cobrado del mes sube $15 y saldo agregado baja $15 | | Pendiente | | | |
| M07 | Feriados desde Inicio | Internet y sesión | Abrir Próximos feriados, alternar año y ampliar fechas | Muestra fechas de Ecuador agrupadas por mes o mensaje vacío | | Pendiente | | | |
| M08 | Notificación local | Android con permisos | Pulsar Enviar Notificación Local y observar bandeja y canal | Llega la notificación local según los permisos | | Pendiente | | | |
| M09 | Notificación push | APK físico con FCM y red | Registrar token en el panel, enviar mensaje de prueba mediante Expo y revisar recibo y bandeja | Recepción en segundo plano en el dispositivo destinatario | | Pendiente | | | |
| M10 | Carga y vacío | Cuenta de laboratorio y red lenta | Abrir Clientes y buscar un teléfono inexistente | Indicador de carga seguido de mensaje vacío | | Pendiente | | | |
| M11 | Error y reintento | Consulta nueva sin caché | Interrumpir conexión, abrir la consulta, reconectar y pulsar Reintentar | Mensaje de error y recuperación de datos | | Pendiente | | | |
| M12 | Caché sin conexión | Cargar Pedidos con red | Desconectar, volver a Pedidos con el mismo filtro y refrescar | Lista guardada visible con aviso de antigüedad | | Pendiente | | | |
| M13 | Solicitudes locales | Pantalla Solicitudes | Agregar dos, eliminar la segunda y reabrir la pantalla | Contador y registros coinciden después de reabrir | | Pendiente | | | |
| M14 | Validación 400 | JWT válido | POST /clientes con teléfono abc y nombre A | 400 con errores por campo | | Pendiente | | | |
| M15 | Recurso 404 | JWT válido | GET /clientes/999 en base aislada vacía | 404 | | Pendiente | | | |
| M16 | Conflicto 409 | Cliente con teléfono registrado | POST /clientes con ese teléfono y otro nombre | 409 y se conserva el cliente original | | Pendiente | | | |
| M17 | Imagen de referencia por cámara | Teléfono con pedido editable | En la sección de referencia abrir cámara, conceder permiso, elegir foto, guardar y reabrir detalle | Se recupera la imagen asociada al pedido y al tipo correcto | | Pendiente | | | |
| M18 | Imagen de referencia por galería | Teléfono con pedido editable | En la sección de referencia abrir galería, conceder permiso, elegir foto, guardar y reabrir detalle | Se recupera la imagen asociada al pedido y al tipo correcto | | Pendiente | | | |
| M19 | Imagen de comprobante por cámara | Teléfono con pedido editable | En la sección de comprobante abrir cámara, conceder permiso, elegir foto, guardar y reabrir detalle | Se recupera la imagen asociada al pedido y al tipo correcto | | Pendiente | | | |
| M20 | Imagen de comprobante por galería | Teléfono con pedido editable | En la sección de comprobante abrir galería, conceder permiso, elegir foto, guardar y reabrir detalle | Se recupera la imagen asociada al pedido y al tipo correcto | | Pendiente | | | |

## Evidencia automatizada del 10 de diciembre de 2026

El registro siguiente corresponde a ejecuciones locales de Codex. La suite del servidor abre sockets HTTP en loopback y usa SQLite y almacenamiento temporal reales. Las pruebas de componentes simulan los módulos nativos.

| ID | Objetivo | Precondiciones | Pasos | Esperado | Obtenido | Estado | Fecha | Responsable | Correcciones aplicadas |
|---|---|---|---|---|---|---|---|---|---|
| A01 | Preparar cuenta y base | Dependencias backend instaladas | npm run backend:setup | Setup finaliza y seed utilizable | Setup correcto y posterior login 200 | Aprobado | 2026-12-10 | Codex | Instaladas dependencias del lockfile del backend |
| A02 | Salud y autenticación | Servidor local en puerto 38742 | npm run backend:check | Salud, login y perfil válidos 200, perfil sin JWT 401 | Coincidieron los códigos y datos públicos del perfil, login incompleto 400 y clave incorrecta 401 | Aprobado | 2026-12-10 | Codex | — |
| A03 | Lecturas de negocio | Mismo servidor | Consultar clientes, pedidos y finanzas con y sin JWT usando backend:check | 200 y 401 respectivamente | Las seis peticiones coincidieron | Aprobado | 2026-12-10 | Codex | — |
| A04 | Contratos de negocio | SQLite aislada y servidor HTTP de test/apoyo.js | npm run backend:test | CRUD, saldos, anulaciones, imágenes, filtros y errores 400/404/409 pasan | 56 pruebas aprobadas en 10 suites de node:test | Aprobado | 2026-12-10 | Codex | Restauración de dependencias |
| A05 | Regresión móvil | Dependencias de la app | npm test | Pasan servicios, pantallas, caché, solicitudes y configuración | 321 pruebas de Jest aprobadas en 25 suites | Aprobado | 2026-12-10 | Codex | Virtualización de Solicitudes y validación del perfil preview |

## Pruebas de rendimiento

Usa el mismo dispositivo, conjunto de datos y versión de Android en ambas ejecuciones. Registra el tiempo hasta ver las primeras filas, pausas al desplazarte y si el formulario conserva foco. Repite con escalado de texto y descripciones largas.

| Dispositivo / Android | Commit / APK | Escenario | Registros | Tiempo o memoria observados | Observaciones | Fecha y responsable |
|---|---|---|---|---|---|---|
| | | Abrir, desplazar y eliminar una solicitud | | | | |
| | | Buscar clientes y alternar filtros de pedidos | | | | |
| | | Actualizar Finanzas y ampliar feriados | | | | |
