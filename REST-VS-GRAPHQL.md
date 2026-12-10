# REST vs GraphQL: qué ganamos y qué perdimos

Cafetería Origen está migrando de REST a GraphQL. El frontend usa principalmente
`POST /graphql`. Las rutas REST heredadas aún están montadas mientras se
terminan de migrar sus tests; la tarea 8 las quitará después de que los tests
estén migrados y mergeados.

## Estado de las rutas

| Caso | Estado actual | Objetivo al cerrar la migración |
|---|---|---|
| Healthcheck | `GET /api/salud` | Se conserva |
| Token CSRF | `GET /api/csrf-token` | Se conserva como excepción deliberada |
| Subida de imágenes | `POST /api/admin/subir-archivo` | `POST /api/admin/imagenes`; mover la ruta está pendiente |
| Auth, productos, pedidos, reportes, comentarios y admin | Prefijos REST todavía montados | Se eliminan cuando se migren y mergeen sus tests |
| Diagnóstico | `/api/_diagnostico` todavía está montado con sesión y rol admin | Se elimina en la limpieza REST |

Por eso, las capturas de REST de abajo reproducen las operaciones heredadas
contra esas rutas del mismo servidor. No se hizo `checkout` de un commit antiguo.

## Mediciones de red

Captura del 10/12/2026 en Chromium con el dominio Network de DevTools Protocol
(CDP), contra la app E2E local y una base aislada con `NODE_ENV=test`. Se contaron
solo Fetch/XHR; no se incluyen HTML, CSS, JavaScript ni imágenes. La columna de
bytes usa `encodedDataLength` reportado por CDP. El flujo GraphQL de la portada
y el envío del pedido se hicieron desde el frontend; las filas REST repiten las
operaciones equivalentes por sus endpoints heredados. Es una captura puntual,
no un benchmark estadístico.

| Flujo | REST heredado | GraphQL | Diferencia observada |
|---|---|---|---|
| Pantalla de pedidos del cliente: carga inicial (menú y reseñas) | 2 peticiones: `/api/productos` (6.683 B) y `/api/comentarios` (904 B). Total: **7.587 B**, ambas HTTP 200. | 1 petición: `/graphql`, operación `Inicio`, **4.821 B**, HTTP 200. | 1 petición menos y **36,4 % menos bytes** en la respuesta capturada |
| Envío de pedido anónimo | 1 `POST /api/pedidos`, **1.177 B**, HTTP 201. | 1 `POST /graphql`, operación `CrearPedido`, **982 B**, HTTP 200. | Mismo número de peticiones y **16,6 % menos bytes** en la respuesta capturada |

El pedido anónimo no necesitó una consulta separada de token CSRF en esta
captura. Las operaciones autenticadas sí pueden sumar `GET /api/csrf-token`
cuando el cliente todavía no tiene el token.

No medimos en esta captura la cola de la barra ni el panel; no les atribuimos
una cantidad de peticiones ni un ahorro. Los loaders están implementados para
resolver las relaciones de pedidos, productos y mesas.

## Caché HTTP

- En las lecturas REST repetidas de esta captura no apareció `ETag` ni
  `Cache-Control`, y no observamos una respuesta `304`; las respuestas fueron
  `200`. Esto describe esta configuración y estas solicitudes, no garantiza el
  mismo comportamiento con cualquier navegador o proxy.
- La respuesta GraphQL observada incluyó `Cache-Control: no-store`, sin `ETag`.
  Al viajar por `POST /graphql`, no aprovechó una respuesta cacheada en esta
  captura.
- Para aprovechar caché HTTP con GraphQL harían falta, por ejemplo, consultas
  persistidas por `GET` o una estrategia explícita de caché de cliente/servidor.
  No se implementó ninguna de esas alternativas.

## Códigos de estado

- **REST:** los errores usan estados HTTP como 400, 401, 403, 404, 409 o 413.
  La creación del pedido capturada respondió 201.
- **GraphQL:** los errores de ejecución normalmente vuelven con HTTP 200 y un
  arreglo `errors` con `extensions.code` (`BAD_USER_INPUT`, `NOT_FOUND`,
  `UNAUTHENTICATED`, `FORBIDDEN`, `TOO_MANY_REQUESTS`,
  `INTERNAL_SERVER_ERROR`). Los errores de validación previos a la ejecución
  usan 400 y `GRAPHQL_VALIDATION_FAILED`; un body mayor a 100 KB usa 413.
- **Consecuencia:** el cliente tiene que inspeccionar `errors` aunque el HTTP
  sea 200. Un monitor que solo cuenta respuestas 4xx/5xx pierde visibilidad de
  errores de negocio de GraphQL.

## Subida de archivos

La subida sigue siendo REST porque mandar archivos por GraphQL agregaría
manejo `multipart`, límites y controles CSRF específicos. En el estado actual
la ruta es `POST /api/admin/subir-archivo`; Ricardo tiene pendiente moverla a
`POST /api/admin/imagenes` conservando las validaciones del TP4. Así el panel
mantiene dos protocolos y dos formas de manejar errores.

## Lo que ganamos

- Un contrato SDL tipado como fuente de verdad, con tipos generados para
  TypeScript.
- Cada pantalla pide los campos que usa. En la captura, la portada los recibió
  en una sola operación y con menos bytes de respuesta.
- Operaciones del panel y del barista resueltas mediante campos del esquema,
  sin crear una ruta REST por pantalla.
- Controles explícitos de alias, profundidad, costo y autorización por campo;
  los loaders reducen consultas repetidas al resolver relaciones.

## Lo que perdimos

- La posibilidad de que respuestas GET se aprovechen directamente de la caché
  HTTP y los códigos de estado como señal para errores de negocio.
- Algunas funciones del panel del TP4 que no se incorporaron al esquema: alta,
  edición y baja de productos, cambio de contraseña, KPIs y reporte de ventas
  por variedad.
- La pestaña de diagnóstico, que se retirará en la limpieza REST por las fallas
  21 y 22.
- Simplicidad operativa: esquema, resolvers, loaders, límites de consulta y
  generación de tipos agregan piezas que mantener.

## Cómo repetir la comparación

1. Abrir DevTools → **Network** → filtro **Fetch/XHR** y activar **Disable cache**
   para comparar una carga fría.
2. Para GraphQL, recargar la portada y enviar un pedido desde el formulario.
   Anotar método, ruta, estado y bytes de respuesta.
3. Mientras las rutas REST heredadas sigan montadas, repetir el GET de
   `/api/productos`, el GET de `/api/comentarios` y el POST equivalente a
   `/api/pedidos`. Contar solo esas filas Fetch/XHR.
4. Comparar las respuestas de cada solicitud; no sumar los assets de la página.
   Si ya se aplicó la tarea 8, usar una rama anterior que conserve las rutas
   REST para repetir esa parte.
