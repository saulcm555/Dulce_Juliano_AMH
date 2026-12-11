# APK Android para pruebas internas

El perfil `preview` de eas.json pide distribución interna, APK y el entorno EAS preview. El proyecto pertenece a `jandryfs-team`. El intento del 10 de diciembre de 2026 terminó en **Entity Not Authorized (READ)** antes de iniciar la compilación. Quedan pendientes el enlace de descarga, la firma efectiva y la instalación.

1. Desde la raíz, ejecuta `npx eas-cli@latest login` y `npx eas-cli@latest whoami`. Usa una cuenta con permiso de build en el proyecto existente.
2. En Firebase descarga el archivo de configuración Android para **ec.dulcejuliano.app**. En el panel de variables de EAS, entorno **preview**, crea **GOOGLE_SERVICES_JSON** de tipo **File**, visibilidad secreta, y carga ese archivo. EAS proporciona su ruta durante el build. Para desarrollo local puede residir en la raíz como google-services.json. Git y el archivo de exclusiones de EAS lo omiten. Para entregar push configura también la credencial de servicio FCM v1 en EAS con `npx eas-cli@latest credentials --platform android`.
3. En el mismo entorno crea **EXPO_PUBLIC_API_URL** como texto visible con la URL HTTPS real de tu API, sin /auth. Desde el teléfono abre esa URL seguida de /health. El valor queda incorporado al APK y cambiarlo requiere recompilar.
4. Ejecuta `npm ci`, `npx expo config --type public` y `npx eas-cli@latest build --platform android --profile preview`. Usa la clave de firma existente cuando corresponda. Conserva el enlace del trabajo. El nombre es dulce_juliano, slug dulce-juliano-notificaciones, versión 1.0.0 y versionCode inicial 1. Verifica que el código sea superior al de cualquier versión previa antes de distribuir una actualización.
5. Cuando EAS indique **Finished**, abre el enlace del build en el teléfono, descarga el APK y autoriza a ese navegador a instalarlo. Por USB, activa depuración, acepta el equipo, descarga el archivo como dulce-juliano.apk y ejecuta `adb devices` y `adb install -r dulce-juliano.apk`. Un error de firma exige el APK firmado con la clave original para actualizar sin perder datos.

## Aceptación en Android

- [ ] Instala, abre y comprueba el icono y el splash.
- [ ] Inicia sesión contra el backend HTTPS y registra un pedido.
- [ ] Registra un abono y compara el saldo en el detalle y Finanzas.
- [ ] Concede y deniega cámara y galería. Comprueba ambas fuentes en referencia y comprobante.
- [ ] Autoriza las notificaciones. Comprueba entrega local y push con la app en segundo plano.
- [ ] Abre los feriados desde Inicio y comprueba el aviso al elegir una fecha feriada.
- [ ] Completa dispositivo, fecha, responsable y resultado en el [registro](../pruebas/plan-de-pruebas-manuales.md).

[Instalación de APK con Expo](https://docs.expo.dev/build-reference/apk/)

La integración conserva `preview` con HTTPS y Firebase del entorno. Para la prueba en la red local del equipo puede usarse `preview-local` (hereda preview y habilita HTTP únicamente en ese perfil); la dirección de la API se ajusta a la IP del equipo antes de compilar. Las skills personales permanecen fuera de Git y de EAS.
