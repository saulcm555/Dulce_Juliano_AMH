# APK Android para pruebas internas

## Versión de la entrega

| Campo | Valor |
|---|---|
| Aplicación | Dulce Juliano 1.0.0 · código 4 · `ec.dulcejuliano.app` |
| Código compilado | [224dd7d](https://github.com/saulcm555/Dulce_Juliano_AMH/commit/224dd7d1367a352b97c689a1d8504e00937e5bd1) |
| Compilación | [EAS Android · 13 de diciembre de 2026](https://expo.dev/accounts/jandryfs-team/projects/dulce-juliano-notificaciones/builds/01d65655-f8e0-45ad-bfb8-b21c6f5df8b9) |
| Perfil | `preview-local`, distribución interna para pruebas con datos ficticios |
| API incluida | `http://192.168.100.221:3000` |
| Archivo comprobado | `Dulce-Juliano-1.0.0-4.apk` · 96 747 192 bytes |
| SHA-256 | `7C897C000F228B6479031960652B32A351DC65526F5566C0FAD8BEB68A918915` |
| Firma | Verificada con `apksigner`, esquema v2 y un firmante |
| Plataforma | API mínima 24 y objetivo 36. Actividad inicial `ec.dulcejuliano.app.MainActivity` |

El trabajo finalizó correctamente. Se verificaron el nombre y versión con `aapt`, la dirección local dentro del paquete JavaScript y la habilitación de HTTP en el manifiesto de este perfil. El APK queda fuera de Git.

## Probar el APK

1. Usa la misma red Wi-Fi privada para el equipo que sirve la API y el teléfono. En el PC comprueba que la dirección sigue siendo `192.168.100.221`. Si cambió, actualiza `EXPO_PUBLIC_API_URL` de `preview-local` en `eas.json` y genera otro APK. Cambiar el archivo local `.env` afecta al desarrollo con Metro.
2. Sigue el [arranque rápido](../../README.md#arranque-rápido) si es una instalación nueva. Inicia `npm run backend:start` desde la raíz de esta versión. Mantén el servidor abierto. El APK funciona sin Metro. Comprueba que el teléfono obtiene `{"status":"ok"}` en [la ruta de salud](http://192.168.100.221:3000/health). Si falla, revisa la IP, el aislamiento de la Wi-Fi y el acceso a Node por el puerto 3000 en la red privada.
3. Descarga el APK desde el enlace del trabajo en EAS. En PowerShell puedes verificar el archivo con `Get-FileHash .\Dulce-Juliano-1.0.0-4.apk -Algorithm SHA256`. El resultado debe coincidir con la huella publicada en esta guía.
4. Abre el archivo en Android o instala la actualización por USB con `adb devices` y `adb install -r Dulce-Juliano-1.0.0-4.apk`. Para actualizar una instalación previa se necesita la misma clave de firma. Si hay incompatibilidad, revisa las credenciales de firma antes de proceder.
5. Entra con la cuenta vigente. En una instalación nueva, consulta las credenciales iniciales y la invitación en el archivo privado `backend/.env`. Ejecuta el [plan de pruebas](../pruebas/plan-de-pruebas-manuales.md). Guarda modelo, versión de Android, fecha, responsable, evidencias y resultado de cada caso.

## Repetir la compilación

- Entra al proyecto `jandryfs-team/dulce-juliano-notificaciones` con una cuenta autorizada. Comprueba la sesión con `npx eas-cli@latest whoami`. Ejecuta `npm ci`, `npx expo config --type public`, `npx expo install --check` y `npx expo-doctor`.
- Para una versión posterior incrementa `android.versionCode` en `app.json`, valida los cambios y registra el commit que se va a compilar. Conserva la clave existente en EAS.
- Para una demostración en red privada usa `npx eas-cli@latest build --platform android --profile preview-local`. Este perfil habilita HTTP. Usa únicamente datos ficticios y evita compartir credenciales reales.
- Para una API accesible fuera de la red de pruebas, configura `EXPO_PUBLIC_API_URL` en el entorno `preview` con el origen HTTPS del servidor, sin la ruta `/auth`. Ejecuta `npx eas-cli@latest build --platform android --profile preview`. La URL queda integrada en el binario y es pública.
- Al finalizar, conserva el enlace de EAS, el SHA del código y el SHA-256 del nuevo archivo. Comprueba la firma con `apksigner verify --verbose` y repite las pruebas en Android. Consulta la [guía de Expo para APK](https://docs.expo.dev/build-reference/apk/).

## Ficha simulada de publicación

**Dulce Juliano** · Productividad · Android · Distribución interna

Organiza los pedidos de tu pastelería, prepara las entregas del día y consulta cuánto falta por cobrar. Registra clientes y abonos, adjunta fotos de referencia y comprobantes, y recibe recordatorios locales de entregas.

- [Icono de distribución](../../assets/icon-distribucion.png). Las capturas de Hoy, Pedidos, detalle, Clientes y Finanzas se tomarán en el dispositivo con datos ficticios.
- La cámara y el selector de fotos permiten adjuntar imágenes. Las notificaciones y alarmas sirven para los recordatorios de entrega. La app consulta el servidor del negocio y el servicio de feriados de Ecuador.
- La instalación, la comprobación de permisos, el rendimiento y la recepción de avisos están pendientes en Android. Esta versión carece de envío push remoto.
