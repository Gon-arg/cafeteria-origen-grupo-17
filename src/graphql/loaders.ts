import DataLoader from 'dataloader';

import * as db from '../db';
import { calcularPrecio } from '../catalogo';
import type {
  Pedido,
  Producto,
  ProductoConPrecio,
} from '../tipos';

export interface MesaGraphQL {
  id: number;
  numero: number;
}

export interface PedidoGraphQL extends Pedido {
  mesa_id: number | null;
}

export interface ItemPedidoGraphQL {
  id: number;
  pedido_id: number;
  producto_id: number;
  cantidad: number;
  precio_unitario: number | string;
}

interface FiltroPedidosMesa {
  mesaId: number;
  estado?: string;
}

const ESTADOS_DB: Record<string, string> = {
  PENDIENTE: 'abierto',
  EN_PREPARACION: 'preparando',
  LISTO: 'listo',
  ENTREGADO: 'entregado',
  CANCELADO: 'cancelado',
};

export function crearLoaders() {
  const productoPorId = new DataLoader<number, ProductoConPrecio | null>(
    async (ids) => {
      const { rows } = await db.query<Producto>(
        'SELECT * FROM productos WHERE id = ANY($1::int[])',
        [Array.from(ids)],
      );

      const productos = new Map(
        rows.map((producto) => [
          producto.id,
          {
            ...producto,
            precio: calcularPrecio(producto),
          },
        ]),
      );

      return ids.map((id) => productos.get(id) ?? null);
    },
  );

  const mesaPorId = new DataLoader<number, MesaGraphQL | null>(
    async (ids) => {
      const { rows } = await db.query<MesaGraphQL>(
        'SELECT id, numero FROM mesas WHERE id = ANY($1::int[])',
        [Array.from(ids)],
      );

      const mesas = new Map(rows.map((mesa) => [mesa.id, mesa]));

      return ids.map((id) => mesas.get(id) ?? null);
    },
  );

  const itemsPorPedido = new DataLoader<number, ItemPedidoGraphQL[]>(
    async (pedidoIds) => {
      const { rows } = await db.query<ItemPedidoGraphQL>(
        `SELECT id, pedido_id, producto_id, cantidad, precio_unitario
         FROM pedido_items
         WHERE pedido_id = ANY($1::int[])
         ORDER BY id`,
        [Array.from(pedidoIds)],
      );

      const agrupados = new Map<number, ItemPedidoGraphQL[]>();

      for (const id of pedidoIds) {
        agrupados.set(id, []);
      }

      for (const item of rows) {
        agrupados.get(item.pedido_id)?.push(item);
      }

      return pedidoIds.map((id) => agrupados.get(id) ?? []);
    },
  );

  const pedidosPorMesa = new DataLoader<
    FiltroPedidosMesa,
    PedidoGraphQL[],
    string
  >(
    async (filtros) => {
      const mesaIds = [...new Set(filtros.map((filtro) => filtro.mesaId))];

      const { rows } = await db.query<PedidoGraphQL>(
        `SELECT *
         FROM pedidos
         WHERE mesa_id = ANY($1::int[])
         ORDER BY creado_en DESC, id DESC`,
        [mesaIds],
      );

      const agrupados = new Map<number, PedidoGraphQL[]>();

      for (const mesaId of mesaIds) {
        agrupados.set(mesaId, []);
      }

      for (const pedido of rows) {
        agrupados.get(pedido.mesa_id ?? -1)?.push(pedido);
      }

      return filtros.map((filtro) => {
        const pedidos = agrupados.get(filtro.mesaId) ?? [];

        if (!filtro.estado) {
          return pedidos;
        }

        const estadoDB = ESTADOS_DB[filtro.estado];

        return pedidos.filter((pedido) => pedido.estado === estadoDB);
      });
    },
    {
      cacheKeyFn: (filtro) =>
        `${filtro.mesaId}:${filtro.estado ?? ''}`,
    },
  );

  return {
    productoPorId,
    mesaPorId,
    itemsPorPedido,
    pedidosPorMesa,
  };
}

export type GraphQLLoaders = ReturnType<typeof crearLoaders>;
