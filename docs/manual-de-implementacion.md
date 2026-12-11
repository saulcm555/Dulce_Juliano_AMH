# Implementación de Dulce Juliano

## Alcance y requisitos

La app Android consume la API Node/SQLite para clientes, pedidos, imágenes y pagos. Nager.Date proporciona fechas nacionales de Ecuador. Este procedimiento cubre desarrollo local y distribución interna.

Entorno comprobado en Windows con Node 24.11.1 y npm 11.6.2. El backend declara Node >=22.14.0. Usa la versión comprobada para ejecutar ambos proyectos. npm se distribuye con Node. La app utiliza Expo ~58.1.2, React Native 0.88.2 y React 19.3. Usa la CLI local con npx expo. EAS exige CLI >=25.3.0 y una cuenta con acceso a la organización. Para probar, usa un Android físico o el emulador de Android Studio. El build en la nube prescinde del SDK Android local.

## Directorios

- `src/app/` contiene rutas de Expo Router. `src/screens/` contiene pantallas y `src/components/` tarjetas, cabeceras, formularios y EstadoLista.
- `src/contexto/` gestiona sesión, negocio y solicitudes. `src/hooks/` controla consultas, filtros diferidos y feriados.
- `src/servicios/` agrupa HTTP, caché, fotos y notificaciones. `src/config/api.js` resuelve la URL. `src/utils/` concentra formato de fechas, moneda y filtros.
- `backend/src/modulos/` separa clientes, pedidos, pagos, finanzas e imágenes. `backend/scripts/` contiene setup, seed, demo y comprobación HTTP.
- `backend/test/` y `__tests__/` contienen pruebas del servidor y de la app. `assets/` contiene recursos gráficos.

## Configuración privada

Las plantillas son .env.example y backend/.env.example. Git ignora ambos .env. El prefijo EXPO_PUBLIC publica el valor en el cliente.

| Variable | Uso |
|---|---|
| EXPO_PUBLIC_API_URL | Origen de la API móvil. En preview, usar HTTPS accesible desde el teléfono. |
| GOOGLE_SERVICES_JSON | Ruta inyectada por EAS al archivo Firebase de Android. |
| JWT_SECRET / TOKEN_TTL_SECONDS | Clave aleatoria privada de al menos 32 bytes y vigencia del token en segundos. |
| HOST / PORT | Interfaz y puerto de escucha. Para LAN permite el acceso desde la red privada del equipo. |
| DATABASE_PATH / IMAGENES_PATH | Archivo SQLite y directorio de fotos, relativos a backend o absolutos. |
| MAX_IMAGEN_MB | Límite por subida, por defecto 5 MB y máximo 20. |
| OFFSET_ZONA_HORARIA | Desfase para agrupar ingresos, -05:00 en Ecuador continental. |
| CORS_ORIGINS | Orígenes web permitidos separados por comas. |
| LAB_EMAIL / LAB_NAME / LAB_PASSWORD | Identidad y contraseña de la cuenta local creada por el seed. |
| API_TEST_URL | Destino opcional de backend:check. Por defecto usa localhost y PORT. |

## Instalar y ejecutar

Desde la raíz ejecuta, en orden:

```sh
npm ci
npm run backend:install
npm run backend:setup
```

Setup genera backend/.env si falta, crea el secreto y la contraseña, abre o migra SQLite y prepara la cuenta de laboratorio. Lee la contraseña en el archivo privado. Conserva ese archivo al repetir la instalación. Para agregar datos ficticios en una base de desarrollo vacía, ejecuta `npm run backend:demo`.

En la primera terminal ejecuta `npm run backend:start`. Abre http://localhost:3000/docs para Swagger y http://localhost:3000/health para salud. En la segunda ejecuta `npm run configurar:api -- telefono` y `npm start`. Usa la misma Wi-Fi y permite el puerto del backend en el firewall privado. Para elegir la IP indica el origen completo al script configurar:api. Usa `npm run configurar:api -- android` para el emulador. Reinicia Metro después de cambiar .env. Para las capacidades nativas valida el APK.

## Verificación y distribución

Ejecuta `npm test` (Jest), `npm run backend:test` (node:test), `npm run lint` y `npm run typecheck`. Con el servidor iniciado ejecuta `npm run backend:check`. El [plan de pruebas](pruebas/plan-de-pruebas-manuales.md) distingue HTTP, simulaciones y dispositivo. Sigue la [guía de APK](build/guia-de-build-apk.md) para preparar Firebase, firmar, descargar e instalar.

## Producción y recuperación

Aloja Node detrás de HTTPS con volumen persistente para SQLite e imágenes. SQLite serializa escrituras. Mide contención antes de añadir réplicas y migra a un servidor de base de datos si necesitas múltiples escritores distribuidos. Haz copias consistentes con la API de backup de SQLite o deteniendo el servicio, incluyendo imágenes, y ensaya una restauración. Restringe CORS a los orígenes web conocidos, limita intentos de autenticación y revisa el comportamiento tras el proxy. Guarda secretos fuera del paquete móvil. La rotación de JWT_SECRET invalida sesiones existentes. Restringe acceso a fotos, respaldos y logs. Registra códigos y eventos técnicos sin tokens, contraseñas ni datos de clientes. Incrementa versión y versionCode para publicar. Conserva la clave Android y registra qué commit y backend corresponden a cada APK.

## Diagnóstico

- **Login sin conexión**. Abre /health desde el teléfono. Revisa IP, Wi-Fi, firewall y HTTPS del perfil.
- **Cuenta rechazada**. Comprueba el entorno y el seed. Usa LAB_EMAIL y LAB_PASSWORD de ese backend.
- **Error de SQLite o dependencias**. Verifica la versión de Node, instala desde los dos lockfiles y comprueba permisos del volumen.
- **Push sin entrega**. Revisa permiso Android, proyecto EAS, Firebase y FCM v1. Comprueba el recibo de entrega y prueba con el teléfono en segundo plano.
- **Build sin autorización**. Verifica la cuenta con whoami y solicita acceso al proyecto indicado en app.json.
