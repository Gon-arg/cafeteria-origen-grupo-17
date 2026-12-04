import { describe, expect, it } from 'vitest';
import {
  LIMIT_POR_DEFECTO,
  MAXIMO_LIMIT,
  normalizarLimit,
} from '../src/graphql/limites';

describe('Falla 28: límite máximo de listas', () => {
  it('CA-1: sin limit usa el valor por defecto', () => {
    expect(normalizarLimit(undefined)).toBe(LIMIT_POR_DEFECTO);
    expect(normalizarLimit(null)).toBe(LIMIT_POR_DEFECTO);
  });

  it('CA-2: un limit mayor al máximo se reduce al máximo', () => {
    expect(normalizarLimit(100000)).toBe(MAXIMO_LIMIT);
  });

  it('CA-3: un limit válido se respeta', () => {
    expect(normalizarLimit(5)).toBe(5);
  });

  it.each([0, -1])('CA-4: el limit %s es BAD_USER_INPUT', (valor) => {
    expect(() => normalizarLimit(valor)).toThrowError(/limit/i);
  });
});