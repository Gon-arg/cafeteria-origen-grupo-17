import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Pool, type QueryResult, type QueryResultRow } from 'pg';
import config from './config';

/** Conexión usada por las transacciones (BEGIN / COMMIT / ROLLBACK). */
export interface Cliente {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  query<T extends QueryResultRow = any>(text: string, params?: unknown[]): Promise<QueryResult<T>>;
  release(): void;
}

/** Lo mínimo del pool que usa la aplicación (lo cumplen pg y la base en memoria). */
export interface PoolBase {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  query<T extends QueryResultRow = any>(text: string, params?: unknown[]): Promise<QueryResult<T>>;
  connect(): Promise<Cliente>;
  end(): Promise<void>;
}

function crearPoolPg(): PoolBase {
  const pg = new Pool({
    host: config.db.host,
    port: config.db.port,
    database: config.db.database,
    user: config.db.user,
    password: config.db.password,
    max: 10,
    idleTimeoutMillis: 30000,
  });

  pg.on('error', (err) => {
    console.error('[db] error inesperado en el pool:', err.message);
  });

  return pg;
}

/**
 * Base PostgreSQL en memoria (PGlite) para `npm test`, sin Docker.
 * Solo se usa con DB_EN_MEMORIA=1: la aplicación real siempre usa pg.
 * Es una única conexión: las consultas se atienden de a una, y `connect()`
 * devuelve esa misma conexión. Alcanza para los tests; no es para producción.
 */
function crearPoolMemoria(): PoolBase {
  const esquema = path.join(__dirname, '..', 'docker', 'initdb', '01-esquema.sql');

  const lista = (async () => {
    const { PGlite } = await import('@electric-sql/pglite');
    // pg devuelve int8 y NUMERIC como texto; se imita para no cambiar resultados.
    const base = new PGlite(undefined, { parsers: { 20: (v: string) => v, 1700: (v: string) => v } });
    // Una sentencia por vez (el esquema no tiene ';' dentro de textos).
    const sentencias = readFileSync(esquema, 'utf8')
      .replace(/--.*$/gm, '')
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const sentencia of sentencias) await base.query(sentencia);
    return base;
  })();

  const consultar = async <T extends QueryResultRow>(
    text: string,
    params: unknown[] = [],
  ): Promise<QueryResult<T>> => {
    const base = await lista;
    const r = await base.query<T>(text, params);
    return {
      rows: r.rows,
      rowCount: r.affectedRows ?? r.rows.length,
      command: text.trim().split(/\s+/)[0].toUpperCase(),
      oid: 0,
      fields: [],
    };
  };

  return {
    query: consultar,
    connect: async () => ({ query: consultar, release: () => undefined }),
    end: async () => {
      const base = await lista;
      await base.close();
    },
  };
}

export const pool: PoolBase =
  process.env.DB_EN_MEMORIA === '1' ? crearPoolMemoria() : crearPoolPg();

/**
 * Ejecuta una consulta y devuelve el resultado de `pg`.
 * @param text   Consulta SQL (preferiblemente parametrizada: $1, $2, ...)
 * @param params Valores de los parámetros
 *
 * El tipo `T` describe la forma de cada fila: `db.query<Producto>(...)`.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function query<T extends QueryResultRow = any>(
  text: string,
  params: unknown[] = []
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params);
}
