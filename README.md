# Dulce Juliano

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

Entra usando la cuenta de `backend/.env`. Hoy mostrará el nombre recibido de `/auth/me`. Swagger: **http://localhost:3000/docs**. Contrato: **http://localhost:3000/openapi.json**.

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
- Un `401` de `/auth/me` elimina el token y explica que terminó la sesión. Errores de conexión, timeout o `5xx` conservan el token y muestran **Reintentar** sin habilitar pantallas privadas.
- Una sesión antigua que solo contenía correo se retira; las solicitudes de AsyncStorage se conservan.
- Expo Router protege Hoy y `/publicaciones`. Cerrar sesión retira las rutas privadas del historial; Atrás no permite volver a ellas. Las pestañas existentes continúan dentro de Hoy.
- No existe renovación automática ni lista de revocación: cerrar sesión elimina el token del dispositivo; una copia externa seguiría siendo válida hasta vencer. Cambiar la contraseña de laboratorio tampoco revoca JWT existentes.
- Los registros de autenticación no incluyen contraseñas, cuerpos, tokens ni encabezados de autorización. Swagger muestra la respuesta del login para probarla manualmente; no la compartas en capturas.

## Pruebas

```sh
npm run backend:test
npm test
npm run lint
npm run typecheck
```

El backend se prueba por HTTP real con SQLite en memoria, sin modificar la cuenta local: login correcto/incorrecto, perfil 200 con token y 401 sin él, firmas inválidas, expiración, cuerpos inválidos, límite de intentos, seed repetible y Swagger. La app comprueba perfil antes de entrar, restauración, 401, red/5xx con reintento, migración sin borrar solicitudes, logout y respuestas tardías, máscara de contraseña, envíos repetidos, SecureStore y rutas privadas.

Para la revisión en un dispositivo real, completa esta lista (las pruebas automatizadas no sustituyen la red y el almacenamiento del teléfono):

- [ ] `/health` accesible desde el teléfono/emulador.
- [ ] Entrar con la cuenta de laboratorio; Hoy muestra `LAB_NAME`.
- [ ] Guía de pedidos y pantallas existentes accesibles.
- [ ] Cerrar y reabrir la app móvil; valida el token y recupera el nombre.
- [ ] Sin red al reabrir: conserva el token; al volver la red, Reintentar entra.
- [ ] API rechaza el token (rotar clave o dejarlo vencer): regresa al login con explicación.
- [ ] Cerrar sesión y pulsar Atrás; no vuelve a las pantallas privadas.
- [ ] Las solicitudes anteriores siguen guardadas.

SecureStore está incluido en Expo Go para esta prueba; builds propios deben recompilarse para incorporar el plugin. No se publican builds, actualizaciones ni ramas desde estos comandos.

Consulta el [contrato del backend](backend/README.md): endpoints de clientes, pedidos, pagos, imágenes y finanzas, reglas de negocio y ejemplos para consumirlos desde la app.
