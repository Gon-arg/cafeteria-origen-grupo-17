import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import { inicializarBase } from '../src/inicializar';
import * as db from '../src/db';

type Rol = 'admin' | 'barista' | 'mozo' | 'cliente';
const CLAVE = 'Clave_Admin_2026!';

async function sesion(rol: Rol) {
  const username = `graphql_adm_${rol}`;
  const hash = await bcrypt.hash(CLAVE, 10);
  await db.query(
    `INSERT INTO usuarios (username, password, rol, nombre)
     VALUES ($1, $2, $3, 'Usuario Admin Test')
     ON CONFLICT (username)
     DO UPDATE SET password = EXCLUDED.password, rol = EXCLUDED.rol`,
    [username, hash, rol],
  );
  const agente = request.agent(app);
  const login = await agente.post('/api/auth/login').send({ username, password: CLAVE });
  if (login.status !== 200) throw new Error(`login ${rol} falló`);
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

const USUARIOS = `query Usuarios { usuarios { id usuario rol } }`;

beforeAll(async () => {
  await inicializarBase();
});

describe('Funcionalidad 9: usuarios', () => {
  it('CA-1: anónimo recibe UNAUTHENTICATED', async () => {
    const r = await request(app).post('/graphql').send({ query: USUARIOS });
    expect(r.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
  });

  it.each(['barista', 'mozo', 'cliente'] as const)(
    'CA-2: %s recibe FORBIDDEN',
    async (rol) => {
      const r = await gql(await sesion(rol), USUARIOS);
      expect(r.body.errors[0].extensions.code).toBe('FORBIDDEN');
    },
  );

  it('CA-3: admin lista usuarios con roles en mayúscula', async () => {
    const r = await gql(await sesion('admin'), USUARIOS);
    expect(r.body.errors).toBeUndefined();
    const lista = r.body.data.usuarios as { usuario: string; rol: string }[];
    expect(lista.length).toBeGreaterThan(0);
    expect(lista.find((u) => u.usuario === 'graphql_adm_admin')?.rol).toBe('ADMIN');
  });

  it('CA-4: el esquema no expone la contraseña', async () => {
    const r = await gql(
      await sesion('admin'),
      `query { usuarios { id usuario password } }`,
    );
    expect(r.body.errors).toBeDefined();
    expect(r.body.data).toBeUndefined();
  });
});
