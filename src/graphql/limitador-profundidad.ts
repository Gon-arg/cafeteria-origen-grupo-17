import {
  GraphQLError,
  Kind,
  type ASTVisitor,
  type FragmentDefinitionNode,
  type SelectionSetNode,
  type ValidationContext,
} from 'graphql';

export const MAXIMA_PROFUNDIDAD = 6;

export function limitarProfundidad(maximo: number = MAXIMA_PROFUNDIDAD) {
  return (context: ValidationContext): ASTVisitor => {
    const fragmentos = new Map<string, FragmentDefinitionNode>();
    for (const def of context.getDocument().definitions) {
      if (def.kind === Kind.FRAGMENT_DEFINITION) {
        fragmentos.set(def.name.value, def);
      }
    }

    function profundidad(
      set: SelectionSetNode,
      actual: number,
      visitados: Set<string>,
    ): number {
      let max = actual;
      for (const sel of set.selections) {
        if (sel.kind === Kind.FIELD) {
          const nivel = actual + 1;
          max = Math.max(
            max,
            sel.selectionSet
              ? profundidad(sel.selectionSet, nivel, visitados)
              : nivel,
          );
        } else if (sel.kind === Kind.INLINE_FRAGMENT) {
          max = Math.max(max, profundidad(sel.selectionSet, actual, visitados));
        } else if (sel.kind === Kind.FRAGMENT_SPREAD) {
          const nombre = sel.name.value;
          const frag = fragmentos.get(nombre);
          if (frag && !visitados.has(nombre)) {
            max = Math.max(
              max,
              profundidad(frag.selectionSet, actual, new Set(visitados).add(nombre)),
            );
          }
        }
      }
      return max;
    }

    return {
      OperationDefinition(node) {
        const nivel = profundidad(node.selectionSet, 0, new Set());
        if (nivel > maximo) {
          context.reportError(
            new GraphQLError(
              `La consulta supera la profundidad máxima permitida (${maximo}).`,
              { nodes: node },
            ),
          );
        }
      },
    };
  };
}
