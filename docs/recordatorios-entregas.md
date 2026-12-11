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
