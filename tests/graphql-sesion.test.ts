import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import { inicializarBase } from '../src/inicializar';
import * as db from '../src/db';

const USUARIO = 'graphql_sesion';
const CLAVE = 'Clave_Sesion_2026!';
const MENSAJE_LOGIN = 'Usuario o contraseña incorrectos.';

const LOGIN = `
  mutation Login($usuario: String!, $contrasena: String!) {
    login(usuario: $usuario, contrasena: $contrasena) { usuario rol }
  }`;
const YO = `query Yo { yo { usuario rol } }`;
const LOGOUT = `mutation Logout { logout }`;

beforeAll(async () => {
  await inicializarBase();
  const hash = await bcrypt.hash(CLAVE, 10);
  await db.query(
    `INSERT INTO usuarios (username, password, rol, nombre)
     VALUES ($1, $2, 'cliente', 'Usuario Sesión')
     ON CONFLICT (username)
     DO UPDATE SET password = EXCLUDED.password, rol = EXCLUDED.rol`,
    [USUARIO, hash],
  );
});

async function iniciarSesion() {
  const agente = request.agent(app);
  const respuesta = await agente
    .post('/graphql')
    .set('Content-Type', 'application/json')
    .send({ query: LOGIN, variables: { usuario: USUARIO, contrasena: CLAVE } });
  return { agente, respuesta };
}

describe('Funcionalidad 8: sesión', () => {
  it('CA-1: yo sin sesión devuelve null', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: YO });

    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.yo).toBeNull();
  });

  it('CA-2: login correcto devuelve el usuario y deja la cookie de sesión', async () => {
    const { respuesta } = await iniciarSesion();

    expect(respuesta.body.errors).toBeUndefined();
    expect(respuesta.body.data.login).toEqual({
      usuario: USUARIO,
      rol: 'CLIENTE',
    });

    const cookies = (respuesta.headers['set-cookie'] ?? []) as string[];
    const sid = cookies.find((c) => c.startsWith('sid='));
    expect(sid).toBeDefined();
    expect(sid).toContain('HttpOnly');
  });

  it('CA-3: yo con sesión devuelve el usuario actual', async () => {
    const { agente } = await iniciarSesion();

    const r = await agente
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: YO });

    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.yo).toEqual({ usuario: USUARIO, rol: 'CLIENTE' });
  });

  it('CA-4: contraseña incorrecta devuelve UNAUTHENTICATED con mensaje genérico', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({
        query: LOGIN,
        variables: { usuario: USUARIO, contrasena: 'incorrecta' },
      });

    expect(r.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
    expect(r.body.errors[0].message).toBe(MENSAJE_LOGIN);
  });

  it('CA-5: usuario inexistente devuelve el mismo mensaje que CA-4', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({
        query: LOGIN,
        variables: { usuario: 'no_existe_xyz', contrasena: 'cualquiera' },
      });

    expect(r.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
    expect(r.body.errors[0].message).toBe(MENSAJE_LOGIN);
  });

  it('CA-6: logout invalida la sesión en el servidor', async () => {
    const { agente } = await iniciarSesion();

    const csrf = await agente.get('/api/csrf-token');
    const token = csrf.body.token as string;

    const salida = await agente
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .set('X-CSRF-Token', token)
      .send({ query: LOGOUT, _csrf: token });

    expect(salida.body.errors).toBeUndefined();
    expect(salida.body.data.logout).toBe(true);

    const despues = await agente
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: YO });

    expect(despues.body.data.yo).toBeNull();
  });
});