import { defineConfig } from 'vitest/config';

/**
 * Configuración de `npm test`: toda la suite corre contra una base PostgreSQL
 * EN MEMORIA (PGlite), sin Docker ni servidor. Cada archivo de test arranca
 * su propia base limpia, así que pueden correr en paralelo sin pisarse.
 */
export default defineConfig({
  test: {
    include: ['tests/graphql-*.test.ts'],
    fsModuleCache: false,
    env: {
      DB_EN_MEMORIA: '1',
      // config.ts exige estas variables; en memoria no se usan para conectar.
      DB_USER: 'memoria',
      DB_PASSWORD: 'memoria',
    },
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
