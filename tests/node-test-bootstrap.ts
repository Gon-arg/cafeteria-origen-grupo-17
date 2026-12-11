import { after } from 'node:test';

// Establecer NODE_ENV antes de que los tests importen app y helpers.
process.env.NODE_ENV = 'test';

after(async () => {
  const { pool } = await import('../src/db');
  await pool.end();
});
