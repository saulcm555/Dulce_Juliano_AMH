# API de autenticación · entrega al integrante 3

Arranque desde la raíz: `npm run backend:install`, `npm run backend:setup`, `npm run backend:start`. Usa Node >=22.14. La guía de red, cuenta de laboratorio y comprobaciones está en [README principal](../README.md).

| Método y ruta | Entrada | Respuesta |
| --- | --- | --- |
| `GET /health` | Ninguna | `200 {"status":"ok"}` |
| `POST /auth/login` | JSON: `correo`, `password` | `200`: `accessToken`, `tokenType: "Bearer"`, `expiresIn` (segundos). `401`: credenciales incorrectas. `400`: formato incorrecto. `429`: demasiados intentos. |
| `GET /auth/me` | Encabezado `Authorization: Bearer <accessToken>` | `200`: exclusivamente `id`, `nombre`, `correo`. `401`: token ausente/inválido/vencido o integrante inexistente. |
| `GET /docs/` | Navegador | Swagger UI |
| `GET /openapi.json` | Ninguna | Contrato OpenAPI 3.0.3 |

Todos los errores de la API usan `{"message":"…"}`. Login admite correo con espacios externos y lo normaliza a minúsculas. No recorta la contraseña. Los datos se consultan con parámetros SQL. Las respuestas no se almacenan en caché.

## Probar con Swagger

1. Abre `/docs/` en la URL accesible desde tu entorno.
2. En `POST /auth/login`, pulsa **Try it out**, introduce `LAB_EMAIL` y `LAB_PASSWORD` del `.env` privado y ejecuta. Comprueba `200`.
3. Copia `accessToken` en **Authorize** (solo el valor, sin escribir `Bearer`). Ejecuta `GET /auth/me`: `200` con el perfil.
4. Pulsa **Logout** en Authorize y repite `/auth/me`: `401`. Prueba otra contraseña: login `401` genérico.
5. Para vencimiento usa `TOKEN_TTL_SECONDS=15`, reinicia la API, obtén un token nuevo y consulta el perfil después de 15 segundos: `401`.

Swagger mantiene la autorización solo en memoria de esa página. No agregar tokens reales al contrato, archivos HTTP, capturas o commits. La API no registra solicitudes ni sus encabezados.

## Archivos para modificar

| Archivo | Responsabilidad |
| --- | --- |
| `src/config.js` y `.env.example` | Opciones del servidor, validación de clave y rutas |
| `src/database.js` | Tabla SQLite y seed repetible |
| `src/passwords.js` | Hash y verificación scrypt |
| `src/app.js` | Endpoints, validación JWT, CORS y errores |
| `src/openapi.js` | Documentación Swagger de los endpoints |
| `src/server.js` | Escucha en red local y cierre del servidor |
| `scripts/setup.js` | Generación segura de configuración y cuenta |
| `test/auth.test.js` | Pruebas HTTP aisladas |

Ejecutar `npm test` dentro de `backend/` no requiere `.env` ni servidor previo. Los archivos `data/`, `.env` y las dependencias quedan fuera de Git.
