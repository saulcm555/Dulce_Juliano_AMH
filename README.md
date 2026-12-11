# Dulce Juliano

Alcance actual: organizador de uso individual, con una cuenta principal y recordatorios locales de entregas. Los clientes son contactos del negocio, sin acceso a la app. Consulta el [funcionamiento y la validación de los avisos](docs/recordatorios-entregas.md).

Esta rama integra el backend de autenticación y el login móvil sobre `Stalin/Publicaciones-api`. No requiere instalar un servidor de base de datos: SQLite se crea como archivo local. Requisito: **Node.js 22.14 o superior** y npm. Node 22 puede mostrar un aviso experimental de su módulo SQLite.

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

`backend:setup` genera `backend/.env` con una clave de firma y una contraseña aleatorias, y crea el integrante de laboratorio. Repetirlo conserva la configuración y actualiza la misma cuenta sin duplicarla. **La contraseña se consulta en `LAB_PASSWORD` dentro de ese archivo local; no se imprime en consola.** El correo está en `LAB_EMAIL` y el nombre en `LAB_NAME`.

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

Entra usando la cuenta de `backend/.env`. Hoy mostrará el nombre recibido de `/auth/me` y, si ejecutaste `backend:demo`, los pedidos, clientes y finanzas de ejemplo. Swagger: **http://localhost:3000/docs**. Contrato: **http://localhost:3000/openapi.json**.

Con la API iniciada, `npm run backend:check` comprueba la cuenta y los endpoints reales sin imprimir claves ni tokens.

## Conexión desde el teléfono

1. Conecta el PC y el teléfono a la misma red. El backend escucha en `0.0.0.0:3000` y muestra sus URLs de red al arrancar.
2. Abre `http://IP_DEL_PC:3000/health` en el navegador del teléfono. Debe mostrar `{"status":"ok"}`. Si no responde, revisa la IP, aislamiento de clientes de la Wi-Fi y el permiso de Node/puerto 3000 en el firewall de la red privada.
3. Ejecuta `configurar:api` con esa IP y reinicia Expo. `localhost` en un teléfono apunta al propio teléfono.
4. Comparte por el canal privado del equipo la URL y la cuenta local de laboratorio. No compartas `JWT_SECRET`, la base SQLite ni tokens; no adjuntes el `.env` entero. Esta implementación no envía mensajes al equipo automáticamente.

La URL está únicamente en `.env` (`EXPO_PUBLIC_API_URL`); el código la lee en `src/config/api.js`. Las variables `EXPO_PUBLIC_*` son públicas: nunca colocar secretos allí. Si no existe `.env`, la app usa el emulador Android o localhost en las demás plataformas. Para un build móvil que bloquee HTTP o una conexión fuera de la LAN, usa una URL HTTPS propia y configúrala con el mismo comando. No se configura despliegue ni túnel público.

## Cambios sencillos

| Necesidad | Ajuste |
| --- | --- |
| Otro correo, nombre o contraseña de laboratorio | Editar `LAB_EMAIL`, `LAB_NAME`, `LAB_PASSWORD` en `backend/.env`; ejecutar `npm run backend:setup`. Contraseña mínima: 12 caracteres. Cambiar el correo crea otra cuenta. |
| Cambiar vigencia | `TOKEN_TTL_SECONDS` en `backend/.env` y reiniciar API. Afecta tokens nuevos. Para demostrar vencimiento, usar `15`, entrar y esperar la siguiente validación (máximo 60 s) o volver de segundo plano. |
| Invalidar todos los tokens | Cambiar `JWT_SECRET` por una clave aleatoria de al menos 32 bytes y reiniciar API. |
| Otro puerto | `PORT` en `backend/.env`, reiniciar API y configurar la URL de la app con ese puerto. |
| Limitar orígenes web | `CORS_ORIGINS` en `backend/.env`, separados por coma. Vacío permite desarrollo web. |
| Cambiar base SQLite | `DATABASE_PATH` en `backend/.env`; luego repetir setup. |
| Imágenes de pedidos | `IMAGENES_PATH` (carpeta) y `MAX_IMAGEN_MB` (tamaño máximo, 5 por defecto) en `backend/.env`. |
| Zona horaria de Finanzas | `OFFSET_ZONA_HORARIA` en `backend/.env` (`-05:00` para Ecuador continental). |

Las contraseñas se almacenan como hashes scrypt con sal. Los JWT usan HS256 y verifican firma, algoritmo, emisor, audiencia y vencimiento. El servidor solo devuelve `id`, `nombre`, `correo` en el perfil. Hay límite de 30 intentos de login por IP cada 15 minutos; `429` implica esperar o reiniciar la API de laboratorio.

## Sesión y navegación

- Android/iOS: token en SecureStore. Web: solo memoria; recargar la página requiere volver a ingresar.
- Login: `POST /auth/login` y después `GET /auth/me`. No se habilita el área privada hasta recibir un perfil válido.
- Al abrir la app móvil se valida el token guardado. Se vuelve a validar al regresar al primer plano y cada 60 segundos mientras está activa.
- Un `401` de `/auth/me` elimina el token y explica que terminó la sesión. Al abrir la app o al iniciar sesión, errores de conexión, timeout o `5xx` conservan el token y muestran **Reintentar** sin habilitar pantallas privadas. Con la sesión ya abierta, si la revalidación (primer plano o cada 60 s) falla por red o `5xx`, la sesión sigue abierta y cada pantalla avisa la falta de conexión.
- Una sesión antigua que solo contenía correo se retira.
- Expo Router protege Hoy y `/publicaciones`. Cerrar sesión retira las rutas privadas del historial; Atrás no permite volver a ellas. Las pestañas existentes continúan dentro de Hoy.
- No existe renovación automática ni lista de revocación: cerrar sesión elimina el token del dispositivo; una copia externa seguiría siendo válida hasta vencer. Cambiar la contraseña de laboratorio tampoco revoca JWT existentes.
- Los registros de autenticación no incluyen contraseñas, cuerpos, tokens ni encabezados de autorización. Swagger muestra la respuesta del login para probarla manualmente; no la compartas en capturas.

## Pedidos, clientes y finanzas

Inicio, Pedidos, Clientes y Finanzas muestran datos reales de la API; ya no hay datos de muestra en el código.

- **Inicio:** entregas del día, lo que falta elaborar y las dos próximas entregas (incluidas las atrasadas).
- **Pedidos:** pestañas *Activos*, *Hoy* e *Historial*; búsqueda por cliente, producto, sabor o código `DJ-` (no por teléfono: eso se busca en Clientes); deslizar hacia abajo recarga.
- **Detalle del pedido** (tocar un pedido en Inicio o Pedidos): datos, saldo y fotos; registrar abonos, anular un pago con su motivo y cambiar el estado (pendiente → en proceso → listo → entregado, o cancelar). No deja entregar mientras quede saldo.
- **Clientes:** lista alfabética con búsqueda por nombre o teléfono; el teléfono se muestra enmascarado.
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

- [Manual de implementación](docs/manual-de-implementacion.md)
- [Plan y registro de pruebas](docs/pruebas/plan-de-pruebas-manuales.md)
- [Revisión de rendimiento](docs/calidad/revision-de-rendimiento.md)
- [Deuda técnica](docs/calidad/deuda-tecnica.md)
- [Build e instalación del APK](docs/build/guia-de-build-apk.md)
