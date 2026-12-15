# APK Android para pruebas internas

## Versión de la entrega

| Campo | Valor |
|---|---|
| Aplicación | Dulce Juliano 1.0.0 · código 7 · `ec.dulcejuliano.app` |
| Código compilado | [3c60b20](https://github.com/saulcm555/Dulce_Juliano_AMH/commit/3c60b206fe7461a925570eeea3d70a4fd86ef01d) |
| Compilación | [EAS Android · 14 de diciembre de 2026](https://expo.dev/accounts/jandryfs-team/projects/dulce-juliano-notificaciones/builds/e0efd61f-b4e2-4468-bb7c-eff335a25f22) |
| Perfil | `preview-local`, distribución interna para pruebas con datos ficticios |
| Servidor | Se elige en el teléfono al abrir la app. El servidor y su base SQLite se ejecutan en el equipo elegido. |
| Descarga | [Dulce Juliano 1.0.0 (7) para Android](https://expo.dev/artifacts/eas/ndYM4FeTOXw1EIJUffZ8z3DFPo-6lM1NBUSCsF1TuwM.apk) · 96 759 748 bytes |
| SHA-256 | `167017BCC15394945BD42341C234B88F3DDC4B390F6D7C871488448423E93D94` |
| Firma | Verificada con `apksigner`, esquema v2, mismo firmante que la versión 6 |
| Plataforma | API mínima 24 y objetivo 36. Actividad inicial `ec.dulcejuliano.app.MainActivity` |

El APK queda fuera de Git. El backend es compatible con el de la [entrega en main](https://github.com/saulcm555/Dulce_Juliano_AMH/tree/5fccaf8789fbe2493fbc42635fa5b725995de6b0).

## Probar el APK

1. Usa una red privada que permita la comunicación del teléfono con la computadora. Con Node.js 22.14 o superior, ejecuta en la raíz del proyecto `npm run backend:install` y `npm run backend:setup`. Para datos de ejemplo, ejecuta `npm run backend:demo`.
2. Ejecuta `npm run backend:start` y mantén la terminal abierta. Copia la dirección que muestra **Red local**. Si aparecen varias, usa la de la red compartida con el teléfono. Para verificarla, ábrela en el navegador del teléfono agregando `/health`. Debe aparecer `{"status":"ok"}`.
3. Descarga el archivo del trabajo de EAS e instálalo en Android. Si actualizas una versión con IP fija, vuelve a identificarte tras elegir servidor. El APK funciona sin Metro.
4. En **Configurar servidor**, introduce la IP (el puerto predeterminado es 3000) o la URL completa. Pulsa **Probar y guardar**. Un error de conexión conserva la dirección anterior. Si el equipo cambia, cierra sesión y pulsa **Cambiar servidor**. Para una conexión por Internet usa el origen HTTPS de un servidor accesible. El APK no publica ni expone automáticamente la computadora.
5. Entra con la cuenta vigente. En una instalación nueva, consulta las credenciales iniciales y la invitación en el archivo privado `backend/.env`. Ejecuta el [plan de pruebas](../pruebas/plan-de-pruebas-manuales.md). Guarda modelo, versión de Android, fecha, responsable, evidencias y resultado de cada caso.

## Repetir la compilación

- Entra al proyecto `jandryfs-team/dulce-juliano-notificaciones` con una cuenta autorizada. Comprueba la sesión con `npx eas-cli@latest whoami`. Ejecuta `npm ci`, `npx expo config --type public`, `npx expo install --check` y `npx expo-doctor`.
- Para una versión posterior incrementa `android.versionCode` en `app.json`, valida los cambios y registra el commit que se va a compilar. Conserva la clave existente en EAS.
- Para una demostración usa `npx eas-cli@latest build --platform android --profile preview-local`. Este perfil activa la selección de servidor. Se admite HTTP en direcciones de red privada. Usa únicamente datos ficticios y evita compartir credenciales reales.
- Para una API accesible fuera de la red de pruebas, configura `EXPO_PUBLIC_API_URL` en el entorno `preview` con el origen HTTPS del servidor, sin la ruta `/auth`. Ejecuta `npx eas-cli@latest build --platform android --profile preview`. La URL queda integrada en el binario y es pública.
- Al finalizar, conserva el enlace de EAS, el SHA del código y el SHA-256 del nuevo archivo. Comprueba la firma con `apksigner verify --verbose` y repite las pruebas en Android. Consulta la [guía de Expo para APK](https://docs.expo.dev/build-reference/apk/).

## Ficha simulada de publicación

**Dulce Juliano** · Productividad · Android · Distribución interna

Organiza los pedidos de tu pastelería, prepara las entregas del día y consulta cuánto falta por cobrar. Registra clientes y abonos, adjunta fotos de referencia y comprobantes, y recibe recordatorios locales de entregas.

- [Icono de distribución](../../assets/icon-distribucion.png). Las capturas de Hoy, Pedidos, detalle, Clientes y Finanzas se tomarán en el dispositivo con datos ficticios.
- La cámara y el selector de fotos permiten adjuntar imágenes. Las notificaciones y alarmas sirven para los recordatorios de entrega. La app consulta el servidor del negocio y el servicio de feriados de Ecuador.
- Valida los permisos, el rendimiento y la recepción de avisos en el dispositivo de la demostración. Esta versión carece de envío push remoto.
