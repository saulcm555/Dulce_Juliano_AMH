# Organizador de uso individual y recordatorios de entrega

La app es para una única persona que centraliza su negocio. Los clientes son contactos: no acceden a la app. No hay solicitudes externas, colaboración ni avisos de pagos por vencer. El acceso del servidor queda limitado a la primera cuenta configurada (menor id); también se rechazan tokens anteriores de otras cuentas. No se borran registros históricos.

Notificaciones es una bandeja de avisos que ya corresponden por fecha; no muestra pedidos futuros como notificaciones. Tiene filtros Todas / Sin leer / Hoy, búsqueda por código o título y páginas de 15 avisos en una lista virtualizada. Tocar un aviso lo marca como leído y abre el pedido. Deslizar a la izquierda o tocar la papelera borra ese aviso; la papelera del encabezado borra todos, incluso fuera del filtro o de la página actual. Ambas acciones tienen Deshacer. Los pedidos y los próximos recordatorios se conservan.

El historial y las marcas de lectura/borrado se guardan por cuenta en el dispositivo, sin nombres ni teléfonos. Los avisos borrados no reaparecen al recargar; una nueva fecha de entrega tiene identificadores diferentes. El menú secundario permite marcar todos como leídos y gestionar los recordatorios del dispositivo. Los controles de permisos, las explicaciones técnicas y los contadores de programación ya no aparecen en la bandeja. Guardar un pedido solo confirma el resultado dentro del formulario.

En Android/iOS se programan avisos locales una hora antes y a la hora de entrega, usando el instante ISO de la fecha guardada. Si al registrar ya falta menos de una hora, solo se programa el aviso de entrega. Nunca se notifican recordatorios con fecha pasada. Tocar un aviso abre el pedido, pasando por la protección de sesión.

Los identificadores estables evitan duplicados. La reconciliación elimina avisos obsoletos cuando cambia la fecha, se entrega o cancela el pedido, se pausan los avisos o se cierra la sesión. También retira avisos mostrados de pedidos ya cerrados. La cola de operaciones evita que una actualización termine después del cierre y deje avisos huérfanos.

Se programan hasta 60 avisos de las próximas 30 entregas, dejando margen al límite de iOS. La sincronización consulta todas las páginas de pedidos activos de la API. El historial conserva los avisos ya generados aunque el pedido se cierre. La programación se renueva al entrar, volver al primer plano, actualizar manualmente o guardar cambios. Los avisos programados permanecen en el sistema con la app cerrada y sin red. Abrir la app permite avanzar la cola de entregas; no hay envío remoto ni servicio en segundo plano para programar pedidos que aún no se sincronizaron. La entrega efectiva depende de los permisos y del ahorro de batería/configuración del sistema.

La preferencia de pausa se conserva en el dispositivo. La última lista está disponible mediante la caché existente, con advertencia si falla la actualización. Esa caché se elimina al cerrar sesión; las notificaciones no contienen nombres ni teléfonos.

## Validación manual en una APK instalada

1. Activar los avisos en el panel y conceder permiso del sistema.
2. Crear un pedido con entrega en unos minutos: comprobar que solo hay confirmación en pantalla al guardar.
3. Cerrar la app y esperar la hora de entrega; tocar el aviso y comprobar que abre el pedido.
4. Crear otro pedido futuro y cancelarlo o entregarlo: comprobar que su aviso desaparece.
5. Pausar y reactivar avisos, volver desde los ajustes y comprobar que el estado se actualiza.
6. Cerrar sesión y comprobar que no quedan avisos de entregas programados.

Las pruebas automatizadas usan dobles de las APIs nativas: no sustituyen esta comprobación en Android/iOS.

## Diagnóstico de entrega en Android

La bandeja deriva los avisos vencidos de las fechas de pedidos y no es un comprobante de recepción nativa. `planificarEntregas` genera los disparadores futuros (60 y 0 minutos); `sincronizarRecordatorios` crea primero el canal, consulta permisos, reconcilia identificadores estables y llama a `scheduleNotificationAsync` con un disparador DATE. Expo delega en AlarmManager de Android; no hay setTimeout, token, Firebase ni envío desde el servidor. La recepción no requiere que siga ejecutándose JavaScript.

Android 12+ distingue el permiso de mostrar notificaciones del de alarmas exactas. Se declara SCHEDULE_EXACT_ALARM para la APK; Activar avisos abre el acceso especial cuando hace falta. Sin este acceso el sistema usa programación aproximada y puede retrasar la entrega. No se utiliza alarmClock, reservado para alarmas críticas. En Expo Go los permisos pertenecen al paquete anfitrión; cambiar app.json requiere compilar la APK para cambiar sus permisos nativos, no cambia Expo Go.

Ajustes solo muestra el permiso de avisos y permite activar, pausar/reanudar y abrir los ajustes del sistema. Se retiraron el diagnóstico agregado y el disparador de prueba: una consulta auxiliar fallida no demuestra que la entrega esté bloqueada. Un fallo del permiso de alarmas exactas conserva la activación normal de avisos; Android puede entregarlos de forma aproximada. La recepción real se comprueba con un pedido futuro.

La campana muestra un punto por avisos locales sin leer; marcar leídos o borrar actualiza el punto. El reloj JS de 30 segundos solo actualiza la bandeja mientras la app se ejecuta. Al volver a primer plano se reconcilian datos y permisos. La cancelación al cerrar sesión permanece intencionada.
