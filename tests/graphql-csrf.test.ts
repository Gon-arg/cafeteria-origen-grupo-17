import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import { inicializarBase } from '../src/inicializar';
import * as db from '../src/db';

const CLAVE = 'Clave_Csrf_2026!';
const USUARIO = 'graphql_csrf';
const YO = { query: 'query Yo { yo { usuario } }' };

async function sesionConToken() {
  const hash = await bcrypt.hash(CLAVE, 10);
  await db.query(
    `INSERT INTO usuarios (username, password, rol, nombre)
     VALUES ($1, $2, 'cliente', 'Usuario Csrf')
     ON CONFLICT (username)
     DO UPDATE SET password = EXCLUDED.password, rol = EXCLUDED.rol`,
    [USUARIO, hash],
  );

  const agente = request.agent(app);
  const login = await agente
    .post('/api/auth/login')
    .send({ username: USUARIO, password: CLAVE });
  if (login.status !== 200) throw new Error('No se pudo iniciar sesión');

  // También deja la cookie csrf-token en el agente.
  const csrf = await agente.get('/api/csrf-token');
  if (csrf.status !== 200) throw new Error('No se pudo obtener el token CSRF');

  return { agente, token: csrf.body.token as string };
}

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
    const { agente } = await sesionConToken();

    const r = await agente.post('/graphql').send(YO);

    expect(r.status).toBe(403);
    expect(r.body.error).toMatch(/csrf/i);
  });

  it('CA-6: con sesión y solo el header (sin _csrf en el body), es rechazado', async () => {
    const { agente, token } = await sesionConToken();

    const r = await agente
      .post('/graphql')
      .set('X-CSRF-Token', token)
      .send(YO);

    expect(r.status).toBe(403);
  });

  it('CA-7: con sesión y un token incorrecto, es rechazado', async () => {
    const { agente, token } = await sesionConToken();
    const falso = 'a'.repeat(token.length);

    const r = await agente
      .post('/graphql')
      .set('X-CSRF-Token', falso)
      .send({ ...YO, _csrf: falso });

    expect(r.status).toBe(403);
  });

  it('CA-8: con sesión y el token correcto (cookie, header y body), pasa', async () => {
    const { agente, token } = await sesionConToken();

    const r = await agente
      .post('/graphql')
      .set('X-CSRF-Token', token)
      .send({ ...YO, _csrf: token });

    expect(r.status).toBe(200);
    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.yo.usuario).toBe(USUARIO);
  });

  it('CA-9: un Origin de otro sitio es rechazado aunque el token sea válido', async () => {
    const { agente, token } = await sesionConToken();

    const r = await agente
      .post('/graphql')
      .set('Origin', 'https://sitio-malicioso.example')
      .set('X-CSRF-Token', token)
      .send({ ...YO, _csrf: token });

    expect(r.status).toBe(403);
  });
});