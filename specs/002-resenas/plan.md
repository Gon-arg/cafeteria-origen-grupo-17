# Plan: Reseñas

## Diseño

- **Esquema:** `Resena`, `Query.resenas` y `Mutation.crearResena` en
  `src/graphql/schema.graphql`.
- **Resolver:** `src/graphql/resenas.resolvers.ts`, delgado. Valida con Zod
  (texto 1 a 500 sin contar espacios de los bordes, puntaje entero 1 a 5), exige
  sesión con `exigirSesion` y llama a `comentarios.service`.
- **Servicio:** `comentarios.service.ts` se conserva. Se ajustan los límites
  (texto 1 a 500, autor 1 a 40) y se mantienen las consultas parametrizadas.
- **Mapeo:** `calificacion` pasa a `puntaje`, `creado_en` a `creadaEn` (ISO 8601) y
  el `id` a texto.
- **Zod a `BAD_USER_INPUT`:** el primer mensaje del error de Zod, en castellano.
- **Wiring:** se suma al `ApolloServer` de `src/app.ts`.
- **Codegen:** mapper `Resena: ../tipos#Comentario`.

## Riesgos

- Que el autor llegue del cliente: no hay argumento `autor`, sale de la sesión.
- Que un nombre de usuario largo rompa la validación del servicio: se recorta a 40.
- Que el texto se escape en el servidor y se vea doble escapado en el front: se
  guarda tal cual.