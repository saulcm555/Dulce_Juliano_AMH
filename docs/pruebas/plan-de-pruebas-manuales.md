# Plan y registro de pruebas

Usa una cuenta y datos de laboratorio. Anota la versión instalada, la fecha y la persona que ejecuta cada prueba. En los casos pendientes deja el resultado obtenido en blanco hasta observarlo. Los casos API se pueden repetir en Swagger con el JWT de la cuenta local. Conserva únicamente capturas sin credenciales ni datos personales.

| ID | Objetivo | Precondiciones | Pasos | Resultado esperado | Resultado obtenido | Estado | Fecha | Responsable | Correcciones aplicadas |
|---|---|---|---|---|---|---|---|---|---|
| M01 | Sesión | APK y cuenta del seed | Entrar, cerrar sesión y volver atrás | Abre Inicio y después protege las rutas privadas | | Pendiente | | | |
| M02 | CRUD de clientes (Swagger) | JWT y teléfono nuevo | POST cliente, GET por ID, PATCH teléfono, DELETE y consultar de nuevo | 201, lectura y edición 200, borrado 204, consulta 404 | | Pendiente | | | |
| M03 | Pedido en feriado | Cliente y fecha futura de Nager.Date | Desde Pedidos registrar pastel, elegir el feriado, revisar aviso y guardar | Alerta informativa y detalle persistido con la fecha elegida | | Pendiente | | | |
| M04 | Filtrar entregas | Pedidos activos, entregados y cancelados en días distintos | Comparar Activos, Hoy e Historial con sus fechas y estados | Hoy incluye entregados de hoy y excluye cancelados. Historial incluye entregados y cancelados | | Pendiente | | | |
| M05 | Registrar abono | Pedido activo de $45 sin pagos | Abonar $15, recargar detalle, liquidar los $30 restantes | Saldo $30 tras el abono y $0 después de liquidar | | Pendiente | | | |
| M06 | Finanzas | Anotar totales del mes y saldo antes del pago | Registrar un abono vigente de $15 y actualizar Finanzas | Cobrado del mes sube $15 y saldo agregado baja $15 | | Pendiente | | | |
| M07 | Feriados desde Inicio | Internet y sesión | Abrir Próximos feriados, alternar año y ampliar fechas | Muestra fechas de Ecuador agrupadas por mes o mensaje vacío | | Pendiente | | | |
| M08 | Recordatorio local | Android con permiso de avisos | Crear un pedido con entrega próxima, esperar el aviso y tocarlo. Cancelar otro y cerrar sesión | Se abre el pedido correcto. El cancelado deja de generar avisos | | Pendiente | | | |
| M09 | Push remoto opcional | Requiere integración adicional | Si se incorpora, registrar token, enviar y comprobar recepción en segundo plano | Recepción remota comprobada con token oculto | | Fuera de alcance | | | |
| M10 | Carga y vacío | Cuenta de laboratorio y red lenta | Abrir Clientes y buscar un teléfono inexistente | Indicador de carga seguido de mensaje vacío | | Pendiente | | | |
| M11 | Error y reintento | Consulta nueva sin caché | Interrumpir conexión, abrir la consulta, reconectar y pulsar Reintentar | Mensaje de error y recuperación de datos | | Pendiente | | | |
| M12 | Caché sin conexión | Cargar Pedidos con red | Desconectar, volver a Pedidos con el mismo filtro y refrescar | Lista guardada visible con aviso de antigüedad | | Pendiente | | | |
| M14 | Validación 400 | JWT válido | POST /clientes con teléfono abc y nombre A | 400 con errores por campo | | Pendiente | | | |
| M15 | Recurso 404 | JWT válido | GET /clientes/999 en base aislada vacía | 404 | | Pendiente | | | |
| M16 | Conflicto 409 | Cliente con teléfono registrado | POST /clientes con ese teléfono y otro nombre | 409 y se conserva el cliente original | | Pendiente | | | |
| M17 | Imagen de referencia por cámara | Teléfono con pedido editable | En la sección de referencia abrir cámara, conceder permiso, elegir foto, guardar y reabrir detalle | Se recupera la imagen asociada al pedido y al tipo correcto | | Pendiente | | | |
| M18 | Imagen de referencia por galería | Teléfono con pedido editable | En la sección de referencia abrir galería, conceder permiso, elegir foto, guardar y reabrir detalle | Se recupera la imagen asociada al pedido y al tipo correcto | | Pendiente | | | |
| M19 | Imagen de comprobante por cámara | Teléfono con pedido editable | En la sección de comprobante abrir cámara, conceder permiso, elegir foto, guardar y reabrir detalle | Se recupera la imagen asociada al pedido y al tipo correcto | | Pendiente | | | |
| M20 | Imagen de comprobante por galería | Teléfono con pedido editable | En la sección de comprobante abrir galería, conceder permiso, elegir foto, guardar y reabrir detalle | Se recupera la imagen asociada al pedido y al tipo correcto | | Pendiente | | | |
| M21 | Registro | Invitación vigente | Registrar un correo, repetirlo y probar código incorrecto | Solo una cuenta de personal y errores de campo | | Pendiente | | | |
| M22 | Dos roles | Cuenta de cada rol | Abrir el mismo pedido con ambas cuentas | Ambas consultan el negocio. Solo administración puede anular o eliminar | | Pendiente | | | |
| M23 | Perfil editado | Base de ensayo | Cambiar correo y contraseña, repetir setup y seed y reiniciar | Solo las credenciales actuales funcionan y el token anterior es inválido | | Pendiente | | | |
| M24 | CRUD de pedidos | Administración y pedido pendiente sin pagos | Crear, abrir, modificar, recargar, eliminar y volver a consultar | Conserva los cambios y tras borrar no aparece ni se reutiliza su código | | Pendiente | | | |
| M25 | Integridad del historial | Historial con abonos | Intentar borrar un pedido con pago vigente, otro anulado, un cancelado y un entregado | Ninguno se elimina | | Pendiente | | | |
| M26 | Confirmación reforzada | Pedido en proceso o listo sin pagos | Probar un código incorrecto, cerrar y repetir con el correcto | Solo se elimina al introducir el código del pedido | | Pendiente | | | |
| M27 | Clientes | Teléfono nuevo | Crear sin pedido, editar y borrar. Repetir con teléfono ocupado y con pedidos vinculados | Controla ambos conflictos y refleja los cambios al recargar | | Pendiente | | | |
| M28 | Abono repetido | Pedido de USD 45 | Interrumpir la respuesta de un abono de USD 12 y reintentar | Un pago y saldo de USD 33 en detalle y Finanzas | | Pendiente | | | |
| M29 | Paginación | 205 registros ficticios | Cargar más, fallar en la segunda página, reintentar y buscar | El primer bloque permanece, aparecen filas únicas y el filtro reinicia las páginas | | Pendiente | | | |
| M30 | Cambio de cuenta | Dos cuentas en un dispositivo | Salir durante una carga y entrar con otra cuenta | Sin fotos, caché privada ni operaciones tardías de la sesión anterior | | Pendiente | | | |
| M31 | Conflicto de edición | Dos sesiones abiertas | Abrir el mismo pedido y enviar dos cambios a partir de la misma revisión | El segundo cambio solicita recargar | | Pendiente | | | |
| M32 | APK sin Metro | APK interno y API accesible | Instalar, comprobar versión y abrir sin Metro. Recorrer Hoy, Pedidos, Clientes y Finanzas | Arranque estable y consultas reales | | Pendiente | | | |
| M33 | Permisos denegados | Android sin acceso concedido | Denegar cámara, galería y avisos. Cerrar sesión y volver a entrar | Explicación útil y login disponible | | Pendiente | | | |
| M34 | Elección de servidor | APK 6 y una API del proyecto | Instalar, escribir la IP de la computadora y pulsar Probar y guardar. Cerrar y abrir la app | El login muestra el servidor elegido y conserva la dirección | Actualización desde el APK 4 en Android 11. Tras el reinicio conservó el puerto 3000 y se abrió Hoy con la cuenta de ensayo | Aprobada en emulador | 14/12/2026 | Prueba automatizada con ADB | Ninguna |
| M35 | Cambio de servidor | Dos instancias independientes en el mismo PC | Cerrar sesión, elegir Cambiar servidor, probar la segunda API y luego un puerto sin servicio | El fallo conserva el último destino válido. La segunda instalación pide sus propias credenciales | Android 11 mostró Ensayo A en 3000, conservó 3101 tras fallar 3109 y mostró Ensayo B al ingresar en 3101 | Aprobada en emulador | 14/12/2026 | Prueba automatizada con ADB | Ninguna |
| M36 | Volver a escribir la IP | APK 7 sobre APK 6 en Android 11 | Escribir con el teclado táctil, pulsar Atrás, volver a tocar el campo, tocar fuera y cambiar de aplicación. Corregir la IP y guardar | Se conserva el texto y el teclado se abre al volver a tocar | Cinco ciclos con Atrás, regreso desde segundo plano, edición del puerto y conexión después de corregir un error | Aprobada con teclado táctil en emulador | 14/12/2026 | Prueba automatizada con ADB | Liberar el foco al ocultarse el teclado y colocar la IP antes de la ayuda |

En M36 se pulsaron las teclas del teclado virtual del emulador. Al inyectar la cadena con `adb shell input text` se observó que a veces hizo falta un toque adicional tras pulsar Atrás. Queda por contrastar en un teléfono físico.

Por ejecución anotar también el SHA, el identificador del APK, dispositivo, versión de Android, datos de ensayo y evidencia. Las [pruebas automáticas de la versión 4](resultados-entrega.md) se registran por separado.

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
| | | Buscar clientes y alternar filtros de pedidos | | | | |
| | | Actualizar Finanzas y ampliar feriados | | | | |
