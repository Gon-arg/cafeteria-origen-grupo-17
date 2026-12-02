import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import { inicializarBase } from '../src/inicializar';
import * as db from '../src/db';

const CLAVE = 'Clave_Bloqueo_2026!';
const USUARIO_A = 'graphql_bloqueo_a';
const USUARIO_B = 'graphql_bloqueo_b';

const LOGIN = `
  mutation Login($usuario: String!, $contrasena: String!) {
    login(usuario: $usuario, contrasena: $contrasena) { usuario }
  }`;

async function crearUsuario(username: string): Promise<void> {
  const hash = await bcrypt.hash(CLAVE, 10);
  await db.query(
    `INSERT INTO usuarios (username, password, rol, nombre)
     VALUES ($1, $2, 'cliente', 'Usuario Bloqueo')
     ON CONFLICT (username)
     DO UPDATE SET password = EXCLUDED.password, rol = EXCLUDED.rol`,
    [username, hash],
  );
}

function intentarLogin(usuario: string, contrasena: string) {
  return request(app)
    .post('/graphql')
    .set('Content-Type', 'application/json')
    .send({ query: LOGIN, variables: { usuario, contrasena } });
}

async function fallarVeces(usuario: string, veces: number): Promise<void> {
  for (let i = 0; i < veces; i++) {
    await intentarLogin(usuario, 'incorrecta');
  }
}

beforeAll(async () => {
  await inicializarBase();
  await crearUsuario(USUARIO_A);
  await crearUsuario(USUARIO_B);
});

describe('Falla 26: límite de intentos de login en GraphQL', () => {
  it('CA-1: el sexto intento fallido devuelve TOO_MANY_REQUESTS', async () => {
    await fallarVeces(USUARIO_A, 5);

    const r = await intentarLogin(USUARIO_A, 'incorrecta');

    expect(r.body.errors[0].extensions.code).toBe('TOO_MANY_REQUESTS');
  });

  it('CA-2: durante el bloqueo, ni la contraseña correcta entra', async () => {
    await fallarVeces(USUARIO_B, 5);

    const r = await intentarLogin(USUARIO_B, CLAVE);

    expect(r.body.errors[0].extensions.code).toBe('TOO_MANY_REQUESTS');
  });
});

describe('Falla 26: límite de alias por operación', () => {
  const consultaConAlias = (cantidad: number) => {
    const campos = Array.from(
      { length: cantidad },
      (_, i) => `a${i}: __typename`,
    ).join(' ');
    return `query Alias { ${campos} }`;
  };

  it('CA-3: una operación con más de 10 alias es rechazada', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: consultaConAlias(11) });

    expect(r.body.errors[0].message).toContain('alias');
    expect(r.body.data).toBeUndefined();
  });

  it('CA-4: una operación con 10 alias sigue permitida', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: consultaConAlias(10) });

    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.a0).toBe('Query');
  });
});