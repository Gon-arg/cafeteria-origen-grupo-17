import { GraphQLError } from 'graphql';
import { z } from 'zod';

import * as conexion from '../services/conexion.service';
import * as reportes from '../services/reportes.service';
import * as usuarios from '../services/usuarios.service';
import type { Rol } from '../tipos';
import type { GraphQLContext } from './contexto';
import { Rol as RolGraphQL } from './generated';
import type { Resolvers } from './generated';
import { exigirRol } from './seguridad';

const ROLES_GRAPHQL = {
  admin: RolGraphQL.Admin,
  barista: RolGraphQL.Barista,
  mozo: RolGraphQL.Mozo,
  cliente: RolGraphQL.Cliente,
} as const satisfies Record<Rol, RolGraphQL>;

const ROLES_DB: Record<'ADMIN' | 'BARISTA' | 'MOZO' | 'CLIENTE', Rol> = {
  ADMIN: 'admin',
  BARISTA: 'barista',
  MOZO: 'mozo',
  CLIENTE: 'cliente',
};

export interface UsuarioAdminGraphQL {
  id: string;
  usuario: string;
  rol: RolGraphQL;
}

export interface ReporteOrigenGraphQL {
  origen: string;
  unidades: number;
  facturado: number;
}

const esquemaCambiarRol = z.object({
  usuarioId: z.string().regex(/^[1-9]\d{0,8}$/),
  rol: z.enum(['ADMIN', 'BARISTA', 'MOZO', 'CLIENTE']),
});

const esquemaHost = z.string().regex(conexion.HOST_VALIDO);

const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Fecha real del calendario con formato AAAA-MM-DD. */
function esFechaValida(valor: string): boolean {
  if (!FORMATO_FECHA.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  return (
    !Number.isNaN(fecha.getTime()) &&
    fecha.toISOString().slice(0, 10) === valor
  );
}

const fechaOpcional = z.string().refine(esFechaValida).nullish();

const esquemaReporte = z
  .object({ desde: fechaOpcional, hasta: fechaOpcional })
  .refine((v) => !v.desde || !v.hasta || v.desde <= v.hasta);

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

    reportePorOrigen: async (
      _parent: unknown,
      args: { desde?: string | null; hasta?: string | null },
      contexto: GraphQLContext,
    ): Promise<ReporteOrigenGraphQL[]> => {
      exigirRol(contexto, 'admin');

      const entrada = esquemaReporte.safeParse(args);
      if (!entrada.success) {
        throw new GraphQLError(
          'Las fechas deben tener formato AAAA-MM-DD y "desde" no puede ser posterior a "hasta".',
          { extensions: { code: 'BAD_USER_INPUT' } },
        );
      }

      const filas = await reportes.ventasPorOrigen(
        entrada.data.desde ?? null,
        entrada.data.hasta ?? null,
      );

      return filas.map((fila) => ({
        origen: fila.origen,
        unidades: Number(fila.unidades),
        facturado: Math.round(Number(fila.facturado)),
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

    probarConexion: async (
      _parent: unknown,
      args: { host: string },
      contexto: GraphQLContext,
    ): Promise<boolean> => {
      exigirRol(contexto, 'admin');

      const entrada = esquemaHost.safeParse(args.host);
      if (!entrada.success) {
        throw new GraphQLError('Host inválido.', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      if (!conexion.esHostPermitido(entrada.data)) {
        throw new GraphQLError('Host no permitido.', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      return conexion.hacerPing(entrada.data);
    },
  },
} satisfies Pick<Resolvers, 'Query' | 'Mutation'>;
