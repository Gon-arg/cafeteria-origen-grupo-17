import { GraphQLError } from 'graphql';
import { z } from 'zod';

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

const ROLES_DB: Record<'ADMIN' | 'BARISTA' | 'MOZO' | 'CLIENTE', Rol> = {
  ADMIN: 'admin',
  BARISTA: 'barista',
  MOZO: 'mozo',
  CLIENTE: 'cliente',
};

export interface UsuarioAdminGraphQL {
  id: string;
  usuario: string;
  rol: (typeof ROLES_GRAPHQL)[Rol];
}

const esquemaCambiarRol = z.object({
  usuarioId: z.string().regex(/^[1-9]\d{0,8}$/),
  rol: z.enum(['ADMIN', 'BARISTA', 'MOZO', 'CLIENTE']),
});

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

  Mutation: {
    cambiarRol: async (
      _parent: unknown,
      args: { usuarioId: string; rol: string },
      contexto: GraphQLContext,
    ): Promise<UsuarioAdminGraphQL> => {
      const admin = exigirRol(contexto, 'admin');

      const entrada = esquemaCambiarRol.safeParse(args);
      if (!entrada.success) {
        throw new GraphQLError('El identificador o el rol son inválidos.', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      const objetivoId = Number(entrada.data.usuarioId);

      if (objetivoId === Number(admin.id)) {
        throw new GraphQLError('No podés cambiar tu propio rol.', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

        const actualizado = await usuarios.cambiarRol(
        objetivoId,
        ROLES_DB[entrada.data.rol],
      );

      if (!actualizado) {
        throw new GraphQLError('El usuario no existe.', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      return {
        id: String(actualizado.id),
        usuario: actualizado.username,
        rol: ROLES_GRAPHQL[actualizado.rol],
      };
    },
  },
};