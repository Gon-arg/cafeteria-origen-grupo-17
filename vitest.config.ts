import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/graphql-*.test.ts'],
    fsModuleCache: false,
    // Los tests comparten una sola base y resetear/sembrar la vacía:
    // los archivos tienen que correr de a uno.
    fileParallelism: false,
    // sembrar hashea varios usuarios con bcrypt (costo 12).
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});