import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import { inicializarBase } from '../src/inicializar';
import * as db from '../src/db';

type Rol = 'admin' | 'barista' | 'mozo' | 'cliente';
const CLAVE = 'Clave_Conexion_2026!';

const LOGIN = `
  mutation Login($usuario: String!, $contrasena: String!) {
    login(usuario: $usuario, contrasena: $contrasena) { usuario }
  }`;

const PROBAR = `
  mutation ProbarConexion($host: String!) {
    probarConexion(host: $host)
  }`;

async function sesion(rol: Rol) {
  const username = `graphql_con_${rol}`;
  const hash = await bcrypt.hash(CLAVE, 10);
  await db.query(
    `INSERT INTO usuarios (username, password, rol, nombre)
     VALUES ($1, $2, $3, 'Usuario Conexion Test')
     ON CONFLICT (username)
     DO UPDATE SET password = EXCLUDED.password, rol = EXCLUDED.rol`,
    [username, hash, rol],
  );

  const agente = request.agent(app);
  const login = await agente
    .post('/graphql')
    .set('Content-Type', 'application/json')
    .send({ query: LOGIN, variables: { usuario: username, contrasena: CLAVE } });

  if (login.body.errors || !login.body.data?.login) {
    throw new Error(`login ${rol} falló: ${JSON.stringify(login.body)}`);
  }

  const csrf = await agente.get('/api/csrf-token');
  return { agente, token: csrf.body.token as string };
}

async function gql(
  s: Awaited<ReturnType<typeof sesion>>,
  query: string,
  variables?: Record<string, unknown>,
) {
  return s.agente
    .post('/graphql')
    .set('X-CSRF-Token', s.token)
    .send({ query, variables, _csrf: s.token });
}

beforeAll(async () => {
  await inicializarBase();
});

describe('Funcionalidad 9: probarConexion', () => {
  it('CA-1: anónimo recibe UNAUTHENTICATED', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: PROBAR, variables: { host: '127.0.0.1' } });

    expect(r.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
  });

  it.each(['barista', 'mozo', 'cliente'] as const)(
    'CA-2: %s recibe FORBIDDEN',
    async (rol) => {
      const r = await gql(await sesion(rol), PROBAR, { host: '127.0.0.1' });
      expect(r.body.errors[0].extensions.code).toBe('FORBIDDEN');
    },
  );

  it(
    'CA-3: admin con un host permitido recibe un booleano',
    async () => {
      const r = await gql(await sesion('admin'), PROBAR, { host: '127.0.0.1' });

      expect(r.body.errors).toBeUndefined();
      expect(typeof r.body.data.probarConexion).toBe('boolean');
    },
    20000,
  );

  it('CA-4: un host con comandos encadenados no se ejecuta', async () => {
    const marca = path.join(os.tmpdir(), `marca_graphql_${Date.now()}`);

    const r = await gql(await sesion('admin'), PROBAR, {
      host: `127.0.0.1; touch ${marca}`,
    });

    expect(r.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
    expect(fs.existsSync(marca)).toBe(false);
  });

  it.each(['example.com', '10.0.0.1', 'google.com.evil.com'])(
    'CA-5: el host %s no está en la lista blanca',
    async (host) => {
      const r = await gql(await sesion('admin'), PROBAR, { host });
      expect(r.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
    },
  );

  it('CA-6: un host que empieza con "-" no se toma como opción de ping', async () => {
    const r = await gql(await sesion('admin'), PROBAR, { host: '-f' });
    expect(r.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
  });

  it.each(['', 'a'.repeat(300)])(
    'CA-7: un host vacío o demasiado largo es inválido (%#)',
    async (host) => {
      const r = await gql(await sesion('admin'), PROBAR, { host });
      expect(r.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
    },
  );
});
