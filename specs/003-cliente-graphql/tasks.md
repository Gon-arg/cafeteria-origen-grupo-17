# Tareas: cliente GraphQL

| # | Tarea | Test que la cubre |
|---|---|---|
| 1 | `consultar` envía POST /graphql con query y variables | CA-1, CA-2, CA-5 |
| 2 | Rechazar operaciones sin nombre | CA-4 |
| 3 | Revisar `errors` aunque el HTTP sea 200 | CA-3, CA-12 |
| 4 | Enviar el token CSRF en cabecera y body | CA-6, CA-7 |
| 5 | Reintentar una vez ante un 403 de CSRF | CA-8, CA-9 |
| 6 | Mensajes en castellano para red y JSON inválido | CA-10, CA-11 |
| 7 | Sin `innerHTML`, `eval` ni `new Function` | CA-13 |