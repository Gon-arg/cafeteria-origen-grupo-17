import './node-test-bootstrap';
import { before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import * as db from '../src/db';
import {
  anonimo,
  CLAVE_TEST,
  codigoError,
  crearSesion,
  graphql,
  prepararBase,
} from './helpers';

const LOGIN = 'mutation Login($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { usuario rol } }';
const YO = 'query Yo { yo { usuario rol } }';
const LOGOUT = 'mutation Logout { logout }';

async function guardarUsuario(usuario: string, rol: string): Promise<void> {
  const password = await bcrypt.hash(CLAVE_TEST, 4);
  await db.query(
    `INSERT INTO usuarios (username, password, rol, nombre)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (username)
     DO UPDATE SET password = EXCLUDED.password, rol = EXCLUDED.rol`,
    [usuario, password, rol, 'Usuario funcional'],
  );
}

before(async () => {
  await prepararBase();
});

describe('Autenticación GraphQL', () => {
  test('login válido devuelve la sesión', async () => {
    const sesion = await crearSesion('admin');
    const yo = await graphql(sesion, YO);

    assert.equal(codigoError(yo), undefined);
    assert.equal(yo.body.data.yo.usuario, 'graphql_admin');
    assert.equal(yo.body.data.yo.rol, 'ADMIN');
  });

  test('yo devuelve el usuario de la sesión', async () => {
    const sesion = await crearSesion('barista');
    const respuesta = await graphql(sesion, YO);

    assert.equal(codigoError(respuesta), undefined);
    assert.deepEqual(respuesta.body.data.yo, {
      usuario: 'graphql_barista',
      rol: 'BARISTA',
    });
  });

  test('una contraseña incorrecta devuelve UNAUTHENTICATED', async () => {
    await guardarUsuario('func_mal', 'barista');
    const respuesta = await graphql(anonimo(), LOGIN, {
      usuario: 'func_mal',
      contrasena: 'contraseña-equivocada',
    });

    assert.equal(codigoError(respuesta), 'UNAUTHENTICATED');
  });

  test('un usuario inexistente devuelve UNAUTHENTICATED', async () => {
    const respuesta = await graphql(anonimo(), LOGIN, {
      usuario: 'usuario-fantasma',
      contrasena: 'loquesea',
    });

    assert.equal(codigoError(respuesta), 'UNAUTHENTICATED');
  });

  test('yo devuelve null sin sesión', async () => {
    const respuesta = await graphql(anonimo(), YO);

    assert.equal(codigoError(respuesta), undefined);
    assert.equal(respuesta.body.data.yo, null);
  });

  test('logout invalida la sesión del servidor', async () => {
    const sesion = await crearSesion('mozo');
    const salida = await graphql(sesion, LOGOUT);

    assert.equal(codigoError(salida), undefined);
    assert.equal(salida.body.data.logout, true);

    const despues = await sesion.agente.post('/graphql').send({ query: YO });
    assert.equal(codigoError(despues), undefined);
    assert.equal(despues.body.data.yo, null);
  });
});
