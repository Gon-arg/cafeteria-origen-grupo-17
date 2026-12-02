import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import { inicializarBase } from '../src/inicializar';
import * as db from '../src/db';

type RolPrueba = 'admin' | 'barista' | 'mozo' | 'cliente';

const PASSWORD_PRUEBA = 'Clave_GraphQL_2026!';

async function crearSesionDePrueba(rol: RolPrueba) {
  const username = `graphql_${rol}`;

  const muestra = await db.query<{ password: string }>(
    "SELECT password FROM usuarios WHERE password LIKE '$2%' LIMIT 1",
  );

  const password = muestra.rows.length > 0
    ? await bcrypt.hash(PASSWORD_PRUEBA, 12)
    : PASSWORD_PRUEBA;

  await db.query(
    `INSERT INTO usuarios (username, password, rol, nombre)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (username)
     DO UPDATE SET password = EXCLUDED.password, rol = EXCLUDED.rol`,
    [username, password, rol, 'Usuario GraphQL'],
  );

  const agente = request.agent(app);

  const login = await agente.post('/api/auth/login').send({
    username,
    password: PASSWORD_PRUEBA,
  });

  if (login.status !== 200) {
    throw new Error(`No se pudo iniciar sesión con el rol ${rol}`);
  }

  const csrf = await agente.get('/api/csrf-token');

  if (csrf.status !== 200) {
    throw new Error(`No se pudo obtener el token CSRF para ${rol}`);
  }

  return {
    agente,
    token: csrf.body.token as string,
  };
}

async function graphqlAutenticado(
  sesion: Awaited<ReturnType<typeof crearSesionDePrueba>>,
  query: string,
  variables?: Record<string, unknown>,
) {
  return sesion.agente
    .post('/graphql')
    .set('X-CSRF-Token', sesion.token)
    .send({
      query,
      variables,
      _csrf: sesion.token,
    });
}

async function crearPedidoDePrueba(): Promise<string> {
  const resultado = await db.query<{ id: number }>(
    `INSERT INTO pedidos (mesa, cliente, estado, total)
     VALUES ('3', 'Cliente de prueba', 'abierto', 0)
     RETURNING id`,
  );

  if (resultado.rows.length === 0) {
    throw new Error('No se pudo crear el pedido de prueba');
  }

  return String(resultado.rows[0].id);
}

describe('GraphQL - Pedidos', () => {
  let productoId: number;

  async function crearPedidoConMesa(): Promise<string> {
    const creado = await request(app)
      .post('/graphql')
      .send({
        query: `
          mutation CrearPedido($input: NuevoPedidoInput!) {
            crearPedido(input: $input) { id }
          }
        `,
        variables: {
          input: {
            mesaId: 3,
            items: [{ productoId: String(productoId), cantidad: 1 }],
          },
        },
      });

    return creado.body.data.crearPedido.id as string;
  }

  beforeAll(async () => {
    await inicializarBase();

    const resultado = await db.query<{ id: number }>(
      `SELECT id FROM productos
       WHERE nombre = $1`,
      ['Espresso Pocillo Brasil'],
    );

    if (resultado.rows.length === 0) {
      throw new Error('No se encontró el producto de prueba');
    }

    productoId = resultado.rows[0].id;
  });

  it('crea un pedido y calcula su total', async () => {
    const respuesta = await request(app)
      .post('/graphql')
      .send({
        query: `
          mutation CrearPedido($input: NuevoPedidoInput!) {
            crearPedido(input: $input) {
              id
              estado
              total
              mesa {
                id
                numero
              }
              items {
                cantidad
                subtotal
                producto {
                  nombre
                }
              }
            }
          }
        `,
        variables: {
          input: {
            mesaId: 3,
            items: [{ productoId: String(productoId), cantidad: 2 }],
          },
        },
      });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.errors).toBeUndefined();

    expect(respuesta.body.data.crearPedido).toMatchObject({
      estado: 'PENDIENTE',
      total: 10040,
      mesa: {
        numero: 3,
      },
      items: [
        {
          cantidad: 2,
          subtotal: 10040,
          producto: {
            nombre: 'Espresso Pocillo Brasil',
          },
        },
      ],
    });
  });

  it('devuelve null cuando el pedido no existe', async () => {
    const sesion = await crearSesionDePrueba('admin');

    const respuesta = await graphqlAutenticado(
      sesion,
      `query { pedido(id: "999999") { id } }`,
    );

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.errors).toBeUndefined();
    expect(respuesta.body.data.pedido).toBeNull();
  });

  it('CA-7: un anónimo puede consultar un pedido por id', async () => {
    const pedidoId = await crearPedidoDePrueba();

    const respuesta = await request(app)
      .post('/graphql')
      .send({
        query: `query { pedido(id: "${pedidoId}") { id estado total } }`,
      });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.errors).toBeUndefined();
    expect(respuesta.body.data.pedido).toMatchObject({
      id: pedidoId,
      estado: 'PENDIENTE',
    });
  });

  it('CA-8: un anónimo ve la mesa del pedido sin sesión', async () => {
    const pedidoId = await crearPedidoConMesa();

    const respuesta = await request(app)
      .post('/graphql')
      .send({
        query: `query { pedido(id: "${pedidoId}") { mesa { numero } } }`,
      });

    expect(respuesta.body.errors).toBeUndefined();
    expect(respuesta.body.data.pedido.mesa.numero).toBe(3);
  });

  it('CA-9 (falla 30): un anónimo no puede listar los pedidos de la mesa', async () => {
    const pedidoId = await crearPedidoConMesa();

    const respuesta = await request(app)
      .post('/graphql')
      .send({
        query: `query { pedido(id: "${pedidoId}") { mesa { pedidos { id } } } }`,
      });

    expect(respuesta.body.errors).toBeDefined();
    expect(respuesta.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
  });

  it('CA-10 (falla 30): un CLIENTE no puede listar los pedidos de la mesa', async () => {
    const pedidoId = await crearPedidoConMesa();
    const sesion = await crearSesionDePrueba('cliente');

    const respuesta = await graphqlAutenticado(
      sesion,
      `query { pedido(id: "${pedidoId}") { mesa { pedidos { id } } } }`,
    );

    expect(respuesta.body.errors).toBeDefined();
    expect(respuesta.body.errors[0].extensions.code).toBe('FORBIDDEN');
  });

  it('rechaza cantidades superiores a 20', async () => {
    const respuesta = await request(app)
      .post('/graphql')
      .send({
        query: `
          mutation CrearPedido($input: NuevoPedidoInput!) {
            crearPedido(input: $input) {
              id
            }
          }
        `,
        variables: {
          input: {
            mesaId: 3,
            items: [{ productoId: String(productoId), cantidad: 21 }],
          },
        },
      });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.errors).toBeDefined();
    expect(respuesta.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
  });

  it('rechaza productos inexistentes', async () => {
    const respuesta = await request(app)
      .post('/graphql')
      .send({
        query: `
          mutation CrearPedido($input: NuevoPedidoInput!) {
            crearPedido(input: $input) {
              id
            }
          }
        `,
        variables: {
          input: {
            mesaId: 3,
            items: [{ productoId: '999999', cantidad: 1 }],
          },
        },
      });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.errors).toBeDefined();
    expect(respuesta.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
  });

  it('permite crear un pedido sin mesa asignada', async () => {
    const respuesta = await request(app)
      .post('/graphql')
      .send({
        query: `
          mutation CrearPedido($input: NuevoPedidoInput!) {
            crearPedido(input: $input) {
              id
              estado
              mesa {
                id
              }
            }
          }
        `,
        variables: {
          input: {
            items: [{ productoId: String(productoId), cantidad: 1 }],
          },
        },
      });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.errors).toBeUndefined();
    expect(respuesta.body.data.crearPedido.estado).toBe('PENDIENTE');
    expect(respuesta.body.data.crearPedido.mesa).toBeNull();
  });

  it('rechaza consultar la cola sin sesión', async () => {
    const respuesta = await request(app)
      .post('/graphql')
      .send({
        query: `query { pedidos { id } }`,
      });

    expect(respuesta.body.errors).toBeDefined();
    expect(respuesta.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
  });

  it.each(['admin', 'barista', 'mozo'] as const)(
    'permite que %s consulte la cola',
    async (rol) => {
      const sesion = await crearSesionDePrueba(rol);

      const respuesta = await graphqlAutenticado(
        sesion,
        `query { pedidos { id } }`,
      );

      expect(respuesta.status).toBe(200);
      expect(respuesta.body.errors).toBeUndefined();
      expect(Array.isArray(respuesta.body.data.pedidos)).toBe(true);
    },
  );

  it('rechaza que CLIENTE consulte la cola', async () => {
    const sesion = await crearSesionDePrueba('cliente');

    const respuesta = await graphqlAutenticado(
      sesion,
      `query { pedidos { id } }`,
    );

    expect(respuesta.body.errors).toBeDefined();
    expect(respuesta.body.errors[0].extensions.code).toBe('FORBIDDEN');
  });

  it.each(['admin', 'barista'] as const)(
    'permite que %s cambie el estado de un pedido',
    async (rol) => {
      const pedidoId = await crearPedidoDePrueba();
      const sesion = await crearSesionDePrueba(rol);

      const respuesta = await graphqlAutenticado(
        sesion,
        `
          mutation CambiarEstado($id: ID!, $estado: EstadoPedido!) {
            cambiarEstadoPedido(id: $id, estado: $estado) {
              id
              estado
            }
          }
        `,
        { id: pedidoId, estado: 'EN_PREPARACION' },
      );

      expect(respuesta.status).toBe(200);
      expect(respuesta.body.errors).toBeUndefined();
      expect(respuesta.body.data.cambiarEstadoPedido.estado).toBe('EN_PREPARACION');
    },
  );

  it('CA-6: rechaza que MOZO cambie el estado de un pedido con FORBIDDEN', async () => {
    const pedidoId = await crearPedidoDePrueba();
    const sesion = await crearSesionDePrueba('mozo');

    const respuesta = await graphqlAutenticado(
      sesion,
      `
        mutation {
          cambiarEstadoPedido(id: "${pedidoId}", estado: EN_PREPARACION) {
            id
            estado
          }
        }
      `,
    );

    expect(respuesta.body.errors).toBeDefined();
    expect(respuesta.body.errors[0].extensions.code).toBe('FORBIDDEN');
  });

  it('rechaza que CLIENTE cambie el estado de un pedido', async () => {
    const pedidoId = await crearPedidoDePrueba();
    const sesion = await crearSesionDePrueba('cliente');

    const respuesta = await graphqlAutenticado(
      sesion,
      `
        mutation {
          cambiarEstadoPedido(id: "${pedidoId}", estado: EN_PREPARACION) {
            id
            estado
          }
        }
      `,
    );

    expect(respuesta.body.errors).toBeDefined();
    expect(respuesta.body.errors[0].extensions.code).toBe('FORBIDDEN');
  });

  it('rechaza cambiar el estado sin sesión', async () => {
    const pedidoId = await crearPedidoDePrueba();

    const respuesta = await request(app)
      .post('/graphql')
      .send({
        query: `
          mutation {
            cambiarEstadoPedido(id: "${pedidoId}", estado: EN_PREPARACION) {
              id
            }
          }
        `,
      });

    expect(respuesta.body.errors).toBeDefined();
    expect(respuesta.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
  });

  it('rechaza una transición de estado no permitida', async () => {
    const pedidoId = await crearPedidoDePrueba();
    const sesion = await crearSesionDePrueba('barista');

    const respuesta = await graphqlAutenticado(
      sesion,
      `
        mutation {
          cambiarEstadoPedido(id: "${pedidoId}", estado: ENTREGADO) {
            id
            estado
          }
        }
      `,
    );

    expect(respuesta.body.errors).toBeDefined();
    expect(respuesta.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
  });
});