# Integración de APIs en Dulce Juliano

## Propósito y resultado

Dulce Juliano combina una API propia para gestionar clientes, pedidos, pagos e imágenes con una API pública para planificar entregas en feriados de Ecuador. La integración externa reemplaza las publicaciones de JSONPlaceholder por datos relacionados con la actividad de la pastelería.

Al elegir una fecha de entrega, el formulario consulta los feriados del año seleccionado. Si la fecha coincide con un feriado público nacional, muestra su nombre y recomienda confirmar disponibilidad y horario con el cliente. El aviso permite continuar con el registro: trabajar en un feriado es una decisión del negocio. Inicio ofrece un enlace a los próximos feriados del año actual y del siguiente.

## API propia

El backend Express y SQLite almacena clientes, pedidos, pagos e imágenes. Los servicios de la app usan `solicitarConSesion()` para enviar el JWT de SecureStore exclusivamente a la API configurada en `EXPO_PUBLIC_API_URL`. El servidor valida entradas, calcula saldos y protege las operaciones. El contrato está documentado en Swagger (`/docs`), el [README del backend](../backend/README.md) y el [manual del programador](manual-programador.md).

## API externa y contrato

Proveedor: **Nager.Date**, API pública HTTPS sin clave. Se usa la versión 4 indicada por la [documentación oficial](https://github.com/nager/Nager.Date/blob/main/doc/examples/rest-api.md), que anuncia el fin de soporte de v3 el 31 de enero de 2027.

```http
GET https://nagerholidays.com/api/v4/Holidays/EC/{anio}
Accept: application/json
```

| Campo del proveedor | Uso en la app |
| --- | --- |
| `date` | Fecha civil `AAAA-MM-DD`; se valida que exista y pertenezca al año consultado. |
| `name` | Etiqueta del proveedor. La interfaz traduce los nombres conocidos de Ecuador al español; si llega uno desconocido muestra «Feriado nacional». |
| `countryCode` | Debe ser `EC`. |
| `nationalHoliday` | Solo se incluyen los registros con valor `true`. |
| `holidayTypes` | Debe incluir `Public`; se excluyen observancias y otros tipos. |

El adaptador transforma la respuesta en `{ fecha, nombre }`, elimina duplicados por fecha y nombre, y ordena por fecha. Una respuesta mal formada se trata como error; una lista vacía válida se muestra como tal.

## Arquitectura y reutilización

- `src/servicios/feriados.js` concentra URL, validación, filtrado y errores del proveedor. No importa servicios de sesión ni envía JWT, cookies, nombres de clientes, pedidos o pagos.
- `src/hooks/useFeriados.js` gestiona carga, error, vacío y reintento. Consulta al cambiar de año y reutiliza los datos mientras se cambia de día u hora dentro de ese año. Cancela al cambiar de año o desmontarse y descarta respuestas anteriores.
- `AvisoFeriado` integra la comprobación junto al selector de entrega de `NuevoPedidoModal`, conservando el flujo real de guardado de la parte 2.
- `FeriadosScreen` presenta fechas futuras desde Inicio. Se conserva la ruta protegida `/publicaciones` para que los enlaces anteriores sigan funcionando.
- Se reutilizan `EstadoLista`, `Boton` y las funciones de fecha existentes. No se añaden dependencias.

La comprobación compara la clave del día en la hora local del teléfono con la fecha civil del proveedor. No convierte el feriado a medianoche UTC, lo que evitaría desplazarlo al día anterior en Ecuador. La fecha del pedido conserva su conversión habitual a ISO UTC al guardarse en la API propia.

## Disponibilidad y límites

La presentación muestra tres próximas fechas por vez, agrupadas por mes. El botón «Ver más» amplía la lista sin otra consulta de red; al cambiar de año vuelve a tres. El endpoint externo devuelve el año completo, pero ese contrato no determina cuántas fechas se presentan inicialmente. El próximo feriado se destaca con el tiempo que falta y cada fecha incluye una recomendación para organizar pedidos. Los textos de uso no exponen detalles técnicos del proveedor. Las traducciones y consejos se comparten entre el calendario y el aviso del registro mediante `src/utils/feriados.js`.

La solicitud tiene un tiempo máximo de **10 segundos**, también durante la lectura del JSON. Un fallo de red, HTTP, tiempo de espera o respuesta inválida produce un mensaje en español y ofrece reintento manual. Si no se pudo comprobar la fecha, el formulario lo dice expresamente y permite guardar el pedido; no asegura que ese día esté libre de feriados.

La consulta externa requiere conexión y no tiene caché persistente. La caché de negocio de la parte 2 continúa disponible para sus consultas. El calendario muestra únicamente los feriados nacionales que devuelve el proveedor: no cubre feriados locales, cierres de la pastelería ni cambios extraordinarios aún no registrados. No sustituye la confirmación de horarios con el cliente y no calcula traslados adicionales por cuenta propia.

## Verificación

Las pruebas automatizadas usan respuestas controladas y no dependen de la disponibilidad de Nager.Date:

| Prueba | Comportamiento verificado |
| --- | --- |
| `Feriados.test.js` | Contrato v4 sin credenciales, filtrado nacional y público, orden, duplicados, años y fechas inválidos, respuesta vacía, red, HTTP, JSON, timeout durante cabeceras y cuerpo, cancelación. |
| `FeriadosScreen.test.jsx` | Próximas fechas, cambio de año, carga, error, reintento, vacío, día local cerca de medianoche, respuestas tardías y desmontaje. |
| `NuevoPedidoModal.test.jsx` | Aviso al coincidir con feriado y guardado del pedido; guardado permitido cuando falla la consulta externa. |

La consulta real de `GET /api/v4/Holidays/EC/2026` respondió HTTP 200 y confirmó el contrato utilizado. La validación en un teléfono, el registro formal de pruebas manuales, el APK y el informe final completo corresponden a las partes 4 y 5.

En esta entrega pasaron las **301 pruebas de la app** (22 suites), las **56 pruebas del backend**, lint y la comprobación de tipos. La revisión visual en web, incluida una ventana de 390 px de ancho, comprobó el acceso desde Inicio, las fechas de 2026 y 2027, el aviso al elegir el 25 de diciembre de 2026 y su retirada al cambiar al día 26. Se utilizó una API propia con base de datos de prueba aislada; no se modificaron los datos del negocio.

Comandos reproducibles desde la raíz:

```sh
npm test
npm run lint
npm run typecheck
npm run backend:test
```

## Versión 4 de Android

Los conteos anteriores pertenecen a revisiones previas. La [ejecución de entrega](pruebas/resultados-entrega.md) recoge las comprobaciones del código actual y el procedimiento para reproducir las pruebas HTTP con dos roles.
