# API de Dulce Juliano

API REST de la pastelería: autenticación, clientes, pedidos, pagos, imágenes y finanzas. Express 5 sobre SQLite (`node:sqlite`) con JWT. Requiere Node ≥ 22.14. Arranque y red: [README principal](../README.md).

```sh
npm run backend:install   # dependencias
npm run backend:setup     # backend/.env con claves aleatorias + cuenta de laboratorio
npm run backend:demo      # opcional: 4 clientes y 14 pedidos de ejemplo (solo si la base no tiene clientes)
npm run backend:start     # http://localhost:3000 · Swagger en /docs
npm run backend:test      # pruebas (no usan .env ni la base real)
npm run backend:check     # con la API iniciada: comprueba endpoints reales, solo lectura
```

## Contrato

Todo, salvo `/health`, `/openapi.json`, `/docs`, `POST /auth/login` y `POST /auth/registro`, exige `Authorization: Bearer <accessToken>`. El contrato completo, con ejemplos, está en **Swagger (`/docs`)**; esta tabla es el resumen.

| Método y ruta | Uso |
| --- | --- |
| `POST /auth/registro` | Nombre, correo, password y codigo. Devuelve 201 y el perfil de personal. Admite 10 intentos por IP cada 15 minutos. |
| `POST /auth/login` | `{correo, password}` → `{accessToken, tokenType, expiresIn}`. 30 intentos por IP cada 15 min. |
| `GET /auth/me` | Perfil `{id, nombre, correo, rol}` |
| `PATCH /auth/me` | Actualiza `nombre`, `correo` o `nuevaPassword`. Para correo o contraseña exige `passwordActual`. Devuelve `{usuario, accessToken}`. Máximo 15 intentos por IP cada 15 min. |
| `GET /clientes?busqueda=&pagina=&limite=` | Lista alfabética. Busca por nombre sin tildes o por teléfono. |
| `POST /clientes` · `GET/PATCH/DELETE /clientes/{id}` | Nombre y teléfono obligatorios; `ubicacion` y `notas` (descripción) opcionales. Teléfono único (409). No se elimina un cliente con pedidos (409). |
| `GET /pedidos?estado=&estadoPago=&clienteId=&desde=&hasta=&busqueda=&orden=&pagina=&limite=` | Ordenados por fecha de entrega. `estado` admite varios: `pendiente,en_proceso,listo`. |
| `POST /pedidos` | Crea el pedido con `anticipo` opcional `{monto, metodo}` en la misma transacción. |
| `GET /pedidos/{id}` · `PATCH /pedidos/{id}` | Detalle con `pagos`. Editar solo si no está entregado ni cancelado. |
| `DELETE /pedidos/{id}` | Administración. Solo pedidos activos sin ningún pago, incluido anulado. Devuelve 204. |
| `PATCH /pedidos/{id}/estado` | `{estado}` según el flujo de abajo. |
| `GET/POST /pedidos/{id}/pagos` · `POST /pedidos/{id}/pagos/{pagoId}/anulacion` | Abonos. Un pago mal registrado se anula con `{motivo}`; nunca se borra. |
| `PUT/GET/DELETE /pedidos/{id}/imagenes/{referencia\|comprobante}` | Multipart, campo `imagen`. JPG, PNG o WEBP de hasta 5 MB. |
| `GET /finanzas/resumen?meses=6` | Cobrado del mes, saldo pendiente, pedidos activos e ingresos por mes. |

**Listas paginadas:** `{ "datos": [...], "paginacion": { "pagina": 1, "limite": 20, "total": 37 } }`.

**Errores:** siempre `{ "message": "..." }`. En los 400 de validación también llega `errores` con el mensaje de cada campo, por ejemplo `{ "errores": { "telefono": "Ingresa un teléfono de 7 a 15 dígitos.", "anticipo.monto": "Debe ser mayor que 0." } }`. Los campos desconocidos también se rechazan con 400.

| Código | Significado |
| --- | --- |
| 400 | Datos inválidos |
| 401 | Sin token, token inválido o vencido: volver al login |
| 404 | No existe |
| 409 | Regla de negocio (teléfono repetido, pago mayor que el saldo, cambio de estado no permitido…). Mostrar `message` al usuario. |
| 413 / 415 | Imagen demasiado grande / formato no admitido |
| 429 | Demasiados intentos de login |

## Reglas de negocio

- **Edición de cuenta:** la nueva contraseña debe tener entre 12 y 256 caracteres. Cambiar correo o contraseña invalida los tokens anteriores; la app guarda el nuevo token para continuar la sesión actual. El nombre puede editarse sin pedir la contraseña. No cambia la cuenta propietaria ni los datos del negocio. Las migraciones se aplican al reiniciar la API.

- **Dinero:** la API recibe y devuelve dólares con hasta 2 decimales; internamente se guardan centavos enteros. `montoPagado`, `saldoPendiente` y `estadoPago` se calculan a partir de los pagos, nunca se envían.
- **Fechas:** ISO 8601 con zona (`2027-01-10T14:00:00-05:00`). Las respuestas vienen en UTC (`...Z`). La entrega debe ser futura al crear o cambiarla. Un pago puede tener fecha pasada, pero no futura.
- **Estados:** `pendiente → en_proceso → listo → entregado`. Se puede retroceder un paso y cancelar mientras no esté entregado. Para entregar, el saldo debe ser 0. `entregado` y `cancelado` son finales: no se editan ni aceptan pagos. Un pedido cancelado tiene saldo 0.
- **Pagos:** no pueden superar el saldo. El `tipo` se deduce de los pagos vigentes: el primero es `anticipo`, el que completa el costo es `liquidacion` y el resto son `abono`.
- **Anulación:** los pagos no se borran ni se editan. La API lo valida y la base lo repite con triggers: la única modificación posible es pasar de vigente a anulado, de una vez, con fecha, responsable y motivo, y solo en pedidos no finalizados. Los triggers frenan errores o SQL escrito a mano, pero no son una barrera de seguridad: quien tenga acceso al archivo `.sqlite` puede quitarlos. Un pago mal registrado se anula con un motivo: queda en el historial con `anulacion: {fecha, motivo, anuladoPor}`, `tipo: null`, y deja de sumar al pedido y a Finanzas. Es definitiva y solo se permite en pedidos no finalizados. Para corregir un monto: anular y registrar otro.
- **Pendiente de definir con el negocio:** reembolsos de pedidos cancelados. Hoy el dinero cobrado de un pedido cancelado sigue contando como ingreso.
- **Código del pedido:** `DJ-` + (1000 + id). Se puede buscar con `busqueda=DJ-1001`.
- **Imágenes.** El servidor comprueba el formato y genera nombres aleatorios. La app descarga los archivos con autorización en una caché por cuenta y revisión. El borrado mediante DELETE exige administración.
- **Finanzas:** los meses se cortan con la hora del negocio (`OFFSET_ZONA_HORARIA`, por defecto `-05:00`).

Ejemplo de subida desde la app (Expo):

```js
const formulario = new FormData();
formulario.append('imagen', { uri: asset.uri, name: 'referencia.jpg', type: asset.mimeType ?? 'image/jpeg' });
await fetch(`${API_URL}/pedidos/${id}/imagenes/referencia`, {
  method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: formulario,
});
```

## Arquitectura

Cada módulo de `src/modulos/` tiene tres capas con una sola responsabilidad:

| Capa | Responsabilidad |
| --- | --- |
| `rutas.js` | HTTP: lee parámetros, llama al servicio y elige el código de estado |
| `servicio.js` | Validación y reglas de negocio; agrupa escrituras en transacciones |
| `repositorio.js` | SQL parametrizado; sin reglas |

| Archivo | Responsabilidad |
| --- | --- |
| `src/app.js` | Compone servicios y rutas; separa rutas públicas de privadas |
| `src/database.js` | Conexión, migraciones (`PRAGMA user_version`) y `transaccion()` |
| `src/http/` | Autenticación JWT, validación y formato de errores |
| `src/compartido/` | Estados, transiciones y normalización de búsquedas |
| `src/openapi.js` | Contrato Swagger. `test/seguridad.test.js` falla si una ruta privada no está documentada. |
| `scripts/` | `setup`, `seed` (cuenta), `demo` (datos de ejemplo) y `check` (comprobación) |

**Para cambiar el esquema** agrega una migración nueva al final de `MIGRACIONES` en `src/database.js`. Nunca edites una que ya se publicó: las bases existentes no la volverían a ejecutar.

**Respaldo:** `data/` contiene la base (`.sqlite` y sus archivos `-wal`/`-shm`) y las imágenes. Detén la API antes de copiarla. Está excluida de Git.

## Probar con Swagger

1. Abre `/docs/`, ejecuta `POST /auth/login` con `LAB_EMAIL` y `LAB_PASSWORD` de `backend/.env` y copia `accessToken` en **Authorize** (sin escribir `Bearer`).
2. Crea un cliente con `POST /clientes` y usa su `id` en `POST /pedidos` con un `anticipo`.
3. Registra un abono en `POST /pedidos/{id}/pagos`, avanza el estado y consulta `GET /finanzas/resumen`.
4. Pulsa **Logout** en Authorize y repite cualquier ruta: `401`.

No pongas tokens reales en capturas, archivos ni commits. La API no registra cuerpos, tokens ni encabezados.
## Contratos de escritura

- `Idempotency-Key` acepta de 8 a 128 caracteres alfanuméricos, guion y guion bajo. La app lo envía en POST de clientes, pedidos y pagos. Una misma cuenta puede recuperar la operación con los mismos datos. Otra carga con esa clave y esa ruta provoca 409. Los clientes anteriores que omiten la cabecera no tienen esta protección.
- En PATCH y DELETE de pedidos, enviar `X-Revision` con la `revision` obtenida en el detalle. Un cambio desde la lectura produce 409. Recargar antes de confirmar de nuevo.
- El middleware lee el rol actual en SQLite. Un token ausente, inválido o de una cuenta inactiva produce 401. Una sesión sin permisos produce 403. Solo administración elimina registros y anula pagos.
- Registro y permisos se configuran según el [inicio rápido](../README.md#incorporar-personal). Probar con la [colección de Postman](../docs/pruebas/Dulce-Juliano.postman_collection.json) en una base aislada.
