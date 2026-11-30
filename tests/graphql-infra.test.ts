import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app';

describe('Infraestructura GraphQL', () => {
  it('responde consultas GraphQL mediante POST /graphql', async () => {
    const respuesta = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({
        query: 'query { __typename }',
      });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({
      data: {
        __typename: 'Query',
      },
    });
  });
});
