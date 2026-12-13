# Deuda técnica observada

Pedidos y Clientes consultan hasta 100 registros por búsqueda. FlatList reduce las vistas montadas, pero el acceso a resultados adicionales requeriría paginación en la interfaz. Evaluar con datos de operación antes de cambiar la navegación.

En el detalle, el historial de pagos se monta completo dentro de ScrollView. Medir con pedidos que tengan muchos abonos antes de replantear esa pantalla.

Durante la alineación del SDK, npm informó 30 avisos en el árbol de la app (28 moderados, uno alto y uno crítico). Falta distinguir dependencias de ejecución y desarrollo y revisar las actualizaciones compatibles antes de publicar.
