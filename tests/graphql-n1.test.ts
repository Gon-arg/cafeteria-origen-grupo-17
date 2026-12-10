import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as db from '../src/db';
import { crearSesion, graphql, prepararBase } from './helpers';

const CONSULTA_PEDIDOS = `
  query {
    pedidos(limit: 20) {
      id
      mesa {
        id
        numero
      }
      items {
        cantidad
        producto {
          id
          nombre
        }
      }
    }
  }
`;

describe('GraphQL - prevención de consultas N+1', () => {
  beforeAll(async () => {
    await prepararBase();

    const productos = await db.query<{ id: number }>(
      'SELECT id FROM productos ORDER BY id LIMIT 20',
    );

    const mesas = await db.query<{ id: number }>(
      'SELECT id FROM mesas ORDER BY numero',
    );

    expect(productos.rows).toHaveLength(20);
    expect(mesas.rows).toHaveLength(10);

    for (let i = 0; i < 20; i++) {
      const mesa = mesas.rows[i % mesas.rows.length];
      const producto = productos.rows[i];

      const pedido = await db.query<{ id: number }>(
        `INSERT INTO pedidos (mesa, mesa_id, cliente, estado, total)
         VALUES ($1, $2, $3, 'abierto', 0)
         RETURNING id`,
        [String(i % 10 + 1), mesa.id, `Cliente ${i + 1}`],
      );

      await db.query(
        `INSERT INTO pedido_items
           (pedido_id, producto_id, cantidad, precio_unitario)
         VALUES ($1, $2, 1, 100)`,
        [pedido.rows[0].id, producto.id],
      );
    }
  });

  it('resuelve 20 pedidos con mesas y productos en solo 4 consultas SQL', async () => {
    const sesion = await crearSesion('barista');
    const spy = vi.spyOn(db.pool, 'query');

    try {
      const respuesta = await graphql(sesion, CONSULTA_PEDIDOS);

      expect(respuesta.status).toBe(200);
      expect(respuesta.body.errors).toBeUndefined();

      const pedidos = respuesta.body.data.pedidos;

      expect(pedidos).toHaveLength(20);

      for (const pedido of pedidos) {
        expect(pedido.mesa).not.toBeNull();
        expect(pedido.mesa.id).toBeDefined();
        expect(pedido.items).toHaveLength(1);
        expect(pedido.items[0].producto.id).toBeDefined();
        expect(pedido.items[0].producto.nombre).toBeTruthy();
      }

      const consultas = spy.mock.calls.filter(([sql]) =>
        /^\s*SELECT\b/i.test(sql),
      );

      expect(consultas).toHaveLength(4);
    } finally {
      spy.mockRestore();
    }
  });
});
