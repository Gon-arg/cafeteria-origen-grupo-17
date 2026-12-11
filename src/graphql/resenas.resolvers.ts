import { GraphQLError } from 'graphql';
import { z } from 'zod';

import * as comentarios from '../services/comentarios.service';
import type { Comentario, ErrorHttp } from '../tipos';
import type { GraphQLContext } from './contexto';
import type { Resolvers } from './generated';
import type { ResenaGraphQL } from './modelos';
import { exigirSesion } from './seguridad';

export const esquemaResena = z.object({
  texto: z
    .string()
    .refine((t) => t.trim().length >= 1, {
      message: 'El texto de la reseña no puede estar vacío.',
    })
    .refine((t) => t.trim().length <= comentarios.TEXTO_MAXIMO, {
      message: `El texto de la reseña no puede superar los ${comentarios.TEXTO_MAXIMO} caracteres.`,
    }),
  puntaje: z
    .number()
    .int({ message: 'El puntaje debe ser un número entero entre 1 y 5.' })
    .min(1, { message: 'El puntaje debe ser un número entero entre 1 y 5.' })
    .max(5, { message: 'El puntaje debe ser un número entero entre 1 y 5.' }),
});

function errorEntrada(mensaje: string): GraphQLError {
  return new GraphQLError(mensaje, {
    extensions: { code: 'BAD_USER_INPUT' },
  });
}

function aResena(fila: Comentario): ResenaGraphQL {
  return {
    id: String(fila.id),
    autor: fila.autor ?? '',
    texto: fila.texto ?? '',
    puntaje: fila.calificacion ?? 0,
    creadaEn: fila.creado_en.toISOString(),
  };
}

export const resenasResolvers = {
  Query: {
    resenas: async (): Promise<ResenaGraphQL[]> => {
      const filas = await comentarios.listar();
      return filas.map(aResena);
    },
  },

  Mutation: {
    crearResena: async (
      _parent: unknown,
      args: { texto: string; puntaje: number },
      contexto: GraphQLContext,
    ): Promise<ResenaGraphQL> => {
      const usuario = exigirSesion(contexto);

      const entrada = esquemaResena.safeParse(args);
      if (!entrada.success) {
        throw errorEntrada(entrada.error.issues[0]?.message ?? 'Datos inválidos.');
      }

      // El autor sale de la sesión: el cliente no lo elige.
      const autor = (usuario.nombre?.trim() || usuario.username).slice(
        0,
        comentarios.AUTOR_MAXIMO,
      );

      try {
        const fila = await comentarios.crear({
          autor,
          texto: entrada.data.texto,
          calificacion: entrada.data.puntaje,
        });
        return aResena(fila);
      } catch (error) {
        // Errores de validación del servicio (400) se vuelven BAD_USER_INPUT.
        if ((error as ErrorHttp).status === 400) {
          throw errorEntrada((error as Error).message);
        }
        throw error;
      }
    },
  },
} satisfies Pick<Resolvers, 'Query' | 'Mutation'>;
