# Plan: cliente GraphQL

## Diseño

- **Archivo:** `src/public/js/graphql.js`, un script clásico (IIFE) sin dependencias,
  igual que `app.js` y `admin.js`. Expone `window.GraphQL` y, para los tests,
  `module.exports`.
- **CSRF:** el servidor exige el token en cookie, cabecera y body. El cliente lee
  la cookie `csrf-token` y, si falta, no manda nada. Ante un 403 sin `errors`
  pide `/api/csrf-token` y reintenta una vez.
- **Errores:** siempre se revisa `errors`, aunque el HTTP sea 200. Los mensajes
  técnicos (red, parser) se reemplazan por mensajes en castellano.
- **Tests:** Vitest sin base de datos, con `fetch` y `document` simulados.

## Riesgos

- Reintentar una mutación y ejecutarla dos veces: el 403 de CSRF se rechaza antes
  de ejecutar nada, y solo se reintenta ese caso, una vez.
- Que los mensajes se inserten como HTML: el módulo solo devuelve texto y las
  pantallas lo muestran con `textContent`.
- Concatenar valores del usuario en la consulta: las pantallas definen las
  operaciones como constantes y pasan los valores en `variables`.