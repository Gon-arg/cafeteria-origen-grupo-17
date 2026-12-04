import * as usuarios from '../services/usuarios.service';
import type { Rol } from '../tipos';
import type { GraphQLContext } from './contexto';
import { exigirRol } from './seguridad';

const ROLES_GRAPHQL = {
  admin: 'ADMIN',
  barista: 'BARISTA',
  mozo: 'MOZO',
  cliente: 'CLIENTE',
} as const satisfies Record<Rol, string>;

export interface UsuarioAdminGraphQL {
  id: string;
  usuario: string;
  rol: (typeof ROLES_GRAPHQL)[Rol];
}

export const adminResolvers = {
  Query: {
    usuarios: async (
      _parent: unknown,
      _args: unknown,
      contexto: GraphQLContext,
    ): Promise<UsuarioAdminGraphQL[]> => {
      exigirRol(contexto, 'admin');

      const todos = await usuarios.listar();

      // Mapeo explícito: nunca se devuelve el hash de la contraseña.
      return todos.map((u) => ({
        id: String(u.id),
        usuario: u.username,
        rol: ROLES_GRAPHQL[u.rol],
      }));
    },
  },
};