import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app';

describe('Falla 21-22: sin queries de diagnóstico', () => {
  it('CA-1: _health no existe en el esquema', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: 'query { _health }' });

    expect(r.body.data).toBeUndefined();
    expect(r.body.errors).toBeDefined();
  });
});