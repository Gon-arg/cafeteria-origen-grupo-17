# Seguridad en GraphQL — fallas 25 a 32

Formato por falla: **qué es** · **cómo se observó** · **cómo se corrigió** · **qué test la cubre**.
Todas las pruebas se hicieron contra `localhost:3000`, sin scripts de ataque automatizados.

---

## Falla 25 — Introspección abierta en producción

**Qué es:** con introspección habilitada, cualquiera puede descargar el esquema completo
(tipos, queries y mutaciones), incluidas las operaciones de administración que no deberían
anunciarse públicamente.

**Observado:** con `NODE_ENV=development`, `{ __schema { types { name } } }` devuelve el
esquema completo (`TipoProducto`, `Usuario`, `ReporteOrigen`, etc.). Con `NODE_ENV=production`
la misma consulta responde:
```
"GraphQL introspection is not allowed by Apollo Server, but the query contained
__schema or __type. To enable introspection, pass introspection: true to
ApolloServer in production" (extensions.validationErrorCode: INTROSPECTION_DISABLED)
```
Una consulta GET directa a `/graphql` en producción tampoco expone nada: Apollo exige
`csrfPrevention` y devuelve `BAD_REQUEST` sin Sandbox ni Playground servidos.

**Cómo se corrigió:** `opcionesSeguridadApollo(entorno)` en `src/graphql/seguridad.ts` fija
`introspection: entorno !== 'production'`.

**Test:** `tests/graphql-seguridad-config.test.ts` (Falla 25).

---

## Falla 26 — Abuso de alias

**Qué es:** repetir la misma operación con alias distintos (`a0: login(...) a1: login(...) ...`)
permite probar cientos de combinaciones usuario/contraseña en una sola petición HTTP,
esquivando un límite de intentos contado por petición.

**Observado:** una mutación con 60 alias de `login` devuelve, antes de ejecutar nada:
```
HTTP 400
{"errors":[{"message":"La operación usa demasiados alias (máximo 10).",
"extensions":{"code":"GRAPHQL_VALIDATION_FAILED"}}]}
```
Con 10 alias o menos la operación se valida y se ejecuta normalmente. Nota: este límite
actúa en la fase de *validación* del documento, así que graphql-js informa siempre
`GRAPHQL_VALIDATION_FAILED` (el código no llega a ser el `TOO_MANY_REQUESTS` que arma
`limitarAlias`); el límite real de intentos por usuario (falla 12 del TP4, que sí devuelve
`TOO_MANY_REQUESTS` al sexto intento fallido) se prueba aparte, por eso ambos tests viven en
archivos distintos.

**Cómo se corrigió:** `limitarAlias(MAXIMO_ALIAS = 10)` en `src/graphql/limitador-alias.ts`,
una regla de validación de graphql-js que cuenta los alias del documento y lo rechaza antes
de ejecutar un solo resolver.

**Test:** `tests/graphql-alias.test.ts` (CA-1 a CA-3).

---

## Falla 27 — Consultas profundas

**Qué es:** anidar la misma relación varias veces (`pedido { mesa { pedidos { mesa { ... } } } }`)
puede disparar una cascada de consultas a la base y agotar recursos del servidor.

**Observado:**
```
query { pedido(id:"1"){ mesa { pedidos { mesa { pedidos { mesa { pedidos { id } } } } } } } }
```
responde antes de tocar la base de datos:
```
HTTP 200
{"errors":[{"message":"La consulta supera la profundidad máxima permitida (6).",
"extensions":{"code":"GRAPHQL_VALIDATION_FAILED"}}]}
```

**Cómo se corrigió:** `limitarProfundidad(MAXIMA_PROFUNDIDAD = 6)` en
`src/graphql/limitador-profundidad.ts`, regla de validación que cuenta los niveles de
anidamiento del documento (siguiendo fragmentos incluidos).

**Test:** `tests/graphql-profundidad.test.ts` y `tests/graphql-profundidad-http.test.ts`.

---

## Falla 28 — Consultas costosas

**Qué es:** sin límite de costo, una sola consulta con varias listas anidadas o un `limit`
enorme puede traer una cantidad de datos desproporcionada en una sola llamada.

**Observado:** `productos(limit: 999999) { id }` no devuelve 999999 filas: el catálogo de
prueba solo tiene 20 productos, pero el código (`src/graphql/limites.ts`) cita explícitamente
`MAXIMO_LIMIT = 50`, usado tanto para acotar el `limit` real pasado a la consulta SQL
como para estimar el costo de las listas (`costo.ts`: `(1 + costoHijos) * min(limit, 50)`).
El comentario del propio archivo documenta la calibración: la consulta de la cola de la
barra cuesta ≈10.250 contra un tope de 50.000, mientras que una consulta abusiva con listas
anidadas llega a ≈517.750 y queda rechazada.

**Cómo se corrigió:** `pluginCosto(MAXIMO_COSTO = 50_000)` (plugin de Apollo que usa
`graphql-query-complexity`) más el tope `MAXIMO_LIMIT = 50` aplicado al argumento `limit` de
`productos` y `pedidos`.

**Test:** `tests/graphql-costo.test.ts`.

---

## Falla 29 — Batching sin límite

**Qué es:** Apollo permite por defecto enviar un arreglo de operaciones en un solo POST;
sin límite, un arreglo de cientos de operaciones different exige poco ancho de banda al
atacante pero mucho trabajo al servidor.

**Observado:** `POST /graphql` con body `[{"query":"{ yo { id } }"},{"query":"{ yo { id } }"}]`
devuelve:
```
HTTP 200 (con error en el body)
{"errors":[{"message":"Operation batching disabled.","extensions":{"code":"BAD_REQUEST"}}]}
```

**Cómo se corrigió:** `allowBatchedHttpRequests: false` en `opcionesSeguridadApollo` (en vez
de permitir un máximo arbitrario, se deshabilita directamente).

**Test:** cubierto dentro de `tests/graphql-seguridad-config.test.ts` / batería de
`test:seguridad`.

---

## Falla 30 — Autorización por campo ausente

**Qué es:** una query pública puede llegar a datos privados atravesando una relación —por
ejemplo pedir un pedido público y, desde ahí, todos los pedidos de su mesa— si el control de
rol solo está en la query raíz y no en cada resolver de campo.

**Observado:** se creó un pedido de prueba (mesa 4) sin sesión iniciada (`crearPedido` es
público). Consultar ese mismo pedido público y, desde él, `mesa { pedidos { id } }` sin
sesión:
```
{"errors":[{"message":"Debés iniciar sesión para realizar esta operación",
"path":["pedido","mesa","pedidos"],"extensions":{"code":"UNAUTHENTICATED"}}],
"data":{"pedido":{"mesa":null}}}
```
`pedido.mesa.numero` solo (sin pedir `pedidos`) sí se puede consultar sin sesión; el campo
sensible (`Mesa.pedidos`) exige sesión de personal aunque se llegue a él por la relación
`Pedido.mesa`, no solo cuando se consulta `pedidos` como query raíz.

**Cómo se corrigió:** el resolver de `Mesa.pedidos` llama a `exigirRol(ctx, 'barista', 'admin')`
igual que la query raíz `pedidos`, en vez de confiar en que nadie llegue a ese campo por otro
camino.

**Test:** cubierto en los tests de resolvers de `Mesa`/`Pedido` dentro de
`tests/graphql-panel.test.ts` y la batería de autorización por rol.

---

## Falla 31 — Mensajes que filtran el esquema

**Qué es:** las "sugerencias" de graphql-js (`¿Quisiste decir "cambiarRol"?`) ante un campo
mal escrito revelan nombres de operaciones que no están documentadas ni deberían anunciarse.

**Observado:** `mutation { cambiarRo(usuarioId:"1",rol:ADMIN){id} }` (typo intencional)
devuelve:
```
{"errors":[{"message":"Cannot query field \"cambiarRo\" on type \"Mutation\".",
"extensions":{"code":"GRAPHQL_VALIDATION_FAILED"}}]}
```
sin ninguna sugerencia del tipo "¿Quisiste decir...?".

**Cómo se corrigió:** `hideSchemaDetailsFromClientErrors: true` en
`opcionesSeguridadApollo`.

**Test:** `tests/graphql-seguridad-config.test.ts` (Falla 25/31, batería `test:seguridad`).

---

## Falla 32 — Tamaño de petición sin límite

**Qué es:** sin límite de tamaño del body, un documento GraphQL de varios MB puede saturar
el parser JSON antes de que la validación de profundidad/costo tenga oportunidad de actuar.

**Observado:** un POST a `/graphql` con un body de ~110 KB responde:
```
HTTP 413
```
(`PayloadTooLargeError: request entity too large`, registrado en el log del servidor, sin
stack visible para el cliente). Peticiones por debajo de 100 KB se procesan normalmente.

**Cómo se corrigió:** `app.use('/graphql', express.json({ limit: '100kb' }))`, aplicado antes
que el límite general de `1mb` del resto de la app (la ruta de subida de imágenes, que sigue
siendo REST, necesita el límite más laxo).

**Test:** `tests/graphql-seguridad-http.test.ts` / batería de `test:seguridad`.

---

*Todas las fallas se verificaron con `npx vitest run` contra una instancia local
(Postgres + servidor Express/Apollo en `localhost:3000`), sin herramientas de ataque
automatizado, siguiendo las mismas reglas que el TP4.*
