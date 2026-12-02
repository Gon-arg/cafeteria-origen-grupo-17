import { GraphQLError, type ASTVisitor, type ValidationContext } from 'graphql';

export const MAXIMO_ALIAS = 10;

export function limitarAlias(maximo: number = MAXIMO_ALIAS) {
  return (context: ValidationContext): ASTVisitor => {
    let alias = 0;
    return {
      Field(node) {
        if (!node.alias) return;
        alias += 1;
        if (alias === maximo + 1) {
          context.reportError(
            new GraphQLError(
              `La operación usa demasiados alias (máximo ${maximo}).`,
              { nodes: node, extensions: { code: 'TOO_MANY_REQUESTS' } },
            ),
          );
        }
      },
    };
  };
}