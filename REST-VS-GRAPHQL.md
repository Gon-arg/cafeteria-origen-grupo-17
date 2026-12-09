# REST vs GraphQL — lo que ganamos y lo que perdimos

Cafetería Origen pasó de una API REST (TP4) a una única API GraphQL en
`POST /graphql`. Esta página compara las dos desde lo que el grupo observó.

> **Antes de entregar:** completar los campos marcados con ⟨MEDIR⟩ con datos
> reales de las DevTools (instrucciones al final).

## Qué quedó como REST y por qué

| Ruta | Motivo |
|---|---|
| `GET /api/salud` | Healthcheck de Docker. No necesita esquema. |
| `GET /api/csrf-token` | El front necesita obtener el token CSRF propio. El enunciado no lo menciona; es una excepción deliberada. |
| `POST /api/admin/imagenes` | Subir archivos por GraphQL agrega riesgos que no valen la pena (ver más abajo). |

Todas las demás rutas REST del TP4 (`/api/auth`, `/api/productos`,
`/api/pedidos`, `/api/reportes`, `/api/comentarios`, el resto de `/api/admin` y
`/api/_diagnostico`) se eliminan.

## Cantidad de peticiones

| Pantalla | Antes (REST) | Después (GraphQL) |
|---|---|---|
| Sitio público al cargar (menú + reseñas) | 2 (`GET /api/productos`, `GET /api/comentarios`) ⟨MEDIR⟩ | 2 (`POST /graphql` `Productos` y `Resenas`) ⟨MEDIR⟩ |
| Enviar un pedido | ⟨MEDIR⟩ | ⟨MEDIR⟩ (1 mutación `CrearPedido`; el token CSRF se pide aparte solo si falta) |
| Cola de la barra, por actualización (cada 10 s) | no existía; un pedido con sus productos y su mesa necesitaba 1 llamada por cada dato ⟨MEDIR⟩ | 1 (`ColaBarra` trae pendientes, en preparación, ítems y mesa) |
| Panel: pestaña de pedidos | ⟨MEDIR⟩ (`GET /api/pedidos`) | 1 (`PedidosPanel`) |

**Lo que mostramos honestamente:** en el sitio público no hubo ahorro de
peticiones, porque menú y reseñas siguen siendo dos operaciones. Se podrían
unir en una sola consulta; no se hizo. El ahorro real está en la cola de la
barra, donde antes hacían falta varias llamadas por pedido.

También cambió **cuánto** viaja: el menú ya no pide `gramosCafe` y la lista de
pedidos del panel no pide los ítems. Cada pantalla pide solo los campos que usa.

## Caché HTTP

- **REST**: los `GET` se pueden cachear por URL. El servidor no define
  `Cache-Control` ni `ETag` a mano, así que solo cuenta el comportamiento por
  defecto de Express ⟨MEDIR: ¿aparece `304` al recargar con la caché activa?⟩.
- **GraphQL**: todo viaja por `POST /graphql`, y el navegador y los proxies no
  cachean los `POST`. **Perdimos** la caché HTTP gratuita. Para recuperarla habría
  que usar *persisted queries* con `GET`, caché en el cliente (Apollo Client) o
  caché en el servidor por resolver. No lo hicimos.
- Además, `csrfPrevention` y las mutaciones por `GET` rechazadas (el esquema
  nunca acepta mutaciones por `GET`) cierran la puerta a la caché de mutaciones.

## Códigos de estado

- **REST (TP4)**: cada error tenía su código HTTP: 400, 401, 403, 404, 409 y 413.
  Cualquier monitor o proxy los entiende sin leer el body.
- **GraphQL**: los errores de ejecución vuelven con **HTTP 200** y un arreglo
  `errors` con `extensions.code` (`BAD_USER_INPUT`, `NOT_FOUND`,
  `UNAUTHENTICATED`, `FORBIDDEN`, `TOO_MANY_REQUESTS`, `INTERNAL_SERVER_ERROR`).
  Lo que se rechaza antes de ejecutar vuelve con 400 y
  `GRAPHQL_VALIDATION_FAILED` (por ejemplo, demasiados alias o profundidad
  excedida). Un body de más de 100 KB sigue dando 413.
- **Consecuencia**: el front tiene que revisar `errors` aunque el HTTP sea 200
  (lo hace `graphql.js`), y los dashboards de monitoreo que miran el porcentaje
  de 4xx/5xx dejan de ver los errores de negocio. **Perdimos** esa señal gratuita.

## Subida de archivos

La subida de imágenes **queda en REST** (`POST /api/admin/imagenes`) con las
validaciones del TP4. En GraphQL se haría con `multipart` (la especificación de
*GraphQL multipart request*), que suma superficie de ataque: el parser de
`multipart`, los límites de tamaño por archivo y la protección CSRF específica,
porque ese tipo de contenido no pasa por el control habitual de `application/json`.
Para una cafetería no valía la pena. **Costo:** el panel tiene que hablar dos
protocolos distintos y mantener dos tipos de manejo de errores.

## Lo que ganamos

- **Un contrato único y tipado**: el esquema SDL es la fuente de verdad y los
  tipos del servidor se generan de ahí.
- **Cada pantalla pide solo lo que necesita**, y la cola de la barra se resuelve
  en una petición.
- **Pantallas nuevas sin endpoints nuevos**: la cola de la barra no necesitó
  ninguna ruta a medida.
- **Seguridad más explícita**: tuvimos que pensar el costo, la profundidad, los
  alias y la autorización por campo (fallas 25 a 32), cosas que en REST no se
  planteaban.
- **N+1 controlado** con DataLoader.

## Lo que perdimos

- **La caché HTTP** (ver arriba) y los códigos de estado como señal.
- **Funcionalidad del panel**, porque el esquema de referencia no la trae y no se
  agregó: alta, edición y baja de productos, cambio de contraseña, los KPIs
  (facturación, más vendido, ticket promedio) y el reporte de ventas por
  variedad. Quedaron: pedidos con cambio de estado, reporte de ventas por origen,
  usuarios con cambio de rol, y probar conexión.
- **La pestaña de diagnóstico** (se eliminó a propósito por las fallas 21 y 22).
- **Simplicidad**: más piezas (esquema, resolvers, loaders, límites de costo y
  profundidad, generación de tipos) para lo que antes era una ruta y un `SELECT`.
- **Herramientas de ataque nuevas** que hubo que cerrar: introspección,
  alias, consultas profundas y costosas, *batching*.

## Cómo medir las peticiones (DevTools)

1. Abrir DevTools → pestaña **Network** → filtro **Fetch/XHR**.
2. Marcar **Disable cache** para medir el peor caso, y repetir sin marcarlo para
   la caché.
3. Limpiar la lista, recargar la página y contar las filas. Anotar también el
   total transferido.
4. Para **antes (REST)**: ir a un commit del TP4, por ejemplo
   `git checkout 5fe00c5`, levantar con `docker compose up -d --build` y repetir.
   Para volver: `git checkout master`.
5. Para **después**: en `master`, con la misma pantalla.