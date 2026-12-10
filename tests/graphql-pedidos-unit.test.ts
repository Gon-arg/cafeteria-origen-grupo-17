import { describe, expect, it } from 'vitest';
import { esquemaNuevoPedido } from '../src/graphql/pedidos.resolvers';

describe('Validación Zod de pedidos (unitario)', () => {
  const itemValido = { productoId: '1', cantidad: 1 };

  it('acepta un pedido válido sin mesa', () => {
    expect(
      esquemaNuevoPedido.safeParse({ items: [itemValido] }).success,
    ).toBe(true);
  });

  it('acepta un pedido válido con mesa', () => {
    expect(
      esquemaNuevoPedido.safeParse({
        mesaId: 1,
        items: [itemValido],
      }).success,
    ).toBe(true);
  });

  it.each([0, -1, 1.5])('rechaza mesaId inválido: %s', (mesaId) => {
    expect(
      esquemaNuevoPedido.safeParse({ mesaId, items: [itemValido] }).success,
    ).toBe(false);
  });

  it('rechaza una lista de artículos vacía', () => {
    expect(esquemaNuevoPedido.safeParse({ items: [] }).success).toBe(false);
  });

  it('rechaza más de 20 artículos', () => {
    const items = Array.from({ length: 21 }, () => itemValido);
    expect(esquemaNuevoPedido.safeParse({ items }).success).toBe(false);
  });

  it.each([0, -1, 1.5, 21])(
    'rechaza una cantidad inválida: %s',
    (cantidad) => {
      expect(
        esquemaNuevoPedido.safeParse({
          items: [{ productoId: '1', cantidad }],
        }).success,
      ).toBe(false);
    },
  );

  it.each(['', '0', '-1', '01', 'abc', '1.5'])(
    'rechaza un productoId inválido: %s',
    (productoId) => {
      expect(
        esquemaNuevoPedido.safeParse({
          items: [{ productoId, cantidad: 1 }],
        }).success,
      ).toBe(false);
    },
  );

  it('acepta los límites máximos de artículos y cantidad', () => {
    const items = Array.from({ length: 20 }, () => ({
      productoId: '20',
      cantidad: 20,
    }));

    expect(esquemaNuevoPedido.safeParse({ mesaId: 10, items }).success).toBe(
      true,
    );
  });
});
