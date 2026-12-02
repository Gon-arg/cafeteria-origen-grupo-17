import { GraphQLError } from 'graphql';
import { z } from 'zod';

import { crearSesion, destruirSesion } from '../middleware/sesion';
import * as usuarios from '../services/usuarios.service';
import type { Rol, UsuarioSesion } from '../tipos';
import type { GraphQLContext } from './contexto';

const MENSAJE_LOGIN = 'Usuario o contraseña incorrectos.';

const ROLES_GRAPHQL = {
  admin: 'ADMIN',
  barista: 'BARISTA',
  mozo: 'MOZO',
  cliente: 'CLIENTE',
} as const satisfies Record<Rol, string>;

export interface UsuarioGraphQL {
  id: string;
  usuario: string;
  rol: (typeof ROLES_GRAPHQL)[Rol];
}

function aUsuarioGraphQL(usuario: UsuarioSesion): UsuarioGraphQL {
  return {
    id: String(usuario.id),
    usuario: usuario.username,
    rol: ROLES_GRAPHQL[usuario.rol],
  };
}

const esquemaLogin = z.object({
  usuario: z.string().min(1).max(100),
  contrasena: z.string().min(1).max(200),
});

export const sesionResolvers = {
  Query: {
    yo: (
      _parent: unknown,
      _args: unknown,
      contexto: GraphQLContext,
    ): UsuarioGraphQL | null =>
      contexto.sesion ? aUsuarioGraphQL(contexto.sesion.usuario) : null,
  },

  Mutation: {
    login: async (
      _parent: unknown,
      args: { usuario: string; contrasena: string },
      contexto: GraphQLContext,
    ): Promise<UsuarioGraphQL> => {
      const entrada = esquemaLogin.safeParse(args);

      if (!entrada.success) {
        throw new GraphQLError('Falta usuario o contraseña.', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      const encontrado = await usuarios.autenticar(
        entrada.data.usuario,
        entrada.data.contrasena,
      );

      // Mismo mensaje si falla el usuario o la contraseña (sin enumeración).
      if (!encontrado) {
        throw new GraphQLError(MENSAJE_LOGIN, {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const datos: UsuarioSesion = {
        id: encontrado.id,
        username: encontrado.username,
        rol: encontrado.rol,
        nombre: encontrado.nombre,
      };

      crearSesion(contexto.req, contexto.res, datos);

      return aUsuarioGraphQL(datos);
    },

    logout: (
      _parent: unknown,
      _args: unknown,
      contexto: GraphQLContext,
    ): boolean => {
      destruirSesion(contexto.req);

      contexto.res.clearCookie('sid', {
        path: '/',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });

      return true;
    },
  },
};