# ☕ Cafetería Origen — de REST a GraphQL

Trabajo práctico final de Programación IV (TUP · UTN FRBB). Cafetería Origen
está migrando de REST a GraphQL: el sitio y los paneles consumen principalmente
`POST /graphql`, con las correcciones de seguridad del TP4 y defensas para los
riesgos propios de GraphQL (fallas 25 a 32).

**Estado de esta etapa:** las rutas REST heredadas siguen montadas mientras se
termina de migrar la batería de pruebas. La limpieza de esas rutas corresponde
a la tarea 8 y se hará después de migrar y mergear los tests.

**Grupo 17.** Documentos del trabajo:

| Archivo | Qué tiene |
|---|---|
| `SEGURIDAD-GRAPHQL.md` | Una reflexión por cada falla nueva (25 a 32) |
| `REST-VS-GRAPHQL.md` | Qué ganamos y qué perdimos con la migración |
| `VULNERABILIDADES.md` | Las 24 fallas del TP4 |

---

## 1. Levantar el proyecto

Requisitos: **Docker Desktop** (o Docker Engine + Compose v2).

```bash
docker compose up -d --build
```

| Qué | Dónde |
|---|---|
| Sitio web (menú, pedido, reseñas) | http://localhost:8080 |
| Panel de administración | http://localhost:8080/admin.html |
| Cola de la barra | http://localhost:8080/barra.html |
| API GraphQL | `POST http://localhost:8080/graphql` |
| Healthcheck | http://localhost:8080/api/salud |

> **Si el puerto 8080 está ocupado:** `$env:APP_PORT=8090` (PowerShell) o
> `export APP_PORT=8090` (Linux/macOS) antes de `docker compose up -d`.

```bash
docker compose ps              # estado de los contenedores
docker compose logs -f app     # logs de la aplicación
docker compose restart app     # reiniciar tras editar código
docker compose down            # bajar los contenedores
docker compose down -v         # bajar todo y borrar la base (volumen)
```

El código está montado desde el host (`./src`, `./tests`, `./scripts`): se edita
con el IDE y el contenedor toma los cambios al reiniciar.

### Variables de entorno

La app **no arranca** si faltan las credenciales de la base. En Docker las
define `docker-compose.yml`. Fuera de Docker hay que exportar `DB_USER`,
`DB_PASSWORD`, `DB_HOST`, `DB_PORT` y `DB_NAME` (ver `.env.example`).

### Usuarios de prueba

Los crea `docker/initdb/03-datos-iniciales.sql`. Hay un usuario por rol:
`admin` y `valentina` (ADMIN), `barista` (BARISTA), `mozo` (MOZO) y `cliente`
(CLIENTE), además de los usuarios `graphql_*` que usan los tests. Las
contraseñas están definidas en ese archivo.

---

## 2. Tests

Las suites se pueden ejecutar desde el host sin Docker. Sí necesitan un
PostgreSQL accesible: varios tests conectan a la app y resetean/siembran datos.
Usá una base descartable dedicada a tests; nunca apuntes a una base de desarrollo
o con datos que quieras conservar. Node y Vitest ponen `NODE_ENV=test` para las
suites correspondientes.

En PowerShell, ajustá estos valores a tu PostgreSQL local antes de correr tests:

```powershell
$env:NODE_ENV = "test"
$env:DB_HOST = "localhost"
$env:DB_PORT = "5432"
$env:DB_NAME = "origen_test"
$env:DB_USER = "origen_app"
$env:DB_PASSWORD = "tu contraseña local"
```

```bash
npm run test:graphql    # Vitest: resolvers, integración y unitarios
npm test                # pruebas funcionales con node:test
npm run test:seguridad  # batería de seguridad con node:test
npm run check:security  # análisis estático; no necesita PostgreSQL
npm run typecheck       # comprobación de TypeScript; no necesita PostgreSQL
```

Playwright sí usa Docker para levantar una app y una base E2E aisladas:

```bash
npm run e2e:up
npm run test:e2e
npm run e2e:down        # también borra el volumen descartable de E2E
```

| Nivel | Herramienta | Qué cubre |
|---|---|---|
| Unitarios | Vitest | Validaciones, helper de rol, `formatError` y límites de seguridad |
| Resolvers e integración | Vitest + Apollo/Supertest | Queries y mutaciones, sesión, CSRF y respuestas HTTP |
| Front | Vitest | Operaciones del cliente GraphQL y módulos del sitio/panel/barra |
| Seguridad | `npm run test:seguridad` y `check:security` | Baterías dinámicas y reglas estáticas |
| Navegador | Playwright + Docker | Recorrido de pedido de cliente y atención de barista |

El historial de implementación mantiene el orden **test en rojo → código en
verde** cuando se trabaja con TDD.

## 3. El esquema GraphQL

El contrato entre la API y el front vive en `src/graphql/schema.graphql` y es la
única fuente de verdad: los tipos de TypeScript se generan con
`npm run codegen`.

```graphql
enum TipoProducto { EXPRESO FILTRADO PASTELERIA }
enum EstadoPedido { PENDIENTE EN_PREPARACION LISTO ENTREGADO CANCELADO }
enum Rol { ADMIN BARISTA MOZO CLIENTE }

type Producto { id: ID! tipo: TipoProducto! nombre: String! tamanio: String
                gramosCafe: Int variedad: Variedad precio: Int! }
type Pedido   { id: ID! mesa: Mesa estado: EstadoPedido! items: [ItemPedido!]!
                total: Int! creadoEn: String! }
type Mesa     { id: ID! numero: Int! pedidos(estado: EstadoPedido): [Pedido!]! }
type Resena   { id: ID! autor: String! texto: String! puntaje: Int! creadaEn: String! }
type Usuario  { id: ID! usuario: String! rol: Rol! }

type Query {
  productos(filtro: FiltroProductos, limit: Int): [Producto!]!
  producto(id: ID!): Producto
  pedido(id: ID!): Pedido
  pedidos(mesaId: Int, estado: EstadoPedido, limit: Int): [Pedido!]!
  resenas: [Resena!]!
  yo: Usuario
  usuarios: [Usuario!]!
  reportePorOrigen(desde: String, hasta: String): [ReporteOrigen!]!
}

type Mutation {
  login(usuario: String!, contrasena: String!): Usuario!
  logout: Boolean!
  crearPedido(input: NuevoPedidoInput!): Pedido!
  cambiarEstadoPedido(id: ID!, estado: EstadoPedido!): Pedido!
  crearResena(texto: String!, puntaje: Int!): Resena!
  cambiarRol(usuarioId: ID!, rol: Rol!): Usuario!
  probarConexion(host: String!): Boolean!
}
```

(Resumen: los tipos auxiliares `Variedad`, `ItemPedido`, `ReporteOrigen`, los
`input` y la lista completa están en el archivo `.graphql`.)

### Quién puede qué

| Operación | Quién |
|---|---|
| `productos`, `producto`, `resenas`, `crearPedido`, `pedido(id)`, `login`, `yo` | Cualquiera (conocer el id de un pedido alcanza para seguirlo) |
| `crearResena` | Usuario con sesión |
| `pedidos`, `Mesa.pedidos` | Personal (BARISTA, MOZO, ADMIN) |
| `cambiarEstadoPedido` | BARISTA, ADMIN |
| `usuarios`, `cambiarRol`, `reportePorOrigen`, `probarConexion` | ADMIN (nadie puede cambiarse su propio rol) |

### Errores

Los errores no usan el código HTTP: la respuesta trae un arreglo `errors` con
`extensions.code`. El mensaje está en castellano y es apto para mostrar tal cual.

| `extensions.code` | Cuándo |
|---|---|
| `BAD_USER_INPUT` | Entrada inválida (cantidad fuera de rango, mesa inexistente, transición de estado inválida, texto vacío) |
| `NOT_FOUND` | El producto o pedido pedido por id no existe |
| `UNAUTHENTICATED` | La operación requiere sesión y no hay |
| `FORBIDDEN` | Hay sesión, pero el rol no alcanza |
| `TOO_MANY_REQUESTS` | Se superó el límite de intentos de login o de costo |
| `INTERNAL_SERVER_ERROR` | Error no previsto; el mensaje es genérico, sin stack ni SQL |

Lo que se rechaza al validar (demasiados alias, profundidad excedida) vuelve con
HTTP 400 y `GRAPHQL_VALIDATION_FAILED`.

---

## 4. Ejemplos de cada operación

Siempre con **nombre de operación** y los valores del usuario en **variables**,
nunca concatenados en el texto. Se pueden probar desde la consola del navegador
(DevTools) en http://localhost:8080:

```js
fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: '...', variables: { } }),
}).then(r => r.json()).then(console.log);
```

> Las mutaciones y las consultas con sesión también necesitan el token CSRF; el
> cliente `public/js/graphql.js` lo maneja solo. Desde la consola conviene usar
> `GraphQL.consultar(query, variables)` en una página del sitio.

### Consultas

```graphql
# productos: filtros por tipo, origen, texto y precio máximo
query Productos($filtro: FiltroProductos) {
  productos(filtro: $filtro) { id nombre precio variedad { nombre } }
}
# variables: { "filtro": { "tipo": "EXPRESO", "origen": "Colombia" } }

# producto: devuelve null si no existe
query Producto($id: ID!) { producto(id: $id) { id nombre precio } }
# variables: { "id": "5" }

# pedido: seguir un pedido (sin sesión; conocer el id alcanza)
query Pedido($id: ID!) {
  pedido(id: $id) { id estado total items { cantidad producto { nombre } } }
}
# variables: { "id": "31" }

# pedidos: cola del personal (BARISTA, MOZO, ADMIN)
query ColaBarra {
  pendientes: pedidos(estado: PENDIENTE) { id total mesa { numero } items { cantidad producto { nombre } } }
  enPreparacion: pedidos(estado: EN_PREPARACION) { id total mesa { numero } }
}

# resenas
query Resenas { resenas { id autor texto puntaje creadaEn } }

# yo: usuario actual o null
query Yo { yo { id usuario rol } }

# usuarios (ADMIN)
query Usuarios { usuarios { id usuario rol } }

# reportePorOrigen (ADMIN): desde y hasta son opcionales
query ReportePorOrigen($desde: String, $hasta: String) {
  reportePorOrigen(desde: $desde, hasta: $hasta) { origen unidades facturado }
}
# variables: { "desde": "2026-12-01" }
```

### Mutaciones

```graphql
# login: el mensaje de error es el mismo si falla el usuario o la contraseña
mutation Login($usuario: String!, $contrasena: String!) {
  login(usuario: $usuario, contrasena: $contrasena) { id usuario rol }
}

mutation Logout { logout }

# crearPedido: mesaId opcional; de 1 a 20 ítems; cantidad entera de 1 a 20
mutation CrearPedido($input: NuevoPedidoInput!) {
  crearPedido(input: $input) { id estado total mesa { numero } }
}
# variables: { "input": { "mesaId": 4, "items": [
#   { "productoId": "5", "cantidad": 2 }, { "productoId": "19", "cantidad": 1 } ] } }
# respuesta: { "data": { "crearPedido": { "id": "31", "estado": "PENDIENTE",
#   "total": 17220, "mesa": { "numero": 4 } } } }

# cambiarEstadoPedido (BARISTA, ADMIN): PENDIENTE → EN_PREPARACION → LISTO → ENTREGADO,
# y CANCELADO solo desde PENDIENTE
mutation CambiarEstadoPedido($id: ID!, $estado: EstadoPedido!) {
  cambiarEstadoPedido(id: $id, estado: $estado) { id estado }
}

# crearResena (con sesión): texto de 1 a 500 caracteres, puntaje de 1 a 5
mutation CrearResena($texto: String!, $puntaje: Int!) {
  crearResena(texto: $texto, puntaje: $puntaje) { id }
}

# cambiarRol (ADMIN)
mutation CambiarRol($usuarioId: ID!, $rol: Rol!) {
  cambiarRol(usuarioId: $usuarioId, rol: $rol) { id rol }
}

# probarConexion (ADMIN): el host se valida contra una lista blanca
mutation ProbarConexion($host: String!) { probarConexion(host: $host) }
```

---

## 5. Seguridad

Las 24 correcciones del TP4 se mantienen (consultas parametrizadas, escape de
salida con `textContent`, sesión con cookie, CSRF, control de roles en el
servidor, base con usuario propio y contraseña, etc.). Además, GraphQL trae
fallas propias, y cada una está corregida y cubierta con tests:

| # | Falla | Corrección |
|---|---|---|
| 25 | Introspección abierta en producción | `introspection: false` con `NODE_ENV=production` |
| 26 | Abuso de alias | Máximo 10 alias por operación; el límite de login se cuenta por intento |
| 27 | Consultas profundas | Profundidad máxima 6 |
| 28 | Consultas costosas | Costo máximo por operación y `limit` máximo 50 |
| 29 | Batching sin límite | Batching deshabilitado |
| 30 | Autorización por campo ausente | Control de rol en el resolver de `Mesa.pedidos` |
| 31 | Mensajes que filtran el esquema | Sugerencias de campos desactivadas |
| 32 | Tamaño de petición sin límite | Body máximo de 100 KB en `/graphql` |

El detalle de cada una está en `SEGURIDAD-GRAPHQL.md`.

---

## 6. Estado de las rutas REST

GraphQL ya es la API principal del frontend. En esta etapa de la migración,
`src/app.ts` todavía monta rutas REST heredadas para que puedan terminarse de
migrar sus tests. La tarea 8 las retirará después de que esos tests estén
migrados y mergeados.

Hoy siguen montadas `/api/auth`, `/api/productos`, `/api/pedidos`,
`/api/reportes`, `/api/comentarios`, `/api/admin` y `/api/_diagnostico`, además
de salud y CSRF. La subida actual es `POST /api/admin/subir-archivo`.

Al cerrar la tarea 8, el objetivo es conservar `GET /api/salud`,
`GET /api/csrf-token` y la subida en `POST /api/admin/imagenes`. El cambio de
ruta de subida está pendiente; no tomar esa lista objetivo como el estado
implementado en esta rama. La comparación y las mediciones están en
`REST-VS-GRAPHQL.md`.

## 7. Estructura

```
.
├── docker-compose.yml          # app + base de datos
├── codegen.yml                 # GraphQL Code Generator
├── docker/initdb/              # esquema SQL, usuario de mínimos privilegios y datos
├── src/
│   ├── server.ts, app.ts       # arranque y Express + Apollo Server
│   ├── graphql/
│   │   ├── schema.graphql      # el esquema (única fuente de verdad)
│   │   ├── *.resolvers.ts      # resolvers delgados: validan, controlan rol y llaman a services/
│   │   ├── contexto.ts         # usuario de la sesión y loaders
│   │   ├── loaders.ts          # DataLoader (sin N+1)
│   │   └── seguridad.ts, limitador-*.ts, costo.ts, limites.ts  # fallas 25 a 32
│   ├── services/               # lógica de negocio (los resolvers llaman a estos servicios)
│   ├── middleware/             # sesión, CSRF, errores
│   └── public/                 # sitio, panel y cola de la barra
│       └── js/graphql.js       # único módulo que hace fetch
├── tests/                      # unitarios, resolvers, integración y seguridad
└── scripts/check-security.ts   # análisis estático (npm run check:security)
```

Reglas del front: un solo módulo cliente (`public/js/graphql.js`), operaciones
con nombre, valores del usuario siempre en variables, solo los campos que cada
pantalla necesita, y los errores del servidor se muestran con `textContent`.