import { resetearBase, sembrarBase } from '../sembrar';

/**
 * Mutaciones SOLO para NODE_ENV=test (E2E y tests). Fuera de test devuelve
 * null y el esquema de producción queda exactamente como schema.graphql.
 */
const typeDefs = `
  extend type Mutation {
    resetear: Boolean!
    sembrar: Boolean!
  }
`;

export interface ExtensionEntornoTest {
  typeDefs: string;
  resolvers: {
    Mutation: {
      resetear: () => Promise<boolean>;
      sembrar: () => Promise<boolean>;
    };
  };
}

export function extensionEntornoTest(entorno: string | undefined): ExtensionEntornoTest | null {
  if (entorno !== 'test') return null;
  return {
    typeDefs,
    resolvers: {
      Mutation: {
        resetear: async () => {
          await resetearBase();
          return true;
        },
        sembrar: async () => {
          await sembrarBase();
          return true;
        },
      },
    },
  };
}
