import { describe, it, expect } from 'vitest';
import { GraphQLError } from 'graphql';
import {
  exigirSesion,
  exigirRol,
  formatearError,
} from '../src/graphql/seguridad';
import type { UsuarioSesion } from '../src/tipos';

function codigoDelError(fn: () => unknown): unknown {
  try {
    fn();
  } catch (e) {
    return (e as GraphQLError).extensions?.code;
  }
  return undefined;
}

const conSesion = (rol: UsuarioSesion['rol']) => ({
  sesion: {
    usuario: { id: 1, username: 'prueba', rol, nombre: 'Prueba' },
    creadaEn: 0,
    expiraEn: null,
  },
});

describe('Helper de autorización', () => {
  it('sin sesión lanza UNAUTHENTICATED', () => {
    expect(codigoDelError(() => exigirSesion({ sesion: null }))).toBe(
      'UNAUTHENTICATED',
    );
  });

  it('con rol insuficiente lanza FORBIDDEN', () => {
    expect(codigoDelError(() => exigirRol(conSesion('cliente'), 'admin'))).toBe(
      'FORBIDDEN',
    );
  });

  it('con rol permitido devuelve el usuario', () => {
    expect(exigirRol(conSesion('admin'), 'admin').rol).toBe('admin');
  });
});

describe('formatError', () => {
  it('un error inesperado devuelve mensaje genérico y sin stack', () => {
    const r = formatearError(
      {
        message: 'select * from usuarios falló',
        extensions: { code: 'INTERNAL_SERVER_ERROR', stacktrace: ['at x'] },
      },
      new Error('select * from usuarios falló'),
    );
    expect(r.message).not.toContain('select');
    expect(r.extensions?.stacktrace).toBeUndefined();
    expect(r.extensions?.code).toBe('INTERNAL_SERVER_ERROR');
  });

  it('un error esperado conserva su mensaje y su code, sin stack', () => {
    const r = formatearError(
      {
        message: 'La cantidad debe estar entre 1 y 20',
        extensions: { code: 'BAD_USER_INPUT', stacktrace: ['at x'] },
      },
      new GraphQLError('La cantidad debe estar entre 1 y 20', {
        extensions: { code: 'BAD_USER_INPUT' },
      }),
    );
    expect(r.message).toBe('La cantidad debe estar entre 1 y 20');
    expect(r.extensions?.code).toBe('BAD_USER_INPUT');
    expect(r.extensions?.stacktrace).toBeUndefined();
  });
});