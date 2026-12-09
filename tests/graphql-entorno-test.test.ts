import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import * as db from '../src/db';
import { extensionEntornoTest } from '../src/graphql/entorno-test';
import { resetearBase, USUARIOS_TEST } from '../src/sembrar';

// Vitest pone NODE_ENV=test solo. Si se corre otra cosa, que falle claro.
const gql = (query: string, variables?: Record<string, unknown>) =>
  request(app).post('/graphql').send({ query, variables });

const RESETEAR = `mutation Resetear { resetear }`;
const SEMBRAR = `mutation Sembrar { sembrar }`;
const LOGIN = `mutation Login($u: String!, $c: String!) {
  login(usuario: $u, contrasena: $c) { usuario rol }
}`;

const contar = async (tabla: string): Promise<number> =>
  (await db.query(`SELECT COUNT(*)::int AS n FROM ${tabla}`)).rows[0].n;

afterAll(async () => {
  await db.pool.end();
});

describe('Entorno de test: resetear y sembrar', () => {
  it('CA-1: el esquema de producción no expone resetear ni sembrar', () => {
    expect(extensionEntornoTest('production')).toBeNull();
    expect(extensionEntornoTest(undefined)).toBeNull();
    expect(extensionEntornoTest('development')).toBeNull();
    expect(extensionEntornoTest('test')).not.toBeNull();
  });

  it('CA-2: resetear vacía los datos y devuelve true', async () => {
    await gql(SEMBRAR);
    await db.query(`INSERT INTO pedidos (mesa, cliente) VALUES ('1', 'x')`);
    const r = await gql(RESETEAR);
    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.resetear).toBe(true);
    expect(await contar('pedidos')).toBe(0);
    expect(await contar('usuarios')).toBe(0);
  });

  it('CA-3: sembrar crea catálogo, 10 mesas y permite loguear a BARISTA y CLIENTE', async () => {
    await gql(RESETEAR);
    const s = await gql(SEMBRAR);
    expect(s.body.data.sembrar).toBe(true);
    expect(await contar('mesas')).toBe(10);
    expect(await contar('productos')).toBeGreaterThan(0);

    const b = USUARIOS_TEST.barista;
    const rb = await gql(LOGIN, { u: b.username, c: b.password });
    expect(rb.body.data.login).toEqual({ usuario: b.username, rol: 'BARISTA' });

    const c = USUARIOS_TEST.cliente;
    const rc = await gql(LOGIN, { u: c.username, c: c.password });
    expect(rc.body.data.login).toEqual({ usuario: c.username, rol: 'CLIENTE' });
  });

  it('CA-4: resetear y sembrar dos veces deja el mismo estado', async () => {
    await gql(RESETEAR);
    await gql(SEMBRAR);
    const antes = [await contar('usuarios'), await contar('productos'), await contar('mesas')];
    await gql(RESETEAR);
    await gql(SEMBRAR);
    const despues = [await contar('usuarios'), await contar('productos'), await contar('mesas')];
    expect(despues).toEqual(antes);
  });

  it('CA-5: el servicio se niega a resetear si NODE_ENV no es test', async () => {
    const original = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      await expect(resetearBase()).rejects.toThrow(/NODE_ENV=test/);
    } finally {
      process.env.NODE_ENV = original;
    }
  });
});
