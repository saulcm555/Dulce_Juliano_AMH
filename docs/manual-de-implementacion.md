# Implementación de Dulce Juliano

## Alcance y requisitos

La app Android consume la API Node/SQLite para clientes, pedidos, imágenes y pagos. Nager.Date proporciona fechas nacionales de Ecuador. Este procedimiento cubre desarrollo local y distribución interna.

Entorno comprobado en Windows con Node 22.17.0 y npm 11.13.0. El backend declara Node >=22.14.0. Usa la versión comprobada para ejecutar ambos proyectos. npm se distribuye con Node. La app utiliza Expo ~58.1.3, React Native 0.88.2 y React 19.3. Usa la CLI local con npx expo. EAS exige CLI >=25.3.0 y una cuenta con acceso a la organización. Para probar, usa un Android físico o el emulador de Android Studio. El build en la nube prescinde del SDK Android local.

## Directorios

- `src/app/` contiene rutas de Expo Router. `src/screens/` contiene pantallas y `src/components/` tarjetas, cabeceras, formularios y EstadoLista.
- `src/contexto/` gestiona sesión y negocio. `src/hooks/` controla consultas, filtros diferidos y feriados.
- `src/servicios/` agrupa HTTP, caché, fotos y notificaciones. `src/config/api.js` resuelve la URL. `src/utils/` concentra formato de fechas, moneda y filtros.
- `backend/src/modulos/` separa clientes, pedidos, pagos, finanzas e imágenes. `backend/scripts/` contiene setup, seed, demo y comprobación HTTP.
- `backend/test/` y `__tests__/` contienen pruebas del servidor y de la app. `assets/` contiene recursos gráficos.

## Configuración privada

Las plantillas son .env.example y backend/.env.example. Git ignora ambos .env. El prefijo EXPO_PUBLIC publica el valor en el cliente.

| Variable | Uso |
|---|---|
| EXPO_PUBLIC_API_URL | Origen de la API móvil. En preview, usar HTTPS accesible desde el teléfono. |
| EXPO_PUBLIC_SERVIDOR_CONFIGURABLE | El perfil Android `preview-local` lo establece en `1`. Se elige la dirección al abrir la app. |
| GOOGLE_SERVICES_JSON | Archivo opcional de Firebase para una futura integración de envío remoto. |
| JWT_SECRET / TOKEN_TTL_SECONDS | Clave aleatoria privada de al menos 32 bytes y vigencia del token en segundos. |
| HOST / PORT | Interfaz y puerto de escucha. Para LAN permite el acceso desde la red privada del equipo. |
| DATABASE_PATH / IMAGENES_PATH | Archivo SQLite y directorio de fotos, relativos a backend o absolutos. |
| MAX_IMAGEN_MB | Límite por subida, por defecto 5 MB y máximo 20. |
| OFFSET_ZONA_HORARIA | Desfase para agrupar ingresos, -05:00 en Ecuador continental. |
| CORS_ORIGINS | Orígenes web permitidos separados por comas. |
| LAB_EMAIL / LAB_NAME / LAB_PASSWORD | Identidad y contraseña de la cuenta local creada por el seed. |
| CODIGO_INVITACION | Valor aleatorio privado para registrar personal. Vacío mantiene el alta cerrada. |
| CHECK_EMAIL / CHECK_PASSWORD | Credenciales de prueba opcionales para comprobar un perfil editado. |
| API_TEST_URL | Destino opcional de backend:check. Por defecto usa localhost y PORT. |

## Instalar y ejecutar

Desde la raíz ejecuta, en orden:

```sh
npm ci
npm run backend:install
npm run backend:setup
```

Setup genera backend/.env si falta, crea el secreto y la contraseña, abre o migra SQLite y crea administración solo si la base está vacía. Al actualizar una instalación anterior hay que definir el código de invitación en el servidor para habilitar el alta. Lee la contraseña en el archivo privado. Conserva ese archivo al repetir la instalación. Para agregar datos ficticios en una base de desarrollo vacía, ejecuta `npm run backend:demo`.

En la primera terminal ejecuta `npm run backend:start`. Abre http://localhost:3000/docs para Swagger y http://localhost:3000/health para salud. Con el APK configurable usa **Configurar servidor** y copia la dirección de **Red local** que sea accesible desde el teléfono. Si utilizas el emulador de Android Studio con la API local en el puerto habitual, escribe `10.0.2.2`. El APK funciona sin Metro.

Para desarrollo con Metro, usa una segunda terminal y ejecuta `npm run configurar:api -- telefono` y `npm start`. Usa la misma red privada y comprueba el acceso al puerto del backend. Para elegir la IP indica el origen completo al script configurar:api. Usa `npm run configurar:api -- android` para el emulador. Reinicia Metro después de cambiar .env.

## Verificación y distribución

Ejecuta `npm test` (Jest), `npm run backend:test` (node:test), `npm run lint` y `npm run typecheck`. Con el servidor iniciado ejecuta `npm run backend:check`. El [plan de pruebas](pruebas/plan-de-pruebas-manuales.md) distingue HTTP, simulaciones y dispositivo. Sigue la [guía de APK](build/guia-de-build-apk.md) para configurar la red, firmar, descargar e instalar.

## Producción y recuperación

Aloja Node detrás de HTTPS con volumen persistente para SQLite e imágenes. SQLite serializa escrituras. Mide contención antes de añadir réplicas y migra a un servidor de base de datos si necesitas múltiples escritores distribuidos. Haz copias consistentes con la API de backup de SQLite o deteniendo el servicio, incluyendo imágenes, y ensaya una restauración. Restringe CORS a los orígenes web conocidos, limita intentos de autenticación y revisa el comportamiento tras el proxy. Guarda secretos fuera del paquete móvil. La rotación de JWT_SECRET invalida sesiones existentes. Restringe acceso a fotos, respaldos y logs. Registra códigos y eventos técnicos sin tokens, contraseñas ni datos de clientes. Incrementa versión y versionCode para publicar. Conserva la clave Android y registra qué commit y backend corresponden a cada APK.

## Diagnóstico

- **Login sin conexión**. Abre /health desde el teléfono. Revisa IP, Wi-Fi, firewall y HTTPS del perfil.
- **Cuenta rechazada**. Usa las credenciales actuales del perfil. Repetir setup no restablece contraseñas.
- **Error de SQLite o dependencias**. Verifica la versión de Node, instala desde los dos lockfiles y comprueba permisos del volumen.
- **Avisos.** Esta versión programa avisos locales. Verifica permisos y una entrega futura. El envío remoto requiere una implementación adicional.
- **Build sin autorización**. Verifica la cuenta con whoami y solicita acceso al proyecto indicado en app.json.
