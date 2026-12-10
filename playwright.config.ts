import { defineConfig, devices } from '@playwright/test';

const PUERTO = Number(process.env.APP_PORT || 8081);
const BASE_URL = process.env.BASE_URL || `http://localhost:${PUERTO}`;

/**
 * Playwright: los dos recorridos E2E del TP final (tests/e2e/*.spec.ts),
 * contra la app real levantada con NODE_ENV=test.
 *
 * Cómo correrlos:
 *   npm run e2e:up      # levanta la app de test (Docker, proyecto origen_e2e)
 *   npm run test:e2e    # corre los dos recorridos contra esa app
 *   npm run e2e:down    # la apaga y borra su base
 *
 * No usamos la opción `webServer` de Playwright: el server real corre en
 * Docker con su propia base (docker-compose.e2e.yml), y no hay un único
 * comando local que lo levante y lo tire abajo solo.
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  expect: { timeout: 10_000 },
  // Cada test resetea y siembra la base (prepararBase): no pueden
  // correr en paralelo o un recorrido le borraría los datos al otro.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
