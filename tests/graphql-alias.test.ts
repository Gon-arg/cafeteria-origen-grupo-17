import { describe, expect, it } from 'vitest';
import { parse, validate, buildSchema } from 'graphql';
import { MAXIMO_ALIAS, limitarAlias } from '../src/graphql/limitador-alias';

const schema = buildSchema(`
  type Query { a: Int }
  type Mutation { login(usuario: String!, contrasena: String!): Boolean }
`);

function alias(n: number): string {
  const ops = Array.from(
    { length: n },
    (_, i) => `x${i}: login(usuario: "u", contrasena: "c")`,
  ).join(' ');
  return `mutation { ${ops} }`;
}

describe('Falla 26: límite de alias por operación', () => {
  it('CA-1: acepta una operación con hasta MAXIMO_ALIAS alias', () => {
    const errores = validate(schema, parse(alias(MAXIMO_ALIAS)), [
      limitarAlias(MAXIMO_ALIAS),
    ]);
    expect(errores).toHaveLength(0);
  });

  it('CA-2: rechaza una operación con más de MAXIMO_ALIAS alias', () => {
    const errores = validate(schema, parse(alias(MAXIMO_ALIAS + 1)), [
      limitarAlias(MAXIMO_ALIAS),
    ]);
    expect(errores).toHaveLength(1);
    expect(errores[0]?.message).toMatch(/alias/i);
  });

  it('CA-3: cien login con alias en una sola petición quedan rechazados', () => {
    const errores = validate(schema, parse(alias(100)), [
      limitarAlias(MAXIMO_ALIAS),
    ]);
    expect(errores.length).toBeGreaterThan(0);
  });
});