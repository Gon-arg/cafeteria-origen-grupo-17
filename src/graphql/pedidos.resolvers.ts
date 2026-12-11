import { GraphQLError } from 'graphql';
import { z } from 'zod';

import * as db from '../db';
import type { GraphQLContext } from './contexto';
import type { EstadoPedido, Resolvers } from './generated';
import type {
  ItemPedidoGraphQL,
  MesaGraphQL,
  PedidoGraphQL,
} from './loaders';
import { normalizarLimit } from './limites';
import { exigirRol } from './seguridad';

const ESTADOS_GRAPHQL = {
  abierto: 'PENDIENTE',
  preparando: 'EN_PREPARACION',
  listo: 'LISTO',
  entregado: 'ENTREGADO',
  cancelado: 'CANCELADO',
} as const;

const ESTADOS_DB = {
  PENDIENTE: 'abierto',
  EN_PREPARACION: 'preparando',
  LISTO: 'listo',
  ENTREGADO: 'entregado',
  CANCELADO: 'cancelado',
} as const;

const TRANSICIONES_ESTADO: Record<string, readonly string[]> = {
  abierto: ['preparando', 'cancelado'],
  preparando: ['listo'],
  listo: ['entregado'],
  entregado: [],
  cancelado: [],
};

export function puedeTransicionarEstado(
  estadoActual: string,
  nuevoEstado: string,
): boolean {
  return TRANSICIONES_ESTADO[estadoActual]?.includes(nuevoEstado) ?? false;
}

export const esquemaNuevoPedido = z.object({
  mesaId: z.number().int().positive().optional(),
  items: z
    .array(
      z.object({
        productoId: z.string().regex(/^[1-9]\d*$/),
        cantidad: z.number().int().min(1).max(20),
      }),
    )
    .min(1)
    .max(20),
});

function errorGraphQL(
  mensaje: string,
  codigo:
    | 'BAD_USER_INPUT'
    | 'NOT_FOUND'
    | 'UNAUTHENTICATED'
    | 'FORBIDDEN'
    | 'INTERNAL_SERVER_ERROR',
): GraphQLError {
  return new GraphQLError(mensaje, {
    extensions: { code: codigo },
  });
}

function exigirPersonal(contexto: GraphQLContext): void {
  const usuario = contexto.sesion?.usuario;

  if (!usuario) {
    throw errorGraphQL(
      'Debés iniciar sesión para realizar esta operación',
      'UNAUTHENTICATED',
    );
  }

  if (!['admin', 'barista', 'mozo'].includes(usuario.rol)) {
    throw errorGraphQL(
      'No tenés permisos para realizar esta operación',
      'FORBIDDEN',
    );
  }
}

function convertirId(id: string): number | null {
  if (!/^[1-9]\d*$/.test(id)) {
    return null;
  }

  const numero = Number(id);

  return Number.isSafeInteger(numero) ? numero : null;
}

function convertirEstado(estado: string): EstadoPedido {
  const estadoGraphQL = ESTADOS_GRAPHQL[estado as keyof typeof ESTADOS_GRAPHQL];
  return (estadoGraphQL ?? estado) as EstadoPedido;
}

export const pedidosResolvers = {
  Query: {
    // Público: conocer el id alcanza para seguir un pedido (funcionalidad 5).
    pedido: async (
      _parent: unknown,
      args: { id: string },
    ): Promise<PedidoGraphQL | null> => {
      const id = convertirId(args.id);

      if (id === null) {
        return null;
      }

      const { rows } = await db.query<PedidoGraphQL>(
        'SELECT * FROM pedidos WHERE id = $1',
        [id],
      );

      return rows[0] ?? null;
    },

    pedidos: async (
      _parent: unknown,
      args: { mesaId?: number | null; estado?: string | null; limit?: number | null },
      contexto: GraphQLContext,
    ): Promise<PedidoGraphQL[]> => {
      exigirPersonal(contexto);

      const limit = normalizarLimit(args.limit);

      const estadoDB = args.estado
        ? ESTADOS_DB[args.estado as keyof typeof ESTADOS_DB]
        : undefined;

      if (args.estado && !estadoDB) {
        throw errorGraphQL('Estado de pedido inválido', 'BAD_USER_INPUT');
      }

      const condiciones: string[] = [];
      const parametros: (number | string)[] = [];

      if (args.mesaId !== undefined && args.mesaId !== null) {
        parametros.push(args.mesaId);
        condiciones.push(`mesa_id = $${parametros.length}`);
      }

      if (estadoDB) {
        parametros.push(estadoDB);
        condiciones.push(`estado = $${parametros.length}`);
      }

      const where = condiciones.length
        ? `WHERE ${condiciones.join(' AND ')}`
        : '';

      parametros.push(limit);

      const { rows } = await db.query<PedidoGraphQL>(
        `SELECT *
         FROM pedidos
         ${where}
         ORDER BY creado_en DESC, id DESC
         LIMIT $${parametros.length}`,
        parametros,
      );

      return rows;
    },
  },

  Mutation: {
    crearPedido: async (
      _parent: unknown,
      args: {
        input: {
          mesaId?: number | null;
          items: { productoId: string; cantidad: number }[];
        };
      },
      contexto: GraphQLContext,
    ): Promise<PedidoGraphQL> => {
      const validacion = esquemaNuevoPedido.safeParse(args.input);

      if (!validacion.success) {
        throw errorGraphQL(
          'Los datos del pedido son inválidos. Cada pedido debe tener entre 1 y 20 artículos y cada cantidad debe estar entre 1 y 20.',
          'BAD_USER_INPUT',
        );
      }

      const input = validacion.data;
      const client = await db.pool.connect();

      try {
        await client.query('BEGIN');

        let numeroMesa: number | null = null;

        if (input.mesaId !== undefined) {
          const mesa = await client.query<MesaGraphQL>(
            'SELECT id, numero FROM mesas WHERE id = $1',
            [input.mesaId],
          );

          const mesaEncontrada = mesa.rows[0];

          if (!mesaEncontrada) {
            throw errorGraphQL(
              'La mesa indicada no existe',
              'BAD_USER_INPUT',
            );
          }

          numeroMesa = mesaEncontrada.numero;
        }

        const productos = await Promise.all(
          input.items.map(async (item) => {
            const producto = await contexto.loaders.productoPorId.load(
              Number(item.productoId),
            );

            if (!producto) {
              throw errorGraphQL(
                `El producto ${item.productoId} no existe`,
                'BAD_USER_INPUT',
              );
            }

            return {
              productoId: Number(item.productoId),
              cantidad: item.cantidad,
              precio: producto.precio,
            };
          }),
        );

        const total = productos.reduce(
          (acumulado, item) => acumulado + item.precio * item.cantidad,
          0,
        );

        const resultadoPedido = await client.query<PedidoGraphQL>(
          `INSERT INTO pedidos
             (mesa, mesa_id, cliente, estado, total)
           VALUES ($1, $2, NULL, 'abierto', $3)
           RETURNING *`,
          [
            numeroMesa === null ? null : String(numeroMesa),
            input.mesaId ?? null,
            total,
          ],
        );

        const pedido = resultadoPedido.rows[0];

        if (!pedido) {
          throw errorGraphQL(
            'No se pudo crear el pedido',
            'INTERNAL_SERVER_ERROR',
          );
        }

        for (const item of productos) {
          await client.query(
            `INSERT INTO pedido_items
               (pedido_id, producto_id, cantidad, precio_unitario)
             VALUES ($1, $2, $3, $4)`,
            [
              pedido.id,
              item.productoId,
              item.cantidad,
              item.precio,
            ],
          );
        }

        await client.query('COMMIT');

        return pedido;
      } catch (error) {
        await client.query('ROLLBACK');

        if (error instanceof GraphQLError) {
          throw error;
        }

        throw errorGraphQL(
          'No se pudo crear el pedido',
          'INTERNAL_SERVER_ERROR',
        );
      } finally {
        client.release();
      }
    },

    cambiarEstadoPedido: async (
      _parent: unknown,
      args: { id: string; estado: string },
      contexto: GraphQLContext,
    ): Promise<PedidoGraphQL> => {
      exigirRol(contexto, 'barista', 'admin');

      const id = convertirId(args.id);
      const nuevoEstado =
        ESTADOS_DB[args.estado as keyof typeof ESTADOS_DB];

      if (id === null || !nuevoEstado) {
        throw errorGraphQL(
          'El identificador o el estado son inválidos',
          'BAD_USER_INPUT',
        );
      }

      const { rows } = await db.query<PedidoGraphQL>(
        'SELECT * FROM pedidos WHERE id = $1',
        [id],
      );

      const pedido = rows[0];

      if (!pedido) {
        throw errorGraphQL('El pedido no existe', 'NOT_FOUND');
      }

      if (!puedeTransicionarEstado(pedido.estado, nuevoEstado)) {
        throw errorGraphQL(
          `No se puede cambiar el pedido de ${convertirEstado(pedido.estado)} a ${args.estado}`,
          'BAD_USER_INPUT',
        );
      }

      const resultado = await db.query<PedidoGraphQL>(
        `UPDATE pedidos
         SET estado = $1
         WHERE id = $2
         RETURNING *`,
        [nuevoEstado, id],
      );

      const actualizado = resultado.rows[0];

      if (!actualizado) {
        throw errorGraphQL(
          'No se pudo actualizar el pedido',
          'INTERNAL_SERVER_ERROR',
        );
      }

      return actualizado;
    },
  },

  Pedido: {
    mesa: async (
      pedido: PedidoGraphQL,
      _args: unknown,
      contexto: GraphQLContext,
    ): Promise<MesaGraphQL | null> => {
      if (pedido.mesa_id === null) {
        return null;
      }

      return contexto.loaders.mesaPorId.load(pedido.mesa_id);
    },

    estado: (pedido: PedidoGraphQL): EstadoPedido => convertirEstado(pedido.estado),

    items: (
      pedido: PedidoGraphQL,
      _args: unknown,
      contexto: GraphQLContext,
    ): Promise<ItemPedidoGraphQL[]> => {
      return contexto.loaders.itemsPorPedido.load(pedido.id);
    },

    total: (pedido: PedidoGraphQL): number => Number(pedido.total),

    creadoEn: (pedido: PedidoGraphQL): string => pedido.creado_en.toISOString(),
  },

  Mesa: {
    pedidos: (
      mesa: MesaGraphQL,
      args: { estado?: string | null },
      contexto: GraphQLContext,
    ): Promise<PedidoGraphQL[]> => {
      exigirPersonal(contexto);

      return contexto.loaders.pedidosPorMesa.load({
        mesaId: mesa.id,
        estado: args.estado ?? undefined,
      });
    },
  },

  ItemPedido: {
    producto: async (
      item: ItemPedidoGraphQL,
      _args: unknown,
      contexto: GraphQLContext,
    ) => {
      const producto = await contexto.loaders.productoPorId.load(
        item.producto_id,
      );

      if (!producto) {
        throw errorGraphQL(
          'El producto asociado al pedido no existe',
          'NOT_FOUND',
        );
      }

      return producto;
    },

    subtotal: (item: ItemPedidoGraphQL): number => {
      return Number(item.precio_unitario) * item.cantidad;
    },
  },
} satisfies Pick<
  Resolvers,
  'Query' | 'Mutation' | 'Pedido' | 'Mesa' | 'ItemPedido'
>;
