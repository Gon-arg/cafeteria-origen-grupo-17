import { GraphQLError } from 'graphql';
import { z } from 'zod';

import { crearSesion, destruirSesion } from '../middleware/sesion';
import * as usuarios from '../services/usuarios.service';
import type { Rol, UsuarioSesion } from '../tipos';
import type { GraphQLContext } from './contexto';
import { Rol as RolGraphQL } from './generated';
import type { Resolvers } from './generated';
import { crearLimitadorIntentos } from './limitador-login';

const MENSAJE_LOGIN = 'Usuario o contraseña incorrectos.';
const MENSAJE_BLOQUEO =
  'Demasiados intentos fallidos. Probá de nuevo en unos minutos.';

const MAXIMO_FALLOS = 5;
const VENTANA_MS = 15 * 60 * 1000;

/** Cuenta intentos de login (no peticiones HTTP): cada login con alias suma. */
export const limitadorLogin = crearLimitadorIntentos({
  maximo: MAXIMO_FALLOS,
  ventanaMs: VENTANA_MS,
});

function claveLogin(ip: string | undefined, usuario: string): string {
  return `${ip ?? 'desconocida'}|${usuario.trim().toLowerCase()}`;
}

const ROLES_GRAPHQL = {
  admin: RolGraphQL.Admin,
  barista: RolGraphQL.Barista,
  mozo: RolGraphQL.Mozo,
  cliente: RolGraphQL.Cliente,
} as const satisfies Record<Rol, RolGraphQL>;

export interface UsuarioGraphQL {
  id: string;
  usuario: string;
  rol: RolGraphQL;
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

      const clave = claveLogin(contexto.req.ip, entrada.data.usuario);

      // Se chequea ANTES de autenticar: bloqueado, ni la clave correcta entra.
      if (limitadorLogin.bloqueado(clave)) {
        throw new GraphQLError(MENSAJE_BLOQUEO, {
          extensions: { code: 'TOO_MANY_REQUESTS' },
        });
      }

      const encontrado = await usuarios.autenticar(
        entrada.data.usuario,
        entrada.data.contrasena,
      );

      // Mismo mensaje si falla el usuario o la contraseña (sin enumeración).
      if (!encontrado) {
        limitadorLogin.registrarFallo(clave);
        throw new GraphQLError(MENSAJE_LOGIN, {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      limitadorLogin.reiniciar(clave);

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
} satisfies Pick<Resolvers, 'Query' | 'Mutation'>;
