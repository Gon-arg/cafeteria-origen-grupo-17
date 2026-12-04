import { GraphQLError } from 'graphql';

export const MAXIMO_LIMIT = 50;
export const LIMIT_POR_DEFECTO = 50;

/** Devuelve un limit seguro: por defecto, acotado al máximo, nunca <= 0. */
export function normalizarLimit(limit: number | null | undefined): number {
  if (limit === undefined || limit === null) return LIMIT_POR_DEFECTO;

  if (!Number.isInteger(limit) || limit < 1) {
    throw new GraphQLError('El limit debe ser un entero mayor a 0.', {
      extensions: { code: 'BAD_USER_INPUT' },
    });
  }

  return Math.min(limit, MAXIMO_LIMIT);
}
