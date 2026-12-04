# Cliente GraphQL del front

## Resumen

`public/js/graphql.js` es el único módulo del front que habla con `/graphql`.
Expone `consultar(operacion, variables)`, que devuelve una promesa con `data` o
rechaza con un `Error` cuyo `message` está en castellano y es apto para mostrarse
con `textContent`. Ningún otro archivo del front hace `fetch`, salvo la subida de
imágenes del panel (`POST /api/admin/imagenes`, que sigue siendo REST).

## API

```js
GraphQL.consultar(operacion, variables) // -> Promise<data>
// En caso de error rechaza con Error: message, code, errores, data, status
```

## Criterios de aceptación

- **CA-1** Dada una operación con nombre, cuando se llama a `consultar`, entonces
  se envía un `POST /graphql` con `Content-Type: application/json`, `credentials:
  same-origin` y un body con `query` y `variables`.
- **CA-2** Dada una respuesta sin `errors`, cuando se resuelve la promesa, entonces
  devuelve el contenido de `data`.
- **CA-3** Dada una respuesta con `errors` (aunque el HTTP sea 200), cuando se
  procesa, entonces la promesa rechaza con el `message` del primer error y su
  `extensions.code` en `error.code`.
- **CA-4** Dada una operación sin nombre, cuando se llama a `consultar`, entonces
  rechaza sin hacer ninguna petición.
- **CA-5** Dado un valor del usuario con comillas, llaves o `#`, cuando se envía,
  entonces viaja en `variables` y el texto de la consulta no cambia.
- **CA-6** Dada una cookie `csrf-token`, cuando se envía la operación, entonces el
  token va en la cabecera `X-CSRF-Token` y en `_csrf` dentro del body.
- **CA-7** Dada la ausencia de cookie `csrf-token`, cuando se envía la operación,
  entonces no se manda token y no se hacen peticiones adicionales.
- **CA-8** Dada una respuesta HTTP 403 sin `errors`, cuando se procesa, entonces
  pide el token a `/api/csrf-token` y reintenta una sola vez con el token nuevo.
- **CA-9** Dado que el reintento también devuelve 403, cuando se procesa, entonces
  rechaza con el mensaje del servidor y no vuelve a reintentar.
- **CA-10** Dada una falla de red, cuando falla el `fetch`, entonces rechaza con
  `code` `NETWORK_ERROR` y un mensaje en castellano, sin el texto técnico.
- **CA-11** Dada una respuesta que no es JSON, cuando se procesa, entonces rechaza
  con un mensaje genérico, sin el texto técnico del parser.
- **CA-12** Dado un error HTTP fuera de GraphQL con `{ "error": "..." }`, cuando se
  procesa, entonces rechaza con ese mensaje.
- **CA-13** El código del módulo no usa `innerHTML`, `eval` ni `new Function`.

## Casos de error

| Situación | `error.code` |
|---|---|
| Operación sin nombre | `OPERACION_SIN_NOMBRE` |
| Errores de GraphQL | `extensions.code` del servidor |
| Falla de red | `NETWORK_ERROR` |
| Respuesta que no es JSON | `RESPUESTA_INVALIDA` |
| Error HTTP sin `errors` | `HTTP_<status>` |