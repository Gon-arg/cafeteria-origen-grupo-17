import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app';

const consultaInvalida = { query: 'query { campoInexistente }' };

describe('Errores GraphQL por HTTP', () => {
  it('una consulta inválida no devuelve stacktrace', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send(consultaInvalida);

    expect(r.body.errors).toBeDefined();
    expect(r.body.errors[0].extensions.stacktrace).toBeUndefined();
  });

  it('una consulta inválida conserva su code y no es un error interno', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send(consultaInvalida);

    expect(r.body.errors[0].extensions.code).toBe('GRAPHQL_VALIDATION_FAILED');
  });
});