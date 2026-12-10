import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import * as db from '../src/db';
import { inicializarBase } from '../src/inicializar';

// Solo corre con `npm test` (base en memoria). Con una base real se saltea.
const enMemoria = process.env.DB_EN_MEMORIA === '1';

afterAll(async () => {
  await db.pool.end();
});

describe.skipIf(!enMemoria)('Base PostgreSQL en memoria (sin Docker)', () => {
  it('CA-1: arranca con el esquema y las 10 mesas', async () => {
    const r = await db.query<{ n: number }>('SELECT COUNT(*)::int AS n FROM mesas');
    expect(r.rows[0].n).toBe(10);
  });

  it('CA-2: inicializarBase carga catálogo y usuarios, y es idempotente', async () => {
    await inicializarBase();
    await inicializarBase();
    const p = await db.query<{ n: number }>('SELECT COUNT(*)::int AS n FROM productos');
    const u = await db.query<{ n: number }>("SELECT COUNT(*)::int AS n FROM usuarios WHERE username = 'admin'");
    expect(p.rows[0].n).toBeGreaterThan(0);
    expect(u.rows[0].n).toBe(1);
  });

  it('CA-3: pool.connect permite transacciones con ROLLBACK', async () => {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("INSERT INTO comentarios (autor, texto, calificacion) VALUES ('t', 'x', 5)");
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
    const r = await db.query<{ n: number }>("SELECT COUNT(*)::int AS n FROM comentarios WHERE autor = 't'");
    expect(r.rows[0].n).toBe(0);
  });

  it('CA-4: devuelve NUMERIC como texto, igual que pg', async () => {
    const r = await db.query<{ n: string }>('SELECT 12.5::numeric(10,2) AS n');
    expect(r.rows[0].n).toBe('12.50');
  });

  it('CA-5: POST /graphql responde con datos de la base en memoria', async () => {
    const r = await request(app)
      .post('/graphql')
      .send({ query: 'query Productos { productos(limit: 3) { id nombre } }' });
    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.productos).toHaveLength(3);
  });
});
