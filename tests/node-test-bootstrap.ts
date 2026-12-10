import { after } from 'node:test';

// El runner integrado de Node no asigna NODE_ENV. Establecerlo antes de que
// los tests importen app y helpers habilita resetearYSembrar de forma segura.
process.env.NODE_ENV = 'test';

const { pool } = await import('../src/db');
after(async () => {
  await pool.end();
});
