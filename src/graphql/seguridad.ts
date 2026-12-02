import { GraphQLError } from 'graphql';
import type { GraphQLFormattedError } from 'graphql';

import type { Rol, UsuarioSesion } from '../tipos';
import type { GraphQLContext } from './contexto';

/** Códigos de errores esperados: se muestran tal cual al cliente. */
const CODIGOS_ESPERADOS = new Set([
  'BAD_USER_INPUT',
  'NOT_FOUND',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'TOO_MANY_REQUESTS',
  'GRAPHQL_PARSE_FAILED',
  'GRAPHQL_VALIDATION_FAILED',
  'BAD_REQUEST',
]);

export const MENSAJE_ERROR_INTERNO = 'Error interno del servidor.';

type ContextoConSesion = Pick<GraphQLContext, 'sesion'>;

/** Exige que haya una sesión activa y devuelve su usuario. */
export function exigirSesion(ctx: ContextoConSesion): UsuarioSesion {
  if (!ctx.sesion) {
    throw new GraphQLError('Tenés que iniciar sesión.', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }
  return ctx.sesion.usuario;
}

/** Exige sesión y que el rol del usuario esté entre los permitidos. */
export function exigirRol(
  ctx: ContextoConSesion,
  ...roles: Rol[]
): UsuarioSesion {
  const usuario = exigirSesion(ctx);
  if (!roles.includes(usuario.rol)) {
    throw new GraphQLError('No tenés permisos para esta operación.', {
      extensions: { code: 'FORBIDDEN' },
    });
  }
  return usuario;
}

/**
 * formatError de Apollo: nunca filtra stack trace, SQL ni detalles internos.
 * Los errores esperados conservan su mensaje; el resto se vuelve genérico.
 */
export function formatearError(
  formateado: GraphQLFormattedError,
  error: unknown,
): GraphQLFormattedError {
  const extensiones = { ...formateado.extensions };
  delete extensiones.stacktrace;

  const codigo = extensiones.code;
  if (typeof codigo === 'string' && CODIGOS_ESPERADOS.has(codigo)) {
    return { ...formateado, extensions: extensiones };
  }

  // El detalle real queda solo en el log del servidor.
  console.error('[graphql] error interno:', error);

  return {
    message: MENSAJE_ERROR_INTERNO,
    locations: formateado.locations,
    path: formateado.path,
    extensions: { code: 'INTERNAL_SERVER_ERROR' },
  };
}

/** Opciones de seguridad de Apollo (fallas 8, 25, 29 y 31). */
export function opcionesSeguridadApollo(entorno: string | undefined) {
  return {
    introspection: entorno !== 'production',
    csrfPrevention: true,
    allowBatchedHttpRequests: false,
    hideSchemaDetailsFromClientErrors: true,
  } as const;
}