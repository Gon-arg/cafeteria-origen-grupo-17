import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as db from '../src/db';
import { USUARIOS_TEST } from '../src/sembrar';
import {
  anonimo,
  codigoError,
  crearSesion,
  graphql,
  prepararBase,
  productoPorNombre,
  type RolTest,
} from './helpers';

const YO = `query Yo { yo { usuario rol } }`;
const LOGIN = `mutation Login($usuario: String!, $contrasena: String!) {
  login(usuario: $usuario, contrasena: $contrasena) { usuario rol }
}`;
const CREAR_RESENA = `mutation CrearResena($texto: String!, $puntaje: Int!) {
  crearResena(texto: $texto, puntaje: $puntaje) { id autor }
}`;

beforeAll(async () => {
  await prepararBase();
});

afterAll(async () => {
  await db.pool.end();
});

describe('helpers.ts sobre GraphQL', () => {
  it('CA-1: prepararBase deja el catálogo y los usuarios BARISTA y CLIENTE de prueba', async () => {
    for (const u of [USUARIOS_TEST.barista, USUARIOS_TEST.cliente]) {
      const r = await graphql(anonimo(), LOGIN, { usuario: u.username, contrasena: u.password });
      expect(r.body.errors).toBeUndefined();
      expect(r.body.data.login.usuario).toBe(u.username);
    }
  });

  it('CA-2: anonimo() no tiene sesión', async () => {
    const r = await graphql(anonimo(), YO);
    expect(r.body.data.yo).toBeNull();
  });

  it.each<RolTest>(['admin', 'barista', 'mozo', 'cliente'])(
    'CA-3: crearSesion(%s) devuelve una sesión con ese rol',
    async (rol) => {
      const sesion = await crearSesion(rol);
      const r = await graphql(sesion, YO);
      expect(r.body.errors).toBeUndefined();
      expect(r.body.data.yo.rol).toBe(rol.toUpperCase());
    },
  );

  it('CA-4: la sesión trae el token CSRF y permite ejecutar una mutación', async () => {
    const sesion = await crearSesion('cliente');
    expect(sesion.token).toBeTruthy();
    const r = await graphql(sesion, CREAR_RESENA, { texto: 'Excelente café', puntaje: 5 });
    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.crearResena.id).toMatch(/^\d+$/);
    expect(r.body.data.crearResena.autor).toBeTruthy();
  });

  it('CA-5: codigoError devuelve extensions.code de la primera falla', async () => {
    const r = await graphql(anonimo(), CREAR_RESENA, { texto: 'hola', puntaje: 5 });
    expect(codigoError(r)).toBe('UNAUTHENTICATED');
    const ok = await graphql(anonimo(), YO);
    expect(codigoError(ok)).toBeUndefined();
  });

  it('CA-6: productoPorNombre encuentra el producto con su id y su precio', async () => {
    const p = await productoPorNombre('Muffin de chocolate');
    expect(p.nombre).toBe('Muffin de chocolate');
    expect(p.id).toMatch(/^\d+$/);
    expect(Number.isInteger(p.precio)).toBe(true);
    await expect(productoPorNombre('No existe')).rejects.toThrow(/catálogo/);
  });
});
