import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, crearSesion } from './helpers';
import { inicializarBase } from '../src/inicializar';

const YO = { query: 'query Yo { yo { usuario } }' };

beforeAll(async () => {
  await inicializarBase();
});

describe('Falla 8: csrfPrevention de Apollo', () => {
  const cuerpo = JSON.stringify({ query: '{ __typename }' });

  it('CA-1: rechaza text/plain sin cabecera de preflight', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'text/plain')
      .send(cuerpo);

    expect(r.status).toBe(400);
    expect(JSON.stringify(r.body) + r.text).toMatch(/preflight/i);
  });

  it('CA-2: rechaza application/x-www-form-urlencoded', async () => {
    const r = await request(app)
      .post('/graphql')
      .type('form')
      .send({ query: '{ __typename }' });

    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(r.status).toBeLessThan(500);
    expect(r.body.data).toBeUndefined();
  });

  it('CA-3: una mutación por GET no se ejecuta', async () => {
    const r = await request(app)
      .get('/graphql')
      .query({ query: 'mutation { logout }' })
      .set('apollo-require-preflight', 'true');

    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(r.status).toBeLessThan(500);
    expect(r.body.data).toBeUndefined();
  });

  it('CA-4: acepta application/json', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send(cuerpo);

    expect(r.status).toBe(200);
    expect(r.body.data.__typename).toBe('Query');
  });
});

describe('Falla 8: token CSRF con sesión', () => {
  it('CA-5: con sesión y sin token, el POST es rechazado (403)', async () => {
    const sesion = await crearSesion('cliente');

    const r = await sesion.agente.post('/graphql').send(YO);

    expect(r.status).toBe(403);
    expect(r.body.error).toMatch(/csrf/i);
  });

  it('CA-6: con sesión y solo el header (sin _csrf en el body), es rechazado', async () => {
    const sesion = await crearSesion('cliente');

    const r = await sesion.agente
      .post('/graphql')
      .set('X-CSRF-Token', sesion.token!)
      .send(YO);

    expect(r.status).toBe(403);
  });

  it('CA-7: con sesión y un token incorrecto, es rechazado', async () => {
    const sesion = await crearSesion('cliente');
    const falso = 'a'.repeat(sesion.token!.length);

    const r = await sesion.agente
      .post('/graphql')
      .set('X-CSRF-Token', falso)
      .send({ ...YO, _csrf: falso });

    expect(r.status).toBe(403);
  });

  it('CA-8: con sesión y el token correcto (cookie, header y body), pasa', async () => {
    const sesion = await crearSesion('cliente');

    const r = await sesion.agente
      .post('/graphql')
      .set('X-CSRF-Token', sesion.token!)
      .send({ ...YO, _csrf: sesion.token });

    expect(r.status).toBe(200);
    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.yo.usuario).toBe('graphql_cliente');
  });

  it('CA-9: un Origin de otro sitio es rechazado aunque el token sea válido', async () => {
    const sesion = await crearSesion('cliente');

    const r = await sesion.agente
      .post('/graphql')
      .set('Origin', 'https://sitio-malicioso.example')
      .set('X-CSRF-Token', sesion.token!)
      .send({ ...YO, _csrf: sesion.token });

    expect(r.status).toBe(403);
  });
});
