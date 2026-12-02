import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { opcionesSeguridadApollo } from '../src/graphql/seguridad';

describe('Falla 25: introspección según el entorno', () => {
  it('en producción la introspección está deshabilitada', () => {
    expect(opcionesSeguridadApollo('production').introspection).toBe(false);
  });

  it('en desarrollo la introspección sigue disponible', () => {
    expect(opcionesSeguridadApollo('development').introspection).toBe(true);
  });
});

describe('Falla 29: batching', () => {
  it('rechaza un arreglo de operaciones en una sola petición', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send([{ query: '{ __typename }' }, { query: '{ __typename }' }]);

    expect(r.status).toBe(400);
  });
});

describe('Falla 31: sugerencias en los mensajes de error', () => {
  it('un campo mal escrito no sugiere nombres del esquema', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: 'query { productoz }' });

    expect(r.body.errors).toBeDefined();
    expect(JSON.stringify(r.body)).not.toContain('Did you mean');
  });
});

describe('Falla 32: tamaño del body', () => {
  it('rechaza un documento de más de 100 KB', async () => {
    const grande = 'query { __typename }' + ' '.repeat(150 * 1024);
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: grande });

    expect(r.status).toBe(413);
  });
});