import type { Request, Response } from 'express';

import { obtenerSesion } from '../middleware/sesion';
import type { Sesion } from '../tipos';
import { crearLoaders, type GraphQLLoaders } from './loaders';

export interface GraphQLContext {
  req: Request;
  res: Response;
  sesion: Sesion | null;
  loaders: GraphQLLoaders;
}

export function crearContexto(
  req: Request,
  res: Response,
): GraphQLContext {
  return {
    req,
    res,
    sesion: obtenerSesion(req),
    loaders: crearLoaders(),
  };
}
