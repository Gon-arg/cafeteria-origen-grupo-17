import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import { inicializarBase } from '../src/inicializar';
import * as db from '../src/db';

const USUARIO = 'graphql_resenas';
const CLAVE = 'Clave_Resenas_2026!';
const NOMBRE = 'Cliente Reseñas';
const MARCA = 'TEST-RESENAS-F7';

const LOGIN = `
  mutation Login($usuario: String!, $contrasena: String!) {
    login(usuario: $usuario, contrasena: $contrasena) { usuario rol }
  }`;
const RESENAS = `
  query Resenas { resenas { id autor texto puntaje creadaEn } }`;
const CREAR_RESENA = `
  mutation CrearResena($texto: String!, $puntaje: Int!) {
    crearResena(texto: $texto, puntaje: $puntaje) {
      id autor texto puntaje creadaEn
    }
  }`;

type Agente = ReturnType<typeof request.agent>;

beforeAll(async () => {
  await inicializarBase();
  const hash = await bcrypt.hash(CLAVE, 10);
  await db.query(
    `INSERT INTO usuarios (username, password, rol, nombre)
     VALUES ($1, $2, 'cliente', $3)
     ON CONFLICT (username)
     DO UPDATE SET password = EXCLUDED.password, rol = EXCLUDED.rol,
                   nombre = EXCLUDED.nombre`,
    [USUARIO, hash, NOMBRE],
  );
});

afterAll(async () => {
  await db.query('DELETE FROM comentarios WHERE texto LIKE $1', [`${MARCA}%`]);
});

async function iniciarSesion(): Promise<Agente> {
  const agente = request.agent(app);
  await agente
    .post('/graphql')
    .set('Content-Type', 'application/json')
    .send({ query: LOGIN, variables: { usuario: USUARIO, contrasena: CLAVE } });
  return agente;
}

/** Con sesión activa, todo POST a /graphql necesita el token anti-CSRF. */
async function crearConSesion(
  agente: Agente,
  variables: { texto: unknown; puntaje: unknown },
) {
  const csrf = await agente.get('/api/csrf-token');
  const token = csrf.body.token as string;

  return agente
    .post('/graphql')
    .set('Content-Type', 'application/json')
    .set('X-CSRF-Token', token)
    .send({ query: CREAR_RESENA, variables, _csrf: token });
}

describe('Funcionalidad 7: reseñas', () => {
  it('CA-1: resenas sin sesión devuelve la lista con sus campos', async () => {
    await db.query(
      `INSERT INTO comentarios (autor, texto, calificacion)
       VALUES ('Visitante', $1, 4)`,
      [`${MARCA} lista pública`],
    );

    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: RESENAS });

    expect(r.body.errors).toBeUndefined();
    const resenas = r.body.data.resenas as Array<Record<string, unknown>>;
    const mia = resenas.find((x) => x.texto === `${MARCA} lista pública`);
    expect(mia).toBeDefined();
    expect(mia).toMatchObject({ autor: 'Visitante', puntaje: 4 });
    expect(typeof mia?.id).toBe('string');
    expect(new Date(mia?.creadaEn as string).toISOString()).toBe(mia?.creadaEn);
  });

  it('CA-2: crearResena sin sesión devuelve UNAUTHENTICATED', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({
        query: CREAR_RESENA,
        variables: { texto: `${MARCA} sin sesión`, puntaje: 5 },
      });

    expect(r.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
    const { rows } = await db.query(
      'SELECT 1 FROM comentarios WHERE texto = $1',
      [`${MARCA} sin sesión`],
    );
    expect(rows).toHaveLength(0);
  });

  it('CA-3: con sesión crea la reseña y el autor sale del usuario logueado', async () => {
    const agente = await iniciarSesion();
    const r = await crearConSesion(agente, {
      texto: `${MARCA} muy buen café`,
      puntaje: 5,
    });

    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.crearResena).toMatchObject({
      autor: NOMBRE,
      texto: `${MARCA} muy buen café`,
      puntaje: 5,
    });
    expect(typeof r.body.data.crearResena.id).toBe('string');
    expect(typeof r.body.data.crearResena.creadaEn).toBe('string');
  });

  it('CA-4: rechaza texto vacío o solo espacios con BAD_USER_INPUT', async () => {
    const agente = await iniciarSesion();
    for (const texto of ['', '   ']) {
      const r = await crearConSesion(agente, { texto, puntaje: 3 });
      expect(r.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
    }
  });

  it('CA-5: rechaza 501 caracteres y acepta 500', async () => {
    const agente = await iniciarSesion();

    const largo = await crearConSesion(agente, {
      texto: MARCA + 'a'.repeat(501 - MARCA.length),
      puntaje: 3,
    });
    expect(largo.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');

    const justo = await crearConSesion(agente, {
      texto: MARCA + 'b'.repeat(500 - MARCA.length),
      puntaje: 3,
    });
    expect(justo.body.errors).toBeUndefined();
    expect(justo.body.data.crearResena.texto).toHaveLength(500);
  });

  it('CA-6: rechaza puntaje 0, 6 o no entero con BAD_USER_INPUT', async () => {
    const agente = await iniciarSesion();
    for (const puntaje of [0, 6, 4.5]) {
      const r = await crearConSesion(agente, {
        texto: `${MARCA} puntaje ${puntaje}`,
        puntaje,
      });
      expect(r.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
    }
  });

  it('CA-7: el texto con HTML se guarda y se devuelve tal cual', async () => {
    const agente = await iniciarSesion();
    const texto = `${MARCA} <script>alert(1)</script> <b>hola</b> & "ok"`;
    const r = await crearConSesion(agente, { texto, puntaje: 2 });

    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.crearResena.texto).toBe(texto);
    const { rows } = await db.query(
      'SELECT texto FROM comentarios WHERE texto = $1',
      [texto],
    );
    expect(rows).toHaveLength(1);
  });

  it('CA-8: el texto con SQL se guarda literal y la tabla sigue existiendo', async () => {
    const agente = await iniciarSesion();
    const texto = `${MARCA} '); DROP TABLE comentarios;--`;
    const r = await crearConSesion(agente, { texto, puntaje: 1 });

    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.crearResena.texto).toBe(texto);
    const { rows } = await db.query(
      'SELECT COUNT(*)::int AS n FROM comentarios WHERE texto = $1',
      [texto],
    );
    expect(rows[0].n).toBe(1);
  });

  it('CA-9: la reseña recién creada aparece primera en resenas', async () => {
    const agente = await iniciarSesion();
    const texto = `${MARCA} la más nueva`;
    const creada = await crearConSesion(agente, { texto, puntaje: 4 });
    expect(creada.body.errors).toBeUndefined();

    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: RESENAS });

    expect(r.body.data.resenas[0].texto).toBe(texto);
    expect(r.body.data.resenas[0].id).toBe(creada.body.data.crearResena.id);
  });
});