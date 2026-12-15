# Manual del programador · Dulce Juliano

Guía para quien mantenga o amplíe la app móvil y su API. El arranque, la red y los comandos están en el [README principal](../README.md); el contrato completo de la API, en el [README del backend](../backend/README.md) y en Swagger (`/docs`).

## 1. Arquitectura de la app

La app usa Expo SDK 58, React Native y Expo Router. Se conecta a una API REST de Express con SQLite. El perfil de red privada usa HTTP para la demostración. El perfil externo exige HTTPS. Las rutas privadas requieren un JWT.

### Capas

Cada capa solo conoce a la de abajo. Una pantalla nunca llama a `fetch` y un servicio nunca guarda estado de React.

```mermaid
flowchart TD
  P["Pantallas y componentes<br/>src/screens, src/components"] --> H["Hooks de datos<br/>src/hooks"]
  P --> C["Contextos<br/>src/contexto"]
  H --> C
  H --> S["Servicios<br/>src/servicios"]
  C --> S
  S --> A["Cliente HTTP<br/>src/servicios/api.js"]
  A --> API["API REST<br/>Express"]
  API --> DB[("SQLite")]
  API --> IMG[("Fotos del negocio")]
  S --> N["Nager.Date<br/>feriados de Ecuador"]
  S --> AS[("AsyncStorage<br/>caché")]
  S --> SS[("SecureStore<br/>token")]
```

| Carpeta | Qué va ahí | Ejemplos |
| --- | --- | --- |
| `src/app/` | Solo rutas de Expo Router. Cada archivo es una pantalla; `_layout.jsx` define el navegador. | `_layout.jsx`, `login.jsx`, `index.jsx` |
| `src/screens/` | Pantallas completas. Leen datos con hooks y no conocen URLs. | `admin/PedidosScreens.jsx` |
| `src/tema.js` | Colores, letras, espacios y radios. Las decisiones están en [`MOBILE-DESIGN.md`](../MOBILE-DESIGN.md). | `colores`, `tipografia` |
| `src/components/` | Piezas de interfaz reutilizables. | `TarjetaPedido`, `EstadoLista`, `NuevoPedidoModal` |
| `src/hooks/` | Consultas a la API con sus estados (carga, error, vacío). | `useConsulta`, `usePedidos` |
| `src/contexto/` | Estado compartido entre pantallas. | `AccesoLocal` (sesión), `NegocioContext` |
| `src/servicios/` | Llamadas a la API, al almacenamiento y a capacidades nativas. Sin React. | `pedidos.js`, `almacenamientoLocal.js` |
| `src/utils/` | Funciones puras: formatos, validación, filtros. Fáciles de probar. | `formato.js`, `formularioPedido.js` |
| `src/entidades/` | Tipos JSDoc con la forma exacta que devuelve la API. | `Pedido`, `Cliente`, `Pago` |
| `src/config/api.js` | Resuelve la URL para desarrollo o perfil fijo. En la edición configurable comienza sin destino. | `API_URL`, `usarServidor` |

### Navegación

1. `index.js` carga `expo-router/entry`.
2. [`src/app/_layout.jsx`](../src/app/_layout.jsx) envuelve todo en `AccesoLocal` y `NegocioProvider`, y protege las rutas con `Stack.Protected`: sin sesión se permiten `login` y `registro`; con sesión, `index` (Hoy), `publicaciones` y `pedido/[id]`. `NegocioProvider` está aquí, y no en App.js, para que el detalle de un pedido y las listas compartan el aviso de cambios.
3. [`src/app/index.jsx`](../src/app/index.jsx) muestra [`App.js`](../App.js), que cambia entre las pestañas del menú inferior (Hoy, Pedidos, Clientes, Finanzas, Ajustes). La opción activa se guarda en el parámetro de ruta `tab` mediante Expo Router. También abre el registro de pedidos (`RegistroPedido`).
4. Al tocar un pedido en Inicio o Pedidos, App.js hace `router.push('/pedido/{id}')`. La ruta [`src/app/pedido/[id].jsx`](../src/app/pedido/%5Bid%5D.jsx) muestra [`DetallePedidoScreen`](../src/screens/admin/DetallePedidoScreen.jsx): datos, saldo, fotos, pagos (registrar abono y anular con motivo) y cambio de estado. Las reglas de esa pantalla (estados permitidos, validación del abono y del motivo) están en [`detallePedido.js`](../src/utils/detallePedido.js).

### Servicios de la API

En `preview-local`, `servidor.js` verifica la salud y el contrato de la API sin iniciar sesión. Solo guarda el destino cuando ambas consultas son correctas. La validación de sesión recupera la dirección antes de leer el token. El token lleva su servidor en el almacenamiento seguro y la bandeja de notificaciones separa cuentas de distintos servidores. Para cambiar de servidor primero se cierra sesión y se retiran consultas, fotos en caché y credenciales locales. Los formularios de registro solo se habilitan con una dirección configurada.

| Archivo | Uso |
| --- | --- |
| [`api.js`](../src/servicios/api.js) | `solicitar(ruta, opciones)`: arma la URL y la consulta, agrega el token, envía JSON o multipart, corta a los 15 s y convierte cualquier fallo en `ErrorApi` con mensaje en español, `status` y `errores` por campo. |
| [`sesionApi.js`](../src/servicios/sesionApi.js) | `solicitarConSesion()`: igual, pero lee el token de SecureStore. Sin token responde como un 401. |
| [`autenticacion.js`](../src/servicios/autenticacion.js) | Login y perfil. No muestra textos del servidor para no revelar si un correo existe. |
| [`clientes.js`](../src/servicios/clientes.js) | Listar, obtener, crear, editar y eliminar clientes. |
| [`pedidos.js`](../src/servicios/pedidos.js) | Pedidos, cambio de estado, pagos y anulación, subida de imágenes y `fuenteImagen()` para mostrarlas con el token. |
| [`finanzas.js`](../src/servicios/finanzas.js) | Resumen de lo cobrado y lo pendiente. |
| [`registroPedido.js`](../src/servicios/registroPedido.js) | El registro completo de un pedido (ver 2.2). |
| [`almacenamientoLocal.js`](../src/servicios/almacenamientoLocal.js) | Caché sin conexión. |

### Dependencias nativas

| Paquete | Para qué | En Expo Go |
| --- | --- | --- |
| `expo-secure-store` | Guardar el token | Sí |
| `@react-native-async-storage/async-storage` | Caché | Sí |
| `expo-image-picker` | Foto de referencia y comprobante | Sí |
| `expo-image-manipulator` | Reducir la foto (lado mayor de 1600 px, JPEG al 70 %) antes de subirla | Sí |
| `expo-file-system` | `File` para adjuntar la foto al `FormData` | Sí |
| `expo-notifications` | Aviso local al guardar un pedido y token push | Aviso local sí; token push en Android no (hace falta el APK) |
| `@expo/ui` | Selector nativo de fecha y hora (`@expo/ui/community/datetime-picker`). En web se reemplaza por campos de texto. | Sí |

Antes de agregar una dependencia, instálala con `npx expo install <paquete>` para obtener la versión compatible con el SDK. Si tiene código nativo que no viene en Expo Go, hace falta un development build.

---

## 2. Flujo de datos

### 2.1 Leer datos (listas, detalle, finanzas)

```mermaid
sequenceDiagram
  participant Pantalla
  participant Hook as usePedidos / useConsulta
  participant Servicio as pedidos.js
  participant HTTP as api.js
  participant API
  participant Cache as AsyncStorage

  Pantalla->>Hook: usePedidos({ estado: [...] })
  Hook->>Servicio: listarPedidos(filtros)
  Servicio->>HTTP: solicitarConSesion('/pedidos', { consulta })
  HTTP->>API: GET /pedidos?estado=pendiente,en_proceso,listo
  alt responde 200
    API-->>Hook: { datos, paginacion }
    Hook->>Cache: guardarEnCache(clave, datos)
    Hook-->>Pantalla: estado 'listo' o 'vacio'
  else sin red o 5xx
    HTTP-->>Hook: ErrorApi (status 0 o 5xx)
    Hook->>Cache: leerDeCache(clave)
    Hook-->>Pantalla: datos guardados + error + guardadoEn, o estado 'error'
  else 401
    HTTP-->>Hook: ErrorApi 401
    Hook->>Pantalla: estado 'error'; NegocioContext revalida la sesión → login
  end
```

- **Clave de la consulta.** Cada hook arma una clave con sus filtros, por ejemplo `pedidos:{"estado":["pendiente","en_proceso","listo"],"limite":100}`. Cuando cambia la clave (otra pestaña u otra búsqueda), se vuelve a consultar y se descartan los datos y las respuestas tardías de la clave anterior.
- **Búsquedas.** Los buscadores esperan 350 ms después de la última tecla (`useValorDiferido`) antes de consultar. El servidor busca sin importar las tildes: los pedidos por nombre del cliente, tipo de producto, sabor o código `DJ-`; los clientes por nombre o teléfono. Los pedidos **no** se buscan por teléfono.
- **Pestañas de Pedidos.** [`filtrosPedidos.js`](../src/utils/filtrosPedidos.js) las traduce a filtros: *Activos* = pendiente, en proceso y listo; *Hoy* = de la medianoche local a la siguiente; *Historial* = entregados y cancelados, del más reciente al más antiguo.
- **Paginación.** Las listas piden 100 elementos (el máximo de la API) y avisan si hay más.

### 2.2 Registrar un pedido

```mermaid
sequenceDiagram
  participant Modal as NuevoPedidoModal
  participant Ctx as NegocioContext.registrarPedido
  participant Reg as registroPedido.js
  participant API

  Modal->>Modal: validarPedido(valores) (mismas reglas que la API)
  Modal->>Ctx: alGuardar({ clienteNuevo, pedido, imagenes })
  Ctx->>Reg: registrarPedido(...)
  opt cliente nuevo
    Reg->>API: POST /clientes
    API-->>Reg: cliente
    Reg-->>Modal: alCrearCliente(cliente) (el reintento ya no lo crea otra vez)
  end
  Reg->>API: POST /pedidos (con anticipo, una sola transacción)
  API-->>Reg: pedido DJ-10xx
  loop referencia y comprobante elegidos
    Reg->>API: PUT /pedidos/{id}/imagenes/{tipo} (multipart)
  end
  Reg-->>Ctx: { status: 201, pedido, imagenesFallidas }
  Ctx->>Ctx: version + 1 (se recargan las listas abiertas)
  Ctx-->>Modal: resultado → notificación local y mensaje final
```

- El formulario ([`formularioPedido.js`](../src/utils/formularioPedido.js)) valida con los mismos límites del backend y nombra los errores igual que la API (`sabor`, `anticipo.monto`, `cliente.telefono`). Así, un 400 del servidor se pinta en el mismo campo.
- Los montos se escriben como `35`, `35,50` o `1.234,50` y se envían en dólares (`35.5`). La API los guarda en centavos.
- La fecha de entrega se elige en hora local y se envía en ISO UTC (`toISOString()`).
- Antes de subirla, [`imagenes.js`](../src/servicios/imagenes.js) reduce la foto a un lado mayor de 1600 px y la guarda en JPEG al 70 %: una foto de cámara (3 a 12 MB) supera el límite de 5 MB de la API o tarda más que el tiempo de espera. Las subidas esperan hasta 60 s (las demás llamadas, 15 s). En web el archivo se envía como `Blob`.
- **Importante:** desde SDK 58 el `fetch` global es `expo/fetch`, no el de React Native. No acepta el objeto `{ uri, name, type }` en un `FormData` (lanza *Unsupported FormDataPart implementation*). En Android e iOS hay que adjuntar un `File` de `expo-file-system` (`new File(uri)`), del que `expo/fetch` lee los bytes, el nombre y el tipo MIME.
- Si una imagen no se sube (formato no admitido, sin red, tiempo agotado), el pedido **no** se revierte: el mensaje final dice cuál faltó y por qué.

### 2.3 Cómo se ve cada error

| Situación | `ErrorApi.status` | Qué ve la persona |
| --- | --- | --- |
| Sin red | `0` | "No pudimos conectar…", con Reintentar; si hay datos guardados, se muestran con la fecha. |
| Tiempo agotado (15 s; 60 s al subir imágenes) | `0` | "El servidor tardó demasiado en responder…", igual que sin red. |
| Datos inválidos | `400` | Cada mensaje en su campo, en rojo. |
| Token vencido o inválido | `401` | Se valida `/auth/me`, se borra el token y la caché, y vuelve al login con "Tu sesión terminó". |
| No existe | `404` | El mensaje de la API. |
| Regla de negocio (teléfono repetido, pago mayor que el saldo…) | `409` | El mensaje de la API; el teléfono repetido se marca en su campo. |
| Imagen muy grande / formato | `413` / `415` | El mensaje de la API en el aviso final. |
| Error del servidor | `5xx` | Un mensaje genérico; nunca el texto interno del servidor. |

### 2.4 Formatos

[`formato.js`](../src/utils/formato.js) no usa `Intl`, para que el resultado sea igual en Android, iOS, web y Jest.

- Dinero: `$1.234,50`.
- Fechas: la API envía UTC; la app muestra la hora del teléfono como "14:00 · Hoy", "Mañana" o "mar 12 ene".
- Teléfonos en listas: `09 · · · · 214`.

---

## 3. Estado

### 3.1 Dónde vive cada dato

| Dato | Dónde | Dura | Se borra |
| --- | --- | --- | --- |
| Token JWT | SecureStore (Android/iOS); memoria en web | Hasta que vence | Al cerrar sesión o con un 401 |
| Perfil y estado de la sesión | `AccesoLocal` (`useSesion()`) | Mientras la app está abierta | Al cerrar sesión |
| Aviso de cambios (`version`) y acciones de negocio | `NegocioContext` (`useNegocio()`) | Mientras la app está abierta | — |
| Listas, detalle y resumen | `useConsulta` dentro de cada pantalla | Mientras la pantalla está montada | Al cambiar de filtro o salir |
| Última respuesta de cada lista | AsyncStorage `@dulce_juliano/cache/*` (12 como máximo) | Entre aperturas | Al cerrar sesión, con un 401 o sin sesión |
| Formulario de pedido | Estado local de `NuevoPedidoModal` | Mientras el modal está abierto | Al cerrarlo |

### 3.2 Por qué las listas no están en un contexto global

Cada pantalla pide datos distintos: Pedidos filtra por pestaña y búsqueda, Inicio solo necesita el día, el selector de clientes busca de a cinco. Una lista global obligaría a filtrar en el teléfono y a descargar todo. Por eso:

- **Cada pantalla consulta lo suyo** con un hook (`usePedidos`, `useClientes`, `useResumenFinanzas`, `usePedido`).
- **`NegocioContext` solo avisa cambios.** Sus acciones (`registrarPedido`, `crearCliente`, `registrarPago`, `cambiarEstadoPedido`, `anularPago`, `ejecutar`) suben `version` cuando salen bien, y todas las consultas montadas se recargan solas.

### 3.3 Estados de una consulta

`useConsulta` devuelve `{ datos, estado, error, actualizando, guardadoEn, reintentar }`:

| `estado` | Significa | `EstadoLista` muestra |
| --- | --- | --- |
| `cargando` | Primera carga, sin datos | Indicador y "Cargando…" |
| `error` | Falló y no hay datos ni caché | El mensaje y **Reintentar** |
| `vacio` | Respondió sin resultados | El texto de lista vacía |
| `listo` | Hay datos | Nada; si la última recarga falló, una banda con el error (y de cuándo son los datos si vienen de la caché) y **Reintentar** |

`actualizando` es `true` mientras se recarga con datos en pantalla; las listas lo usan para el gesto de deslizar y recargar.

### 3.4 Sesión

`AccesoLocal` valida el token con `/auth/me` al abrir la app, al volver al primer plano y cada 60 s. Cualquier 401 de la API de negocio llama a `revisarErrorSesion`, que vuelve a validar: si el token venció, se borra junto con la caché y aparece el login.

Las validaciones en segundo plano (`validarSesion(true)`: cada 60 s, al volver al primer plano y tras un 401 de la API de negocio) **solo terminan la sesión con un 401** de `/auth/me`. Si fallan por red o por un 5xx, la sesión sigue abierta y cada pantalla muestra su propio aviso con lo guardado en la caché. En cambio, al **abrir la app** o al **iniciar sesión** la validación es obligatoria: sin conexión se muestra Reintentar (conservando el token) y no se entra a las pantallas privadas.

### 3.5 Cómo agregar una consulta o pantalla nueva

1. Agrega la función en el servicio que corresponda (`src/servicios/*.js`) usando `solicitarConSesion`.
2. Crea un hook en [`useDatosNegocio.js`](../src/hooks/useDatosNegocio.js) con una clave que incluya todos sus filtros. Activa `guardarSinConexion` si conviene verla sin red y no depende de lo que se escribe.
3. En la pantalla, usa el hook y muestra `<EstadoLista consulta={...} textoVacio="…" />`.
4. Si la pantalla cambia datos, usa una acción de `useNegocio()` (o `ejecutar`) para que las demás listas se recarguen.
5. Escribe pruebas en `__tests__/` simulando el servicio con `jest.mock`.

---

## 4. Endpoints

El [contrato HTTP](../backend/README.md#contrato) resume rutas, métodos y códigos. Swagger publica el detalle en `/docs`. La [colección reproducible](pruebas/Dulce-Juliano.postman_collection.json) comprueba dos roles y el ciclo completo de escritura.

- El alta de personal usa `POST /auth/registro`. Tras el registro se vuelve al login. El perfil de `/auth/me` permite adaptar las acciones visibles.
- `CamposProducto` y `CamposCliente` sirven al alta y a la edición. `cambiosPedido` excluye el anticipo y representa con null los campos opcionales borrados. La app envía `X-Revision` al editar y eliminar. Cuando llega la cabecera, el servidor la comprueba dentro de la transacción. Los clientes anteriores que la omiten carecen de esta protección frente a ediciones simultáneas.
- `usePaginacion` añade respuestas a la primera página de `useConsulta`, deduplica por ID y descarta respuestas anteriores tras cambiar filtros. La persistencia sin red conserva la primera página de listas sin búsqueda.
- `operaciones.js` guarda localmente una huella y un UUID por cuenta, API y ruta. Si no llega la respuesta, reintentar con los mismos campos reutiliza la clave. En el servidor, `crearUnaVez` vincula la huella normalizada y el ID resultante dentro de la transacción de escritura.

## 5. Modelo de datos

```mermaid
erDiagram
  integrantes ||--o{ clientes : crea
  integrantes ||--o{ pedidos : registra
  integrantes ||--o{ pagos : recibe
  integrantes |o--o{ pagos : anula
  integrantes ||--o{ operaciones : inicia
  clientes ||--o{ pedidos : solicita
  pedidos ||--o{ pagos : conserva
```

Las migraciones se añaden en orden a `backend/src/database.js`. SQLite guarda la versión en `PRAGMA user_version`. La migración 6 da administración a la primera cuenta e inactiva las demás cuentas antiguas. La 7 crea `secuencias` y `operaciones`. La 8 incrementa la revisión ante edición, cambios de estado, adjuntos y movimientos de pagos. La 9 registra los nombres de imágenes pendientes de borrar para reintentar tras un fallo de disco.

Los importes son centavos enteros. El saldo se obtiene de los pagos vigentes. La anulación conserva monto, fecha, responsable y motivo. Antes de borrar un pedido se comprueba que no exista ninguna fila de pago. El borrado SQL registra los archivos pendientes y la limpieza física ocurre después de confirmar. El arranque y las eliminaciones posteriores reintentan tareas pendientes.

## 6. Seguridad

El servidor obtiene rol y estado de la base en cada solicitud. El código de invitación se valida en el servidor y no forma parte de la app distribuida. Una edición del perfil no admite subir privilegios. Cambiar correo o contraseña revoca los tokens anteriores.

SecureStore conserva el token en Android. Las consultas y fotos se aíslan por persona. Al salir se intenta limpiar cada recurso aunque falle otro. Una incidencia de avisos deja el login disponible. Si no se pudo retirar el token o limpiar datos privados, la interfaz exige reintentar. Las respuestas tardías se descartan. El código de invitación y las credenciales quedan fuera de Git, capturas y registros.

## 7. Pruebas de la app

```sh
npm test            # Jest (jest-expo)
npm run lint
npm run typecheck
```

[`jest.setup.js`](../jest.setup.js) simula AsyncStorage en todas las pruebas y lo vacía antes de cada una. Los servicios se prueban simulando `fetch`; los hooks y las pantallas, simulando los servicios.

| Archivo | Qué cubre |
| --- | --- |
| `ClienteApi.test.js` | Cliente HTTP: token, consulta, multipart, códigos de error, sin red, tiempo agotado. |
| `ServiciosNegocio.test.js` | Rutas, métodos y cuerpos de clientes, pedidos, pagos, imágenes y finanzas. |
| `NegocioContext.test.jsx` | Estados de las consultas, reintento, respuestas tardías, 401 y recarga después de guardar. |
| `PantallasPedidos.test.jsx` | Pedidos e Inicio con datos de la API, pestañas, búsqueda, atrasados. |
| `PantallasClientesFinanzas.test.jsx` | Clientes y Finanzas con datos de la API. |
| `Formato.test.js` | Dinero, fechas, filtros de pestañas. |
| `FormularioPedido.test.js` | Validación y armado del pedido, montos, fecha y hora. |
| `NuevoPedidoModal.test.jsx` | Formulario completo, selector de fecha, errores de la API, guardado real y reintento. |
| `RegistroPedido.test.js` | Cliente nuevo, pedido e imágenes, con sus fallos. |
| `Imagenes.test.js` | Reducción y compresión de la foto antes de subirla. |
| `CacheSinConexion.test.jsx` | Caché: guardado, límite, uso sin red y borrado. |
| `DetallePedido.test.jsx` | Abonos, anulación con motivo, edición, eliminación, cambios de estado, saldo y fotos. |
| `Operaciones.test.js` | Reintentos de escrituras cuando hay un envío sin confirmar. |
| `Paginacion.test.jsx` | Acumulación de registros y recarga de la consulta inicial. |
| `PestanasRouter.test.jsx` | Selección y navegación de pestañas con Expo Router. |

La prueba manual en un teléfono está en la lista del [README](../README.md#prueba-manual-de-pedidos-clientes-y-finanzas).

## 8. API externa de feriados

La integración usa Nager.Date v4 para feriados públicos nacionales de Ecuador. El servicio [`feriados.js`](../src/servicios/feriados.js) llama por HTTPS a `/api/v4/Holidays/EC/{anio}`, valida el contrato y devuelve `{ fecha, nombre }`. No usa `solicitarConSesion`: el JWT del negocio nunca se envía al proveedor externo. No requiere variables de entorno ni paquetes adicionales.

[`useFeriados`](../src/hooks/useFeriados.js) separa el estado de React de la consulta HTTP, cancela solicitudes al cambiar de año o salir, y descarta respuestas tardías. [`AvisoFeriado`](../src/components/AvisoFeriado.jsx) compara la fecha civil del proveedor con `claveDelDia(fechaEntrega)` en hora local; muestra la coincidencia junto al selector de entrega y permite guardar. Sin respuesta, explica que no pudo verificar la fecha y ofrece reintento, sin bloquear el registro.

Inicio enlaza con [`FeriadosScreen`](../src/screens/FeriadosScreen.jsx), que permite consultar fechas futuras del año actual y del siguiente. Se conserva `/publicaciones` como ruta protegida compatible con enlaces previos. La interfaz reutiliza `EstadoLista`, `BotonPrincipal` y los formatos de fecha existentes.

El tiempo máximo es de 10 segundos y cubre cabeceras y lectura del JSON. Las pruebas `Feriados.test.js`, `FeriadosScreen.test.jsx` y los casos nuevos de `NuevoPedidoModal.test.jsx` cubren contrato, errores, cancelación, fechas, reintento y guardado. La sección para el informe, sus fuentes y los límites de cobertura están en [Integración de APIs](informe-integracion-apis.md).
