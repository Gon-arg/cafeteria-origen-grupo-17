import type { ApolloServerPlugin } from '@apollo/server';
import { GraphQLError } from 'graphql';
import {
  getComplexity,
  simpleEstimator,
  type ComplexityEstimator,
} from 'graphql-query-complexity';

import { LIMIT_POR_DEFECTO, MAXIMO_LIMIT } from './limites';

/**
 * Tope de costo por operación (falla 28).
 * Calibrado midiendo: la consulta de la barra cuesta ~10.250 y una consulta
 * con listas anidadas abusiva ~517.750. El tope queda entre ambas, con margen
 * para que la barra crezca un poco sin ser rechazada.
 */
export const MAXIMO_COSTO = 50_000;

// Una lista cuesta (1 + costo de sus hijos) x su cantidad máxima de elementos.
// `type` es el tipo PADRE; el tipo declarado del campo está en `field.type`.
// Se detecta la lista por su representación ("[Pedido!]!") y no con
// isListType/getNullableType, porque en los tests conviven dos copias de
// "graphql" (ESM y CJS) y su instanceof falla entre ellas.
const estimadorListas: ComplexityEstimator = ({
  field,
  args,
  childComplexity,
}) => {
  if (!String(field.type).startsWith('[')) return undefined;

  const pedido = typeof args.limit === 'number' ? args.limit : LIMIT_POR_DEFECTO;
  const n = Math.min(Math.max(pedido, 1), MAXIMO_LIMIT);

  return (1 + childComplexity) * n;
};

export function pluginCosto(maximo: number = MAXIMO_COSTO): ApolloServerPlugin {
  return {
    async requestDidStart() {
      return {
        async didResolveOperation({ request, document, schema }) {
          let costo: number;

          try {
            costo = getComplexity({
              schema,
              query: document,
              variables: request.variables ?? {},
              operationName: request.operationName ?? undefined,
              estimators: [
                estimadorListas,
                simpleEstimator({ defaultComplexity: 1 }),
              ],
            });
          } catch {
            // Variables inválidas (por ejemplo 4.5 en un Int): no se puede
            // estimar el costo. Se deja pasar y Apollo las rechaza después
            // con su error normal de variables (BAD_USER_INPUT).
            return;
          }

          if (costo > maximo) {
            throw new GraphQLError(
              'La consulta es demasiado costosa. Pedí menos datos.',
              { extensions: { code: 'TOO_MANY_REQUESTS' } },
            );
          }
        },
      };
    },
  };
}