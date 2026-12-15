# Dulce Juliano

Dulce Juliano organiza los pedidos de una pastelería. Cada integrante usa su propia cuenta y comparte clientes, pedidos y finanzas con el equipo. Los clientes son contactos del negocio. Los [recordatorios de entrega](docs/recordatorios-entregas.md) son locales.

La app usa Expo SDK 58, React Native y Expo Router. La API usa Express 5 y SQLite. Se requiere **Node.js 22.14 o superior** y npm. Node 22 puede mostrar un aviso experimental de SQLite.

## Arranque rápido

Desde la carpeta del proyecto, una sola vez:

```sh
npm ci
npm run backend:install
npm run backend:setup
```

Opcional, para tener clientes y pedidos de ejemplo (solo actúa si la base no tiene clientes):

```sh
npm run backend:demo
```

En la primera instalación, `backend:setup` crea el archivo privado `backend/.env` con contraseña, secreto de firma y código de invitación aleatorios. Solo crea la cuenta de administración si la base no tiene integrantes. Repetirlo conserva el correo, la contraseña y el historial.

### Incorporar personal

1. Para el primer ingreso del administrador, consultar `LAB_EMAIL` y `LAB_PASSWORD` en el servidor. Cambiar el perfil en Ajustes.
2. Compartir por un canal privado el valor de `CODIGO_INVITACION` con quien debe acceder. En una instalación anterior, añadir esa variable con un valor aleatorio de 12 a 256 caracteres y reiniciar la API. El valor vacío cierra las altas.
3. En la pantalla de acceso, pulsar **Crear cuenta con invitación**, completar los campos y volver al login. El servidor asigna el rol de personal. Rotar el código después de las altas previstas.

| Operación | Personal | Administración |
|---|---|---|
| Consultar, crear y editar clientes y pedidos, cambiar el estado y registrar abonos | Sí | Sí |
| Consultar finanzas y editar el propio perfil | Sí | Sí |
| Eliminar clientes sin pedidos, pedidos elegibles o quitar una imagen | No | Sí |
| Anular un pago vigente con motivo, en un pedido activo | No | Sí |
| Borrar pagos o editar credenciales ajenas | No | No |

En bases antiguas la cuenta que ya podía ingresar conserva la administración. Las otras cuentas históricas quedan inactivas para evitar accesos accidentales. Revisarlas antes de habilitar cualquier acceso.

Configura el destino (elige un solo comando):

```sh
npm run configurar:api -- telefono
npm run configurar:api -- android
npm run configurar:api -- web
```

`telefono` detecta la IP del PC; si existen varias, muestra los comandos para elegir la de la Wi-Fi compartida. `android` usa `10.0.2.2` para Android Emulator. Para iOS Simulator usa `ios`. También puedes indicar una dirección explícita:

```sh
npm run configurar:api -- http://192.168.1.10:3000
```

En una terminal inicia la API:

```sh
npm run backend:start
```

En otra terminal inicia Expo:

```sh
npm start -- --clear
```

Entra con una cuenta activa. Hoy mostrará el nombre de `/auth/me` y, si ejecutaste `backend:demo`, los pedidos, clientes y finanzas de ejemplo. [Swagger](http://localhost:3000/docs) y [OpenAPI](http://localhost:3000/openapi.json) permiten consultar el contrato.

Con la API iniciada, `npm run backend:check` comprueba la cuenta y los endpoints reales sin imprimir claves ni tokens.

## Conexión desde el teléfono

### APK con servidor configurable (Android, compilación 7)

[Descargar el APK 7](https://expo.dev/artifacts/eas/ndYM4FeTOXw1EIJUffZ8z3DFPo-6lM1NBUSCsF1TuwM.apk) · [Guía de instalación y verificación](docs/build/guia-de-build-apk.md)

Cada persona puede usar este APK con su propia copia del backend. Los datos y las cuentas pertenecen al servidor elegido. Para compartirlos, conecten los teléfonos a la misma API.

1. En el PC con Node.js 22.14 o superior, abre una terminal en la raíz del proyecto. Para usar el APK solo se necesitan las dependencias del backend.

   ```sh
   npm run backend:install
   npm run backend:setup
   npm run backend:demo
   npm run backend:start
   ```

2. Deja la terminal abierta. La línea **Red local** muestra la dirección. Si aparecen varias, usa la de la red que comparte el teléfono. En los siguientes arranques basta con `npm run backend:start`. La carga de datos ficticios con `backend:demo` es opcional.
3. Abre el APK y, en **Configurar servidor**, escribe la IP del PC (puerto 3000 por defecto) o la dirección completa. Pulsa **Probar y guardar**. Se consultan `/health` y `/openapi.json` sin enviar credenciales. El teléfono recuerda el destino.
4. Para el primer acceso, consulta `LAB_EMAIL` y `LAB_PASSWORD` en el `backend/.env` generado en ese PC. Si la cuenta ya cambió, usa los datos vigentes.
5. Si cambia la IP, cierra sesión y pulsa **Cambiar servidor**. Una dirección incorrecta conserva la anterior. Al actualizar desde un APK con IP fija se vuelve a pedir el acceso.

Usa HTTP únicamente con datos de prueba en una red privada de confianza. Desde otra red necesitas la dirección HTTPS de una API accesible. La app no publica el servidor en Internet.

### Desarrollo con Metro

1. Conecta el PC y el teléfono a la misma red. El backend escucha en `0.0.0.0:3000` y muestra sus URLs de red al arrancar.
2. Abre `http://IP_DEL_PC:3000/health` en el navegador del teléfono. Debe mostrar `{"status":"ok"}`. Si no responde, revisa la IP, aislamiento de clientes de la Wi-Fi y el permiso de Node/puerto 3000 en el firewall de la red privada.
3. Ejecuta `configurar:api` con esa IP y reinicia Expo. `localhost` en un teléfono apunta al propio teléfono.
4. Comparte únicamente el origen de la API y la invitación por un canal privado. Conserva el archivo de entorno, la base, las claves y los tokens en el servidor.

El script escribe `EXPO_PUBLIC_API_URL` en `.env` para desarrollo. El perfil `preview-local` activa el selector del APK. El perfil `preview` se reserva para una URL HTTPS fija. Los valores públicos quedan en el paquete.

## Cambios sencillos

| Necesidad | Ajuste |
| --- | --- |
| Cambiar las credenciales | Usar Ajustes → Cuenta. Para probar una cuenta ya editada, configurar `CHECK_EMAIL` y `CHECK_PASSWORD` en el servidor. |
| Cambiar vigencia | `TOKEN_TTL_SECONDS` en `backend/.env` y reiniciar API. Afecta tokens nuevos. Para demostrar vencimiento, usar `15`, entrar y esperar la siguiente validación (máximo 60 s) o volver de segundo plano. |
| Invalidar todos los tokens | Cambiar `JWT_SECRET` por una clave aleatoria de al menos 32 bytes y reiniciar API. |
| Otro puerto | `PORT` en `backend/.env`, reiniciar API y configurar la URL de la app con ese puerto. |
| Limitar orígenes web | `CORS_ORIGINS` en `backend/.env`, separados por coma. Vacío permite desarrollo web. |
| Cambiar base SQLite | `DATABASE_PATH` en `backend/.env`; luego repetir setup. |
| Imágenes de pedidos | `IMAGENES_PATH` (carpeta) y `MAX_IMAGEN_MB` (tamaño máximo, 5 por defecto) en `backend/.env`. |
| Zona horaria de Finanzas | `OFFSET_ZONA_HORARIA` en `backend/.env` (`-05:00` para Ecuador continental). |

El servidor guarda contraseñas con scrypt y sal y verifica la firma, el emisor, la audiencia, la versión y la vigencia del JWT. El perfil incluye `id`, `nombre`, `correo` y `rol`. Cada IP dispone de 30 intentos de acceso y 10 de registro por 15 minutos.

## Sesión y navegación

- Android/iOS: token en SecureStore. Web: solo memoria; recargar la página requiere volver a ingresar.
- Login: `POST /auth/login` y después `GET /auth/me`. No se habilita el área privada hasta recibir un perfil válido.
- Al abrir la app móvil se valida el token guardado. Se vuelve a validar al regresar al primer plano y cada 60 segundos mientras está activa.
- Un `401` de `/auth/me` elimina el token y explica que terminó la sesión. Al abrir la app o al iniciar sesión, errores de conexión, timeout o `5xx` conservan el token y muestran **Reintentar** sin habilitar pantallas privadas. Con la sesión ya abierta, si la revalidación (primer plano o cada 60 s) falla por red o `5xx`, la sesión sigue abierta y cada pantalla avisa la falta de conexión.
- Una sesión antigua que solo contenía correo se retira.
- Expo Router protege todas las pantallas de negocio y usa el parámetro `tab` para la barra inferior. Al salir, Atrás no permite volver a ellas.
- Al salir se retira el token local. Una copia externa sigue siendo válida hasta vencer, salvo que se desactive la cuenta o se cambien sus credenciales. El cambio de contraseña o correo incrementa `version_sesion`.
- Los registros de autenticación no incluyen contraseñas, cuerpos, tokens ni encabezados de autorización. Swagger muestra la respuesta del login para probarla manualmente; no la compartas en capturas.

## Pedidos, clientes y finanzas

Inicio, Pedidos, Clientes y Finanzas muestran datos reales de la API; ya no hay datos de muestra en el código.

- **Inicio:** entregas del día, lo que falta elaborar y las dos próximas entregas (incluidas las atrasadas).
- **Pedidos:** pestañas *Activos*, *Hoy* e *Historial*; búsqueda por cliente, producto, sabor o código `DJ-` (no por teléfono: eso se busca en Clientes); deslizar hacia abajo recarga.
- **Detalle del pedido.** Se pueden editar los datos de un pedido activo, consultar sus fotos, cobrar y cambiar de estado. El total no puede quedar por debajo de lo cobrado. Si cambia el pedido mientras se edita, recarga el detalle. Cancelar conserva el historial.
- **Eliminar.** Administración puede borrar un pedido activo que nunca haya recibido pagos, incluidos los anulados. Si está en proceso o listo, debe escribir el código. Al borrar se retiran sus fotos y se actualizan los avisos.
- **Clientes.** Busca por teléfono o nombre, toca Nuevo cliente para crearlo sin encargo o Editar para modificarlo. Administración puede eliminarlo si nunca tuvo pedidos vinculados que sigan registrados. En esta pantalla y en Pedidos, Cargar más conserva los resultados previos.
- **Reintentos.** Si se pierde la respuesta, vuelve a enviar los mismos datos. Se recupera la operación confirmada sin duplicar cliente, pedido o abono. Comprueba el historial antes de cambiar el importe. Si solo falta una foto, súbela desde el detalle.
- **Finanzas:** cobrado en el mes, ingresos de los últimos seis meses y saldo por cobrar.
- **Registrar pedido** (solo desde Pedidos): cliente existente o nuevo (nombre, teléfono y, si se quiere, ubicación y descripción), producto, fecha y hora de entrega, costo, abono con forma de pago, notas e imágenes. Valida con las mismas reglas que la API, muestra cada error en su campo y, al guardar, sube las imágenes, envía la notificación local y recarga las listas.
- **Sin conexión:** si la API no responde, las listas y Finanzas muestran lo último guardado en el teléfono con la fecha y hora. Esa información se borra al cerrar sesión o si la sesión vence. Si la red se pierde con la app abierta, la sesión se mantiene y se puede seguir consultando lo guardado; al abrir la app sin red no se entra, porque primero hay que validar la sesión.
- **Fecha y hora:** en Android e iOS se usa el selector nativo de `@expo/ui` (incluido en Expo Go); en web se escriben (AAAA-MM-DD y HH:MM).

Arquitectura, flujo de datos y estado: [manual del programador](docs/manual-programador.md).

## Pruebas

```sh
npm run backend:test
npm test
npm run lint
npm run typecheck
```

El backend se prueba por HTTP real con SQLite en memoria, sin modificar la cuenta local: login correcto/incorrecto, perfil 200 con token y 401 sin él, firmas inválidas, expiración, cuerpos inválidos, límite de intentos, seed repetible y Swagger. La app comprueba perfil antes de entrar, restauración, 401, red/5xx con reintento, retiro de la sesión antigua, logout y respuestas tardías, máscara de contraseña, envíos repetidos, SecureStore y rutas privadas. Para pedidos, clientes y finanzas comprueba el cliente HTTP y sus errores, los servicios, los estados de carga, error, vacío y reintento, las pantallas con datos de la API, la validación y el registro completo del pedido, y la caché sin conexión. El detalle por archivo está en el [manual del programador](docs/manual-programador.md#7-pruebas-de-la-app).

Para la revisión en un dispositivo real, completa esta lista (las pruebas automatizadas no sustituyen la red y el almacenamiento del teléfono):

- [ ] `/health` accesible desde el teléfono/emulador.
- [ ] Entrar con la cuenta de laboratorio; Hoy muestra `LAB_NAME`.
- [ ] Calendario de feriados de Ecuador y pantallas existentes accesibles.
- [ ] Cerrar y reabrir la app móvil; valida el token y recupera el nombre.
- [ ] Sin red al reabrir: conserva el token; al volver la red, Reintentar entra.
- [ ] API rechaza el token (rotar clave o dejarlo vencer): regresa al login con explicación.
- [ ] Cerrar sesión y pulsar Atrás; no vuelve a las pantallas privadas.

SecureStore está incluido en Expo Go para esta prueba; builds propios deben recompilarse para incorporar el plugin. No se publican builds, actualizaciones ni ramas desde estos comandos.

## Prueba manual de pedidos, clientes y finanzas

Con la API iniciada y `backend:demo` ejecutado, en un teléfono o emulador:

- [ ] Inicio muestra las entregas de hoy, lo que falta elaborar y la próxima entrega según los datos de la API.
- [ ] Pedidos: *Activos*, *Hoy* e *Historial* muestran listas distintas; buscar `DJ-1001` encuentra ese pedido.
- [ ] Clientes: la búsqueda por nombre sin tildes y por parte del teléfono funciona.
- [ ] Finanzas coincide con `GET /finanzas/resumen` en Swagger.
- [ ] Registrar pedido con cliente existente, abono en efectivo y foto de referencia: aparece en Pedidos e Inicio sin recargar a mano, con el saldo correcto, y llega la notificación.
- [ ] Registrar pedido con cliente nuevo, con ubicación y descripción: aparece en Clientes con esos datos.
- [ ] Abrir un pedido con saldo: registrar un abono por el resto; el saldo queda en $0,00 y Finanzas suma el cobro.
- [ ] Intentar marcar como entregado con saldo: el botón está deshabilitado y explica por qué.
- [ ] Avanzar un pedido hasta *Entregado*: pasa a *Historial* y ya no admite pagos.
- [ ] Anular un pago con motivo: queda tachado en el historial y el saldo vuelve a subir.
- [ ] Las fotos de referencia y comprobante se ven en el detalle.
- [ ] Repetir el teléfono de un cliente existente: el error aparece en el campo teléfono.
- [ ] Abono mayor que el costo, porciones vacías o fecha pasada: el formulario lo marca y no envía nada.
- [ ] El selector de fecha y hora abre el diálogo nativo (Android) o el calendario (iOS).
- [ ] Detener la API con la app abierta y cambiar de pestaña: se ve lo guardado con la fecha y **Reintentar**, también después de 60 s o al volver a la app desde segundo plano. Al iniciar la API, Reintentar carga datos nuevos.
- [ ] Cerrar sesión, detener la API y volver a entrar: no queda información guardada del negocio.

Consulta el [contrato del backend](backend/README.md): endpoints de clientes, pedidos, pagos, imágenes y finanzas, reglas de negocio y ejemplos para consumirlos desde la app.

## Feriados de Ecuador

Inicio permite consultar los próximos feriados nacionales del año actual y del siguiente. Al registrar un pedido, se comprueba la fecha de entrega con Nager.Date v4 y se avisa si coincide con un feriado. Se puede guardar igualmente. Si la consulta falla, la app lo indica y permite reintentar; el servicio externo no recibe datos del cliente ni el token de sesión. No requiere configuración adicional.

La cobertura es la del proveedor: feriados públicos nacionales, sin feriados locales ni cambios extraordinarios aún no registrados. La [sección de integración de APIs](docs/informe-integracion-apis.md) documenta el contrato, los límites y las pruebas.

Comprobaciones manuales pendientes para un teléfono:

- [ ] Abrir el calendario desde Inicio y alternar entre el año actual y el siguiente.
- [ ] Elegir en un pedido una fecha listada como feriado: aparece el aviso y el pedido se guarda.
- [ ] Elegir otro día del mismo año: desaparece la coincidencia sin consultar otra vez.
- [ ] Sin acceso a Internet, elegir una fecha o volver a consultar: se informa que no pudo verificarse y se ofrece Reintentar. Se conserva la posibilidad de guardar si la API propia está disponible.

## Documentación

- [Colección Postman](docs/pruebas/Dulce-Juliano.postman_collection.json) y [resultados reproducibles](docs/pruebas/resultados-entrega.md)
- [Manual del programador](docs/manual-programador.md)
- [Manual de implementación](docs/manual-de-implementacion.md)
- [Plan y registro de pruebas](docs/pruebas/plan-de-pruebas-manuales.md)
- [Revisión de rendimiento](docs/calidad/revision-de-rendimiento.md)
- [Deuda técnica](docs/calidad/deuda-tecnica.md)
- [Build e instalación del APK](docs/build/guia-de-build-apk.md)
