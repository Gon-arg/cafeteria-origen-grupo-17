import './node-test-bootstrap';
import { before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import * as db from '../src/db';
import { anonimo, CLAVE_TEST, codigoError, graphql, prepararBase } from './helpers';

const LOGIN = 'mutation Login($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { usuario rol } }';
const YO = 'query Yo { yo { usuario rol } }';

async function crearUsuario(usuario: string): Promise<void> {
  const password = await bcrypt.hash(CLAVE_TEST, 4);
  await db.query(
    `INSERT INTO usuarios (username, password, rol, nombre)
     VALUES ($1, $2, 'barista', 'Usuario seguridad login')
     ON CONFLICT (username)
     DO UPDATE SET password = EXCLUDED.password, rol = EXCLUDED.rol`,
    [usuario, password],
  );
}

before(async () => {
  await prepararBase();
});

describe('Seguridad GraphQL · Login', () => {
  test('los mensajes de login son genéricos y no permiten enumerar usuarios', async () => {
    await crearUsuario('sec_enum');

    const inexistente = await graphql(anonimo(), LOGIN, {
      usuario: 'usuario-que-no-existe-xyz',
      contrasena: 'x',
    });
    const incorrecta = await graphql(anonimo(), LOGIN, {
      usuario: 'sec_enum',
      contrasena: 'contraseña-equivocada',
    });

    assert.equal(codigoError(inexistente), 'UNAUTHENTICATED');
    assert.equal(codigoError(incorrecta), 'UNAUTHENTICATED');
    assert.equal(inexistente.body.errors[0].message, incorrecta.body.errors[0].message);
  });

  test('el login rechaza un payload SQL y no crea una sesión', async () => {
    const sesion = anonimo();
    const respuesta = await graphql(sesion, LOGIN, {
      usuario: "' OR 1=1 --",
      contrasena: 'cualquiera',
    });

    assert.equal(codigoError(respuesta), 'UNAUTHENTICATED');
    const yo = await graphql(sesion, YO);
    assert.equal(yo.body.data.yo, null);
  });

  test('el login rechaza el payload que comenta la contraseña', async () => {
    const respuesta = await graphql(anonimo(), LOGIN, {
      usuario: "admin'--",
      contrasena: 'cualquiera',
    });

    assert.equal(codigoError(respuesta), 'UNAUTHENTICATED');
  });
});
