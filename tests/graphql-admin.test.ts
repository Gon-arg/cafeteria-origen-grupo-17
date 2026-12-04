import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import { inicializarBase } from '../src/inicializar';
import * as db from '../src/db';

type Rol = 'admin' | 'barista' | 'mozo' | 'cliente';
const CLAVE = 'Clave_Admin_2026!';

const LOGIN = `
  mutation Login($usuario: String!, $contrasena: String!) {
    login(usuario: $usuario, contrasena: $contrasena) { usuario }
  }`;

async function crearUsuario(username: string, rol: Rol): Promise<void> {
  const hash = await bcrypt.hash(CLAVE, 10);
  await db.query(
    `INSERT INTO usuarios (username, password, rol, nombre)
     VALUES ($1, $2, $3, 'Usuario Admin Test')
     ON CONFLICT (username)
     DO UPDATE SET password = EXCLUDED.password, rol = EXCLUDED.rol`,
    [username, hash, rol],
  );
}

/** Inicia sesión por GraphQL: el límite REST contaba cada login exitoso. */
async function sesion(rol: Rol) {
  const username = `graphql_adm_${rol}`;
  await crearUsuario(username, rol);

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

async function idDe(username: string): Promise<string> {
  const r = await db.query<{ id: number }>(
    'SELECT id FROM usuarios WHERE username = $1',
    [username],
  );
  return String(r.rows[0]?.id);
}

async function rolDe(username: string): Promise<string | undefined> {
  const r = await db.query<{ rol: string }>(
    'SELECT rol FROM usuarios WHERE username = $1',
    [username],
  );
  return r.rows[0]?.rol;
}

/** Usuario descartable: sobre él se prueban los cambios de rol. */
const OBJETIVO = 'graphql_adm_objetivo';

async function crearObjetivo(): Promise<string> {
  await crearUsuario(OBJETIVO, 'cliente');
  return idDe(OBJETIVO);
}

const USUARIOS = `query Usuarios { usuarios { id usuario rol } }`;

const CAMBIAR_ROL = `
  mutation CambiarRol($usuarioId: ID!, $rol: Rol!) {
    cambiarRol(usuarioId: $usuarioId, rol: $rol) { id usuario rol }
  }`;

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

describe('Funcionalidad 9: cambiarRol', () => {
  it('CA-5: anónimo recibe UNAUTHENTICATED', async () => {
    const r = await request(app)
      .post('/graphql')
      .send({ query: CAMBIAR_ROL, variables: { usuarioId: '1', rol: 'MOZO' } });
    expect(r.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
  });

  it.each(['barista', 'mozo', 'cliente'] as const)(
    'CA-6: %s recibe FORBIDDEN',
    async (rol) => {
      const objetivo = await crearObjetivo();
      const r = await gql(await sesion(rol), CAMBIAR_ROL, {
        usuarioId: objetivo,
        rol: 'MOZO',
      });
      expect(r.body.errors[0].extensions.code).toBe('FORBIDDEN');
      expect(await rolDe(OBJETIVO)).toBe('cliente');
    },
  );

  it('CA-7: admin cambia el rol de otro usuario', async () => {
    const objetivo = await crearObjetivo();
    const r = await gql(await sesion('admin'), CAMBIAR_ROL, {
      usuarioId: objetivo,
      rol: 'MOZO',
    });
    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.cambiarRol).toMatchObject({
      usuario: OBJETIVO,
      rol: 'MOZO',
    });
    expect(await rolDe(OBJETIVO)).toBe('mozo');
  });

  it('CA-8: admin no puede cambiarse su propio rol (FORBIDDEN)', async () => {
    const s = await sesion('admin');
    const propio = await idDe('graphql_adm_admin');
    const r = await gql(s, CAMBIAR_ROL, { usuarioId: propio, rol: 'CLIENTE' });
    expect(r.body.errors[0].extensions.code).toBe('FORBIDDEN');
    expect(await rolDe('graphql_adm_admin')).toBe('admin');
  });

  it('CA-9: id inválido devuelve BAD_USER_INPUT', async () => {
    const r = await gql(await sesion('admin'), CAMBIAR_ROL, {
      usuarioId: 'abc; DROP TABLE usuarios',
      rol: 'MOZO',
    });
    expect(r.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
  });

  it('CA-10: usuario inexistente devuelve NOT_FOUND', async () => {
    const r = await gql(await sesion('admin'), CAMBIAR_ROL, {
      usuarioId: '999999',
      rol: 'MOZO',
    });
    expect(r.body.errors[0].extensions.code).toBe('NOT_FOUND');
  });
});