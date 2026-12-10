import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import * as db from '../src/db';
import { resetearYSembrar } from '../src/sembrar';

export { app };

/**
 * Helpers de test sobre GraphQL (Vitest o cualquier runner).
 * Iniciar sesión usa la mutación `login`; el token CSRF sale de
 * /api/csrf-token, que se conserva. No cierran el pool: lo hace cada runner.
 *
 * Los helpers REST viejos viven en helpers-rest.ts hasta migrar esos tests.
 */

export type Agente = ReturnType<typeof request.agent>;
export type RolTest = 'admin' | 'barista' | 'mozo' | 'cliente';

export interface Sesion {
  agente: Agente;
  /** Token CSRF de la sesión; null si es anónima. */
  token: string | null;
  usuario: string | null;
}

export const CLAVE_TEST = 'Clave_Helpers_2026!';

const LOGIN = `mutation Login($usuario: String!, $contrasena: String!) {
  login(usuario: $usuario, contrasena: $contrasena) { usuario rol }
}`;

const PRODUCTOS = `query Productos($texto: String) {
  productos(filtro: { texto: $texto }, limit: 100) { id nombre precio }
}`;

/** Resetea y siembra la base (solo NODE_ENV=test). */
export async function prepararBase(): Promise<void> {
  await resetearYSembrar();
}

/** Sesión sin login. */
export function anonimo(): Sesion {
  return { agente: request.agent(app), token: null, usuario: null };
}

/** Ejecuta una operación GraphQL con la cookie y el token CSRF de la sesión. */
export function graphql(
  sesion: Sesion,
  query: string,
  variables?: Record<string, unknown>,
): request.Test {
  const peticion = sesion.agente.post('/graphql');
  if (sesion.token) peticion.set('X-CSRF-Token', sesion.token);
  return peticion.send({
    query,
    variables,
    ...(sesion.token ? { _csrf: sesion.token } : {}),
  });
}

/**
 * Crea (o actualiza) el usuario `graphql_<rol>` con una clave conocida e
 * inicia sesión con la mutación `login`. No provoca logins fallidos.
 */
export async function crearSesion(rol: RolTest): Promise<Sesion> {
  const usuario = `graphql_${rol}`;
  const hash = await bcrypt.hash(CLAVE_TEST, 4);
  await db.query(
    `INSERT INTO usuarios (username, password, rol, nombre)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (username)
     DO UPDATE SET password = EXCLUDED.password, rol = EXCLUDED.rol`,
    [usuario, hash, rol, 'Usuario de prueba'],
  );

  const sesion: Sesion = { agente: request.agent(app), token: null, usuario };
  const login = await graphql(sesion, LOGIN, { usuario, contrasena: CLAVE_TEST });
  if (login.body.errors) {
    throw new Error(`No se pudo iniciar sesión como ${rol}: ${login.body.errors[0].message}`);
  }

  const csrf = await sesion.agente.get('/api/csrf-token');
  if (csrf.status !== 200) throw new Error(`No se pudo obtener el token CSRF para ${rol}`);
  sesion.token = csrf.body.token as string;
  return sesion;
}

/** extensions.code del primer error de la respuesta, o undefined si no hay. */
export function codigoError(res: request.Response): string | undefined {
  return res.body?.errors?.[0]?.extensions?.code;
}

export interface ProductoPrueba {
  id: string;
  nombre: string;
  precio: number;
}

/** Busca un producto por nombre exacto (sin depender de ids concretos). */
export async function productoPorNombre(nombre: string): Promise<ProductoPrueba> {
  const res = await graphql(anonimo(), PRODUCTOS, { texto: nombre });
  const lista: ProductoPrueba[] = res.body.data?.productos ?? [];
  const encontrado = lista.find((p) => p.nombre === nombre);
  if (!encontrado) throw new Error(`El producto "${nombre}" no está en el catálogo`);
  return encontrado;
}

/** Set-Cookie crudo de una respuesta (para revisar las banderas de la cookie). */
export function cookieCruda(res: request.Response): string {
  const setCookie = res.headers['set-cookie'] as unknown as string[] | undefined;
  return setCookie?.[0] ?? '';
}
