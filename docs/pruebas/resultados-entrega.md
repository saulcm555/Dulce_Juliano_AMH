# Verificación de la entrega interna

**13 de diciembre de 2026** · Código [224dd7d](https://github.com/saulcm555/Dulce_Juliano_AMH/commit/224dd7d1367a352b97c689a1d8504e00937e5bd1) · Windows, Node 22.17.0, npm 11.13.0, Expo SDK 58.

## Comprobaciones automáticas

| Comprobación | Resultado observado |
|---|---|
| `npm test -- --ci` | 338 pruebas aprobadas en 33 suites de Jest. Los módulos nativos se simulan. |
| `npm run backend:test` | 72 pruebas aprobadas con HTTP y SQLite. |
| `npm run lint` y `npm run typecheck` | Sin errores. |
| `npx expo install --check` | Dependencias compatibles tras alinear Expo, Router, FileSystem y UI. |
| `npx expo-doctor` | 20 de 20 comprobaciones aprobadas. |
| `npx expo export --platform web` | Exportación completada. |
| Navegador web | Se abrió el registro y se inició sesión. Se creó y editó un cliente sin pedido. Al recargar se solicitó el ingreso de nuevo porque el token web se mantiene en memoria. Tras entrar, se verificaron el nombre editado, el rol de administración y la salida al login. |
| Pedido en el navegador | Se editó el sabor de un pedido de USD 45 y se registró un abono en efectivo de USD 12. El detalle y Finanzas mostraron USD 33 por cobrar. SQLite conservó el nuevo sabor y un solo pago. El botón de eliminación dejó de estar disponible. |
| Feriados | Se ejecutó el adaptador en Node con el registro técnico sustituido por una salida de prueba. Se simuló la pérdida de red y se comprobó la recuperación con HTTP 200 de Nager.Date para 2026 y 2027, con 11 fechas filtradas por año. |
| APK de distribución interna | EAS completó la compilación de 1.0.0 (4) del código indicado. Se descargó el APK, se verificaron su firma v2 y SHA-256 y se comprobó que contiene la URL de la red local. ADB no detectó un dispositivo conectado. |
| API de demostración | Se crearon cuatro clientes y 14 pedidos. Desde el propio PC se comprobó la dirección de la LAN con login, perfil, clientes, pedidos y finanzas. |
| Prueba de migración en disco | Una base de versión 5 con dos cuentas pasó a versión 9. Administración conservó acceso y la segunda cuenta heredada quedó inactiva. Repetir la inicialización preservó ambos registros. |
| Reinicio y reintentos | Se repitieron las peticiones después de cerrar y reabrir la API y SQLite. Se conservó un pedido de USD 45 con un solo abono de USD 12 y saldo de USD 33. |
| Respaldo en entorno temporal | Se restauró una copia de SQLite y un adjunto de prueba. La imagen coincidió byte a byte, la integridad fue correcta y no se detectaron relaciones rotas. |

La [guía del APK](../build/guia-de-build-apk.md) identifica el binario y la dirección del servidor. Los casos en el teléfono se registran en el [plan manual](plan-de-pruebas-manuales.md). Quedan pendientes la instalación y el recorrido con dispositivo, la medición de rendimiento, la validación de uso y el ensayo de la sustentación.

## Postman y Newman

1. Iniciar una instancia aislada de la API y habilitar invitaciones. La colección crea una cuenta, clientes y pedidos de prueba. Conserva intencionalmente un historial de pago anulado.
2. Importar [Dulce Juliano](Dulce-Juliano.postman_collection.json) en Postman. Crear un entorno privado con `baseUrl` sin barra final, `adminCorreo`, `adminClave` e `invitacion`. Usar las credenciales vigentes de administración.
3. Usar el ejecutor de colecciones desde la primera solicitud. Las variables temporales generan un correo ficticio, contraseña, teléfono y fecha futura. Los tokens, IDs y claves de reintento existen solo dentro de la ejecución. Evitar exportar el entorno o las respuestas de login.
4. Para una ejecución por consola se puede usar `npx newman run docs/pruebas/Dulce-Juliano.postman_collection.json -e <entorno-privado.json>` con el entorno fuera del repositorio.

La ejecución con Newman sobre HTTP local y SQLite en memoria completó **32 solicitudes y 43 aserciones sin fallos**. Las respuestas de error de la tabla corresponden a rechazos esperados.

| Prueba | Método y ruta | Esperado | Observado |
|---|---|---:|---:|
| 01 · Disponibilidad de la API | `GET /health` | 200 | 200 |
| 02 · Denegar consulta sin sesión | `GET /clientes` | 401 | 401 |
| 03 · Registrar personal invitado | `POST /auth/registro` | 201 | 201 |
| 04 · Rechazar correo duplicado | `POST /auth/registro` | 409 | 409 |
| 05 · Ingresar como personal | `POST /auth/login` | 200 | 200 |
| 06 · Ingresar como administración | `POST /auth/login` | 200 | 200 |
| 07 · Verificar permisos | `GET /auth/me` | 200 | 200 |
| 08 · Validar campos de cliente | `POST /clientes` | 400 | 400 |
| 09 · Crear cliente | `POST /clientes` | 201 | 201 |
| 10 · Leer cliente compartido | `GET /clientes/{{clienteId}}` | 200 | 200 |
| 11 · Editar ubicación | `PATCH /clientes/{{clienteId}}` | 200 | 200 |
| 12 · Denegar borrado al personal | `DELETE /clientes/{{clienteId}}` | 403 | 403 |
| 13 · Crear pedido sin pagos | `POST /pedidos` | 201 | 201 |
| 14 · Consultar el pedido | `GET /pedidos/{{pedidoId}}` | 200 | 200 |
| 15 · Editar el pedido | `PATCH /pedidos/{{pedidoId}}` | 200 | 200 |
| 16 · Denegar eliminación al personal | `DELETE /pedidos/{{pedidoId}}` | 403 | 403 |
| 17 · Eliminar pedido sin pagos | `DELETE /pedidos/{{pedidoId}}` | 204 | 204 |
| 18 · Confirmar ausencia | `GET /pedidos/{{pedidoId}}` | 404 | 404 |
| 19 · Eliminar cliente sin relaciones | `DELETE /clientes/{{clienteId}}` | 204 | 204 |
| 20 · Crear cliente para cobros | `POST /clientes` | 201 | 201 |
| 21 · Crear pedido para cobros | `POST /pedidos` | 201 | 201 |
| 22 · Bloquear borrado de cliente con pedidos | `DELETE /clientes/{{clienteId}}` | 409 | 409 |
| 23 · Registrar un abono | `POST /pedidos/{{pedidoId}}/pagos` | 201 | 201 |
| 24 · Repetir sin duplicar el abono | `POST /pedidos/{{pedidoId}}/pagos` | 201 | 201 |
| 25 · Rechazar un monto diferente con la misma clave | `POST /pedidos/{{pedidoId}}/pagos` | 409 | 409 |
| 26 · Comprobar saldo y un solo abono | `GET /pedidos/{{pedidoId}}` | 200 | 200 |
| 27 · Bloquear eliminación con pago | `DELETE /pedidos/{{pedidoId}}` | 409 | 409 |
| 28 · Denegar anulación al personal | `POST /pedidos/{{pedidoId}}/pagos/{{pagoId}}/anulacion` | 403 | 403 |
| 29 · Anular pago con motivo | `POST /pedidos/{{pedidoId}}/pagos/{{pagoId}}/anulacion` | 200 | 200 |
| 30 · Conservar el historial anulado | `DELETE /pedidos/{{pedidoId}}` | 409 | 409 |
| 31 · Verificar saldo después de anular | `GET /pedidos/{{pedidoId}}` | 200 | 200 |
| 32 · Consultar finanzas | `GET /finanzas/resumen` | 200 | 200 |

## Guion de demostración

1. Mostrar la versión instalada y comprobar que la API responde con Metro detenido.
2. Registrar una cuenta invitada y entrar. Recorrer Hoy, Pedidos, Clientes y Finanzas.
3. Crear un cliente sin pedido, registrar una entrega en una fecha con feriado y adjuntar una referencia. Editar el producto y comprobar la persistencia tras recargar.
4. Registrar un abono y comparar el saldo con Finanzas. Desconectar la red, consultar la última lista y recuperar la conexión.
5. Entrar como administración y demostrar la eliminación de otro pedido sin pagos. Confirmar que se protege el pedido cobrado incluso si se anula su pago.
6. Mostrar permisos, recordatorio local, historial, colección y cierre. Atrás debe permanecer fuera del área privada.

Para validar el uso real, pedir a la beneficiaria que registre un pedido, encuentre la entrega y compruebe un saldo con datos ficticios. Registrar fecha, observaciones y acuerdos. No publicar datos privados.
