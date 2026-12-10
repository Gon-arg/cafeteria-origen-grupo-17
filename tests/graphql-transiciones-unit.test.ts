import { describe, expect, it } from 'vitest';
import { puedeTransicionarEstado } from '../src/graphql/pedidos.resolvers';

describe('Transiciones de estado de pedidos (unitario)', () => {
  it.each([
    ['abierto', 'preparando'],
    ['abierto', 'cancelado'],
    ['preparando', 'listo'],
    ['listo', 'entregado'],
  ])('permite pasar de %s a %s', (estadoActual, nuevoEstado) => {
    expect(puedeTransicionarEstado(estadoActual, nuevoEstado)).toBe(true);
  });

  it.each([
    ['abierto', 'listo'],
    ['abierto', 'entregado'],
    ['preparando', 'abierto'],
    ['preparando', 'cancelado'],
    ['preparando', 'entregado'],
    ['listo', 'abierto'],
    ['listo', 'preparando'],
    ['listo', 'cancelado'],
    ['entregado', 'abierto'],
    ['cancelado', 'abierto'],
    ['abierto', 'abierto'],
    ['preparando', 'preparando'],
    ['listo', 'listo'],
    ['entregado', 'entregado'],
    ['cancelado', 'cancelado'],
    ['desconocido', 'listo'],
    ['abierto', 'desconocido'],
  ])('rechaza pasar de %s a %s', (estadoActual, nuevoEstado) => {
    expect(puedeTransicionarEstado(estadoActual, nuevoEstado)).toBe(false);
  });
});
