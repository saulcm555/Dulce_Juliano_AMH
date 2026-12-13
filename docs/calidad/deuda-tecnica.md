# Deuda técnica observada

Pedidos y Clientes permiten cargar páginas adicionales. La caché conserva la primera página de cada consulta admitida. Faltan mediciones de fluidez en el Android de demostración.

En el detalle, el historial de pagos se monta completo dentro de ScrollView. Medir con pedidos que tengan muchos abonos antes de replantear esa pantalla.

## Dependencias al 13 de diciembre de 2026

| Comando | Moderados | Altos | Críticos |
|---|---:|---:|---:|
| `npm audit` | 28 | 1 | 1 |
| `npm audit --omit=dev` | 21 | 1 | 1 |
| `npm audit --prefix backend --omit=dev` | 0 | 0 | 0 |

En la app, npm señala `cross-spawn` 7.0.6 (crítico) y `ws` 7.5.13 (alto) como dependencias transitivas. Ambas versiones ya estaban en el lockfile de la revisión de partida. La lista sin dependencias de desarrollo todavía incluye herramientas de Expo, Metro y React Native. Los números describen el árbol instalado. La exposición del APK requiere revisar qué módulos llegan al dispositivo.

Antes de distribuir fuera de las pruebas internas, evaluar las actualizaciones compatibles en una rama de mantenimiento, revisar el lockfile, repetir el diagnóstico de Expo y las suites, y comprobar el nuevo APK firmado.
## Permisos de distribución

El manifiesto del APK interno incluye permisos adicionales como `SYSTEM_ALERT_WINDOW`, biometría y almacenamiento compartido hasta API 32. Revisar los permisos aportados por las dependencias antes de preparar una distribución pública. El APK verificado no declara acceso al micrófono.
