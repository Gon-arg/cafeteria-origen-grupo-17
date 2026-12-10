import './node-test-bootstrap';
import { before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import * as db from '../src/db';
import { anonimo, CLAVE_TEST, codigoError, graphql, prepararBase } from './helpers';

const LOGIN = 'mutation Login($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { usuario rol } }';
const USUARIO = 'sec_brute';

async function crearUsuario(): Promise<void> {
  const password = await bcrypt.hash(CLAVE_TEST, 4);
  await db.query(
    `INSERT INTO usuarios (username, password, rol, nombre)
     VALUES ($1, $2, 'barista', 'Usuario fuerza bruta')
     ON CONFLICT (username)
     DO UPDATE SET password = EXCLUDED.password, rol = EXCLUDED.rol`,
    [USUARIO, password],
  );
}

before(async () => {
  await prepararBase();
  await crearUsuario();
});

describe('Seguridad GraphQL · Fuerza bruta', () => {
  test('el login limita los intentos fallidos repetidos', async () => {
    let codigo: string | undefined;

    for (let intento = 0; intento < 10; intento++) {
      const respuesta = await graphql(anonimo(), LOGIN, {
        usuario: USUARIO,
        contrasena: `intento-fallido-${intento}`,
      });
      codigo = codigoError(respuesta);
      if (codigo === 'TOO_MANY_REQUESTS') break;
    }

    assert.equal(codigo, 'TOO_MANY_REQUESTS');
  });

  test('la contraseña correcta funciona o sigue limitada durante el bloqueo', async () => {
    const respuesta = await graphql(anonimo(), LOGIN, {
      usuario: USUARIO,
      contrasena: CLAVE_TEST,
    });
    const codigo = codigoError(respuesta);

    assert.ok(codigo === undefined || codigo === 'TOO_MANY_REQUESTS');
  });
});
