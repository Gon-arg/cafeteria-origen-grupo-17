import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { inicializarBase } from '../src/inicializar';

const OPERACION = { query: 'query { productos(limit: 1) { id } }' };

// El test pide productos: carga el catálogo en vez de depender de datos previos.
beforeAll(async () => {
  await inicializarBase();
});

describe('Falla 29: batching sin límite', () => {
  it('CA-1: un arreglo de 6 operaciones en un solo POST es rechazado', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send(Array.from({ length: 6 }, () => OPERACION));

    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(Array.isArray(r.body)).toBe(false);
    expect(r.body.data ?? null).toBeNull();
  });

  it('CA-2: un arreglo de 500 operaciones no ejecuta ninguna', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send(Array.from({ length: 500 }, () => OPERACION));

    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(Array.isArray(r.body)).toBe(false);
  });

  it('CA-3: un arreglo de 1 operación tampoco se procesa como batch', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send([OPERACION]);

    expect(Array.isArray(r.body)).toBe(false);
    expect(r.body.data ?? null).toBeNull();
  });

  it('CA-4: una operación simple sigue funcionando', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send(OPERACION);

    expect(r.status).toBe(200);
    expect(r.body.data.productos).toHaveLength(1);
  });
});