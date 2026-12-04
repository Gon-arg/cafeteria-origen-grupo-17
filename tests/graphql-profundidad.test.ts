import { describe, expect, it } from 'vitest';
import { parse, validate, buildSchema } from 'graphql';
import {
  MAXIMA_PROFUNDIDAD,
  limitarProfundidad,
} from '../src/graphql/limitador-profundidad';

const schema = buildSchema(`
  type Pedido { id: ID! mesa: Mesa }
  type Mesa { id: ID! pedidos: [Pedido!]! }
  type Query { pedido(id: ID!): Pedido }
`);

// Construye pedido { mesa { pedidos { mesa { ... { id } } } } } con N niveles de campos.
function consultaConProfundidad(niveles: number): string {
  const tramo = ['mesa', 'pedidos'];
  let cuerpo = 'id';
  for (let i = niveles - 2; i >= 0; i--) {
    cuerpo = `${tramo[i % 2]} { ${cuerpo} }`;
  }
  return `query { pedido(id: "1") { ${cuerpo} } }`;
}

function errores(consulta: string) {
  return validate(schema, parse(consulta), [
    limitarProfundidad(MAXIMA_PROFUNDIDAD),
  ]);
}

describe('Falla 27: profundidad máxima de consulta', () => {
  it('CA-1: acepta una consulta de profundidad 6', () => {
    expect(errores('query { pedido(id: "1") { mesa { pedidos { mesa { pedidos { id } } } } } }')).toHaveLength(0);
  });

  it('CA-2: rechaza una consulta de profundidad 7', () => {
    const r = errores('query { pedido(id: "1") { mesa { pedidos { mesa { pedidos { mesa { id } } } } } } }');
    expect(r).toHaveLength(1);
    expect(r[0]?.message).toMatch(/profundidad/i);
  });

  it('CA-3: rechaza una consulta muy profunda', () => {
    expect(errores(consultaConProfundidad(20)).length).toBeGreaterThan(0);
  });
});