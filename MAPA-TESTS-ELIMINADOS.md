# Mapa de migración de tests REST a GraphQL

Esta rama migra los casos funcionales y de seguridad al contrato GraphQL del TP. Se conservaron los nombres de archivo que invocan los scripts actuales para que el cambio de transporte no rompa los comandos de `package.json` antes de la limpieza final.

## Tests funcionales

| Archivo / caso REST anterior | Reemplazo en esta rama |
| --- | --- |
| `auth.test.ts` · login válido devuelve sesión | `login` y `yo` con sesión; rol `ADMIN` |
| `auth.test.ts` · GET `/api/auth/yo` devuelve sesión | Query `yo` |
| `auth.test.ts` · password incorrecto / usuario inexistente | `login`, `UNAUTHENTICATED` |
| `auth.test.ts` · GET `/api/auth/yo` sin sesión | Query `yo` devuelve `null` |
| `auth.test.ts` · logout | Mutación `logout` y query `yo` posterior |
| `pedidos.test.ts` · POST calcula el total | `crearPedido`, total y detalle de ítems |
| `pedidos.test.ts` · suma de precio por cantidad | `crearPedido`, subtotal y total |
| `pedidos.test.ts` · lista pedidos | Query `pedidos` autenticada como `BARISTA` |
| `pedidos.test.ts` · pedido por id con ítems | Query `pedido(id)` con mesa, producto y total |
| `pedidos.test.ts` · cambiar estado | Mutación `cambiarEstadoPedido` como `BARISTA` |
| `productos.test.ts` · catálogo completo y sus campos | Query `productos` |
| `productos.test.ts` · tipos y pastelería | Filtro `TipoProducto` (`EXPRESO`, `PASTELERIA`) |
| `productos.test.ts` · filtrar por variedad | Filtro GraphQL `origen` |
| `productos.test.ts` · calcular y preservar precios | Campo `precio` de `productos` / `producto` |
| `productos.test.ts` · obtener producto por id | Query `producto(id)` |
| `productos.test.ts` · producto inexistente devuelve 404 | Query `producto(id)` devuelve `null`, como define el SDL actual |
| `reportes.test.ts` · facturación total y aumento tras pedido | Query admin `reportePorOrigen`; compara `facturado` antes y después de `crearPedido` |
| `reportes.test.ts` · cantidad vendida por tipo | Reemplazado por agregados `unidades` y `facturado` por origen de `reportePorOrigen` |
| `reportes.test.ts` · ventas por variedad | `reportePorOrigen` devuelve filas agrupadas por origen |
| `reportes.test.ts` · sitio y healthcheck | Se conservan como HTTP: `/`, `/admin.html` y `/api/salud` siguen fuera de GraphQL |

## Tests de seguridad

| Archivo / caso REST anterior | Reemplazo / destino |
| --- | --- |
| `seguridad.test.ts` · inyección en búsqueda y filtros de producto | Variables de `productos(filtro)` |
| `seguridad.test.ts` · inyección en filtro por mesa | Variable `Int` de `pedidos(mesaId)`; GraphQL rechaza el tipo antes del resolver |
| `seguridad.test.ts` · inyección en reporte | Variable de `reportePorOrigen`, rechazada con `BAD_USER_INPUT` |
| `seguridad.test.ts` · usuario PostgreSQL no privilegiado | Se conserva la verificación SQL de `current_user` |
| `seguridad.test.ts` · XSS en errores y login | Errores de `login` no reflejan el payload |
| `seguridad.test.ts` · asignación de `innerHTML` | Se conserva el análisis estático de los módulos del cliente |
| `seguridad.test.ts` · CSRF | Se conserva `GET /api/csrf-token`; mutación GraphQL autenticada falla sin tokens y pasa con ellos |
| `seguridad.test.ts` · cantidades negativas/no numéricas | `crearPedido` por GraphQL, error de entrada |
| `seguridad.test.ts` · reseña demasiado larga | `crearResena`, `BAD_USER_INPUT` |
| `seguridad.test.ts` · subir ejecutable / traversal | Se conserva como HTTP en `/api/admin/imagenes`; no es una operación GraphQL |
| `seguridad.test.ts` · hash, cookies, id de sesión y logout | `login`, cookie `sid`, `logout` y `yo` por GraphQL; bcrypt se comprueba en DB |
| `seguridad.test.ts` · acceso admin y autoasignación de rol | Queries/mutaciones `usuarios`, `probarConexion` y `cambiarRol`, comprobando `FORBIDDEN` |
| `seguridad.test.ts` · inyección de comandos | Mutación admin `probarConexion`, `BAD_USER_INPUT` |
| `seguridad.test.ts` · diagnóstico y stack traces | No hay query de diagnóstico; errores GraphQL no contienen secretos ni stack. `formatError` también tiene su suite unitaria existente |
| `seguridad.test.ts` · cabeceras web | Se conserva como HTTP sobre `/` |
| `seguridad-login.test.ts` · enumeración y bypass SQL | Mutación `login`, compara mensaje genérico y verifica `UNAUTHENTICATED` |
| `seguridad-fuerza-bruta.test.ts` · intentos repetidos | Mutaciones `login`; exige `TOO_MANY_REQUESTS` y contempla el bloqueo aún vigente en el intento correcto |

## Caso REST eliminado y diferencias del contrato

- `reportes.test.ts` · **“GET /api/reportes/mas-vendido devuelve el producto más vendido”**: se elimina porque el SDL del TP no ofrece un campo equivalente; el reporte GraphQL agrupa por origen y no por producto.
- `pedidos.test.ts` antes comprobaba `cliente` en la respuesta REST. El tipo `Pedido` de GraphQL no contiene ese campo, así que se migraron mesa, ítems, estado y total sin conservar esa aserción.
- El endpoint de subida se mantiene REST por requisito del TP. La prueba apunta a `/api/admin/imagenes`; queda dependiente del movimiento del handler y de las validaciones que está haciendo Ricardo.

No se borraron las rutas REST de la aplicación en esta rama. La salud, CSRF, subida e interfaz estática se verifican en HTTP según el alcance del TP.
