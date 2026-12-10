import { describe, expect, it } from 'vitest';
import { GraphQLError } from 'graphql';
import {
  MENSAJE_ERROR_INTERNO,
  exigirRol,
  exigirSesion,
  formatearError,
  opcionesSeguridadApollo,
} from '../src/graphql/seguridad';
import type { Rol } from '../src/tipos';

const ctx = (rol: Rol) => ({
  sesion: {
    usuario: { id: 1, username: 'prueba', rol, nombre: 'Prueba' },
    creadaEn: 0,
    expiraEn: null,
  },
});
const codigo = (fn: () => unknown): unknown => {
  try {
    fn();
  } catch (e) {
    return (e as GraphQLError).extensions?.code;
  }
  return undefined;
};

describe('Helper de rol (unitario)', () => {
  it('CA-1: anónimo recibe UNAUTHENTICATED aunque se pida un rol', () => {
    expect(codigo(() => exigirRol({ sesion: null }, 'admin'))).toBe('UNAUTHENTICATED');
  });

  it.each<Rol>(['barista', 'mozo', 'cliente'])('CA-2: %s recibe FORBIDDEN si se exige admin', (rol) => {
    expect(codigo(() => exigirRol(ctx(rol), 'admin'))).toBe('FORBIDDEN');
  });

  it('CA-3: acepta cualquiera de varios roles permitidos', () => {
    expect(exigirRol(ctx('barista'), 'barista', 'admin').rol).toBe('barista');
    expect(exigirRol(ctx('admin'), 'barista', 'admin').rol).toBe('admin');
    expect(codigo(() => exigirRol(ctx('mozo'), 'barista', 'admin'))).toBe('FORBIDDEN');
  });

  it('CA-4: exigirSesion devuelve el usuario de la sesión', () => {
    expect(exigirSesion(ctx('cliente')).username).toBe('prueba');
  });

  it('CA-5: los mensajes están en castellano y no revelan roles', () => {
    expect(() => exigirRol({ sesion: null }, 'admin')).toThrow('Tenés que iniciar sesión.');
    expect(() => exigirRol(ctx('cliente'), 'admin')).toThrow('No tenés permisos para esta operación.');
  });
});

describe('formatError (unitario)', () => {
  const stack = ['at resolver (src/x.ts:1:1)'];

  it.each([
    'BAD_USER_INPUT',
    'NOT_FOUND',
    'UNAUTHENTICATED',
    'FORBIDDEN',
    'TOO_MANY_REQUESTS',
  ])('CA-6: %s conserva mensaje y code, sin stack', (code) => {
    const r = formatearError(
      { message: 'Mensaje para el cliente', extensions: { code, stacktrace: stack } },
      new GraphQLError('Mensaje para el cliente', { extensions: { code } }),
    );
    expect(r.message).toBe('Mensaje para el cliente');
    expect(r.extensions?.code).toBe(code);
    expect(r.extensions).not.toHaveProperty('stacktrace');
  });

  it('CA-7: un error inesperado no filtra SQL, stack ni mensaje original', () => {
    const r = formatearError(
      {
        message: 'duplicate key value violates unique constraint "usuarios_pkey"',
        extensions: { code: 'INTERNAL_SERVER_ERROR', stacktrace: stack },
      },
      new Error('duplicate key value violates unique constraint "usuarios_pkey"'),
    );
    expect(r.message).toBe(MENSAJE_ERROR_INTERNO);
    expect(r.extensions?.code).toBe('INTERNAL_SERVER_ERROR');
    expect(JSON.stringify(r)).not.toMatch(/duplicate|usuarios_pkey|src\/x\.ts/);
  });

  it('CA-8: un error sin code o con un code desconocido se vuelve genérico', () => {
    for (const extensions of [undefined, {}, { code: 'ALGO_RARO', detalle: 'SELECT 1' }]) {
      const r = formatearError({ message: 'SELECT * FROM x', extensions }, new Error('x'));
      expect(r.message).toBe(MENSAJE_ERROR_INTERNO);
      expect(r.extensions).toEqual({ code: 'INTERNAL_SERVER_ERROR' });
    }
  });

  it('CA-9: conserva path y locations para que el front ubique la operación', () => {
    const r = formatearError(
      {
        message: 'boom',
        path: ['crearPedido'],
        locations: [{ line: 2, column: 3 }],
        extensions: { code: 'INTERNAL_SERVER_ERROR' },
      },
      new Error('boom'),
    );
    expect(r.path).toEqual(['crearPedido']);
    expect(r.locations).toEqual([{ line: 2, column: 3 }]);
  });

  it('CA-10: tolera que se lance algo que no es un Error', () => {
    const r = formatearError({ message: 'x', extensions: { code: 'INTERNAL_SERVER_ERROR' } }, 'texto suelto');
    expect(r.message).toBe(MENSAJE_ERROR_INTERNO);
  });
});

describe('Opciones de seguridad de Apollo (unitario)', () => {
  it('CA-11: en producción desactiva la introspección', () => {
    expect(opcionesSeguridadApollo('production').introspection).toBe(false);
    expect(opcionesSeguridadApollo('development').introspection).toBe(true);
    expect(opcionesSeguridadApollo(undefined).introspection).toBe(true);
  });

  it('CA-12: siempre activa csrfPrevention, sin batching y sin sugerencias', () => {
    for (const entorno of ['production', 'development', 'test', undefined]) {
      const o = opcionesSeguridadApollo(entorno);
      expect(o.csrfPrevention).toBe(true);
      expect(o.allowBatchedHttpRequests).toBe(false);
      expect(o.hideSchemaDetailsFromClientErrors).toBe(true);
    }
  });
});
