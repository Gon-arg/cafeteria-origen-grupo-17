import bcrypt from 'bcryptjs';
import * as db from './db';
import { inicializarBase } from './inicializar';
import type { Rol } from './tipos';

/**
 * Reseteo y siembra de la base para TESTS (unitarios y E2E).
 * Solo corre con NODE_ENV=test: nunca debe tocar una base real.
 */

interface UsuarioTest {
  username: string;
  password: string;
  rol: Rol;
  nombre: string;
}

// TODO(AUTH-13): confirmar con Celina las contraseñas definitivas.
// Se pueden pisar por entorno sin tocar el código.
export const USUARIOS_TEST: Record<'barista' | 'cliente', UsuarioTest> = {
  barista: {
    username: 'barista_test',
    password: process.env.TEST_PASSWORD_BARISTA || 'Barista-Test-2026!',
    rol: 'barista',
    nombre: 'Barista de prueba',
  },
  cliente: {
    username: 'cliente_test',
    password: process.env.TEST_PASSWORD_CLIENTE || 'Cliente-Test-2026!',
    rol: 'cliente',
    nombre: 'Cliente de prueba',
  },
};

function exigirEntornoTest(): void {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('Resetear/sembrar solo está permitido con NODE_ENV=test');
  }
}

/**
 * Vacía las tablas de datos. Las mesas se conservan.
 * Se usa DELETE y no TRUNCATE: el usuario de la app (origen_app) tiene
 * mínimos privilegios (falla 24) y no puede truncar ni reiniciar secuencias.
 * El orden respeta las claves foráneas.
 */
export async function resetearBase(): Promise<void> {
  exigirEntornoTest();
  for (const tabla of ['pedido_items', 'pedidos', 'comentarios', 'usuarios', 'productos']) {
    await db.query(`DELETE FROM ${tabla}`);
  }
}

/** Carga catálogo, usuarios base, mesas 1..10 y los usuarios BARISTA y CLIENTE de prueba. */
export async function sembrarBase(): Promise<void> {
  exigirEntornoTest();
  await inicializarBase();
  await db.query(
    `INSERT INTO mesas (numero)
     SELECT n FROM generate_series(1, 10) AS n
     ON CONFLICT (numero) DO NOTHING`
  );
  for (const u of Object.values(USUARIOS_TEST)) {
    const hash = await bcrypt.hash(u.password, 12);
    await db.query(
      `INSERT INTO usuarios (username, password, rol, nombre)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (username)
       DO UPDATE SET password = EXCLUDED.password, rol = EXCLUDED.rol, nombre = EXCLUDED.nombre`,
      [u.username, hash, u.rol, u.nombre]
    );
  }
}

export async function resetearYSembrar(): Promise<void> {
  await resetearBase();
  await sembrarBase();
}
