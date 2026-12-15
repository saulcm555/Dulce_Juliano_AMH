# Diseño de Dulce Juliano

Decisiones de diseño de la app. Antes de cambiar una pantalla, revisa este archivo; si cambias una
decisión, actualízalo. Los valores están en [`src/tema.js`](src/tema.js).

## Para quién es

Herramienta interna de una pastelería familiar: se consulta de pie, con una mano y muchas veces
desde la cocina. Lo primero que se necesita saber es **qué se entrega, cuándo, para quién y cuánto falta cobrar**.

- Plataformas: Android e iOS. La web sirve para desarrollo. Solo tema claro.
- Un solo aspecto en todas las plataformas, con la navegación nativa de Expo Router debajo.
- Expresión 4, movimiento 2, densidad 5 (de 10). Las transiciones son solo las nativas.

## Navegación

En el APK configurable, el primer acceso pide la dirección del servidor antes de mostrar los campos de cuenta. La IP y «Probar y guardar» se sitúan antes de la ayuda para que queden a la vista al escribir. En Android, al ocultar el teclado o pasar a otra app, el campo suelta el foco y conserva el texto. El inicio de sesión muestra la dirección elegida y permite cambiarla después de salir.

Cinco pestañas: Hoy, Pedidos, Clientes, Finanzas y Ajustes. La campana del encabezado abre Notificaciones (`/notificaciones`); Ajustes queda junto a Finanzas, donde se centralizan cuenta, permisos, recordatorios y cierre de sesión. Sobre ellas se abren el detalle
de un pedido (`/pedido/[id]`), los feriados (`/publicaciones`) y el formulario de nuevo pedido (modal).
No cambiar el orden, los nombres ni las rutas sin acordarlo.

En Ajustes se agrupan Cuenta, Notificaciones y Sesión, separadas por espacio y líneas. Cuenta muestra nombre y correo con iconos y abre `/cuenta` para editar el perfil o `/cuenta?modo=clave` para cambiar la contraseña. Los cambios de correo o contraseña piden la contraseña actual; el nombre no.

## Reglas

| Tema | Regla |
|---|---|
| Color | Un solo acento, el vino `acento`. El rosa `acentoSuave` marca lo que importa de una pantalla. Rojo, verde y ámbar solo comunican estado. |
| Letra | Abril Fatface, parecida a la del logo, para títulos de pantalla y cifras grandes. Manrope para todo lo demás. El peso va en `fontFamily`, nunca en `fontWeight`. |
| Tamaños | Los de `tipografia`: 40, 28, 18, 16 y 14; 11 solo en el menú inferior. |
| Espacio | Múltiplos de 4 (`espacio`). Margen lateral de 20 y ancho máximo de 720 (`contenidoPantalla`). |
| Agrupar | Con espacio y líneas finas. Un bloque de color por pantalla, como mucho. Sin sombras ni pilas de tarjetas blancas. |
| Tocar | Mínimo 48 de alto (44 en las pestañas internas), respuesta al presionar y etiqueta para el lector de pantalla. |
| Botones | Uno `primario` por tarea. `peligro` para lo que no se deshace. La flecha `›` solo si lleva a otra pantalla. |
| Formularios | Etiqueta arriba, error abajo (`Campo`). La acción principal queda fija al pie. Si es largo, se divide en pasos desplegables (`SeccionDesplegable`): uno abierto a la vez, los siguientes se habilitan al completar el anterior y, cerrados, muestran un resumen. |
| Estados | Cargando, vacío, error con reintento y datos guardados sin conexión (`EstadoLista`). |
| Área segura | La ponen `App.js` (arriba) y `MenuInferior` (abajo). Ninguna pantalla compensa con márgenes fijos. |

## Elemento distintivo

El bloque vino de **Hoy** con la hora de la próxima entrega. Es lo más fuerte de la app; el resto se
mantiene tranquilo para que se note. Los pedidos se leen como una agenda: hora a la izquierda, separados por día.

## Bandeja de notificaciones

La bandeja sigue `src/tema.js` (Abril Fatface y Manrope) y usa `Pestanas` para filtrar. Conserva búsqueda, páginas de 15 avisos, lectura, deslizamiento para borrar y borrado global con Deshacer. Los pedidos no se borran al quitar avisos. Opciones contiene solo acciones de la bandeja: marcar todas como leídas y vaciar todas con Deshacer; los permisos y el cierre de sesión están en Ajustes; no se muestran tokens ni controles de prueba. El área segura superior la conserva App.js, sin duplicarla en la bandeja.
