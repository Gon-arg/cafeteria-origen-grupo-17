import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import { inicializarBase } from '../src/inicializar';
import * as db from '../src/db';

type Rol = 'admin' | 'barista' | 'mozo' | 'cliente';
const CLAVE = 'Clave_Reporte_2026!';
const ORIGENES = ['Brasil', 'Colombia', 'Etiopía'];

const LOGIN = `
  mutation Login($usuario: String!, $contrasena: String!) {
    login(usuario: $usuario, contrasena: $contrasena) { usuario }
  }`;

const REPORTE = `
  query Reporte($desde: String, $hasta: String) {
    reportePorOrigen(desde: $desde, hasta: $hasta) {
      origen
      unidades
      facturado
    }
  }`;

const CREAR_PEDIDO = `
  mutation CrearPedido($input: NuevoPedidoInput!) {
    crearPedido(input: $input) { id total }
  }`;

interface FilaReporte {
  origen: string;
  unidades: number;
  facturado: number;
}

async function sesion(rol: Rol) {
  const username = `graphql_rep_${rol}`;
  const hash = await bcrypt.hash(CLAVE, 10);
  await db.query(
    `INSERT INTO usuarios (username, password, rol, nombre)
     VALUES ($1, $2, $3, 'Usuario Reporte Test')
     ON CONFLICT (username)
     DO UPDATE SET password = EXCLUDED.password, rol = EXCLUDED.rol`,
    [username, hash, rol],
  );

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

function filaDe(respuesta: { body: { data: { reportePorOrigen: FilaReporte[] } } }, origen: string): FilaReporte {
  return (
    respuesta.body.data.reportePorOrigen.find((f) => f.origen === origen) ?? {
      origen,
      unidades: 0,
      facturado: 0,
    }
  );
}

beforeAll(async () => {
  await inicializarBase();
});

describe('Funcionalidad 9: reportePorOrigen', () => {
  it('CA-1: anónimo recibe UNAUTHENTICATED', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: REPORTE });

    expect(r.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
  });

  it.each(['barista', 'mozo', 'cliente'] as const)(
    'CA-2: %s recibe FORBIDDEN',
    async (rol) => {
      const r = await gql(await sesion(rol), REPORTE);
      expect(r.body.errors[0].extensions.code).toBe('FORBIDDEN');
    },
  );

  it('CA-3: admin recibe filas con origen válido y números enteros', async () => {
    const r = await gql(await sesion('admin'), REPORTE);

    expect(r.body.errors).toBeUndefined();
    const filas = r.body.data.reportePorOrigen as FilaReporte[];
    for (const fila of filas) {
      expect(ORIGENES).toContain(fila.origen);
      expect(Number.isInteger(fila.unidades)).toBe(true);
      expect(Number.isInteger(fila.facturado)).toBe(true);
    }
  });

  it('CA-4: un pedido nuevo suma unidades y facturación a su origen', async () => {
    const admin = await sesion('admin');

    const producto = await db.query<{ id: number }>(
      `SELECT id FROM productos
        WHERE variedad = 'Colombia' AND activo = TRUE
        ORDER BY id LIMIT 1`,
    );
    const productoId = String(producto.rows[0].id);

    const antes = filaDe(await gql(admin, REPORTE), 'Colombia');

    const pedido = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({
        query: CREAR_PEDIDO,
        variables: { input: { items: [{ productoId, cantidad: 2 }] } },
      });
    expect(pedido.body.errors).toBeUndefined();
    const total = pedido.body.data.crearPedido.total as number;

    const despues = filaDe(await gql(admin, REPORTE), 'Colombia');

    // Otros tests pueden crear pedidos a la vez: se pide "al menos".
    expect(despues.unidades - antes.unidades).toBeGreaterThanOrEqual(2);
    expect(despues.facturado - antes.facturado).toBeGreaterThanOrEqual(total);
  });

  it('CA-5: un rango de fechas futuro devuelve una lista vacía', async () => {
    const r = await gql(await sesion('admin'), REPORTE, {
      desde: '2999-01-01',
      hasta: '2999-12-31',
    });

    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.reportePorOrigen).toEqual([]);
  });

  it.each([
    { desde: 'no-es-fecha' },
    { desde: '2026-13-45' },
    { hasta: "2026-01-01'; DROP TABLE pedidos; --" },
    { desde: '2026-12-31', hasta: '2026-01-01' },
  ])('CA-6: fechas inválidas devuelven BAD_USER_INPUT (%j)', async (variables) => {
    const r = await gql(await sesion('admin'), REPORTE, variables);

    expect(r.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
  });

  it('CA-7: tras un intento de inyección la tabla pedidos sigue existiendo', async () => {
    await gql(await sesion('admin'), REPORTE, {
      desde: "2026-01-01'; DROP TABLE pedidos; --",
    });

    const r = await db.query<{ total: string }>(
      'SELECT COUNT(*) AS total FROM pedidos',
    );
    expect(Number(r.rows[0].total)).toBeGreaterThanOrEqual(0);
  });
});