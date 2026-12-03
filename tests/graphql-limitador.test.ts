import { describe, expect, it } from 'vitest';
import { crearLimitadorIntentos } from '../src/graphql/limitador-login';

describe('Limitador de intentos de login', () => {
  it('bloquea al llegar al máximo de fallos', () => {
    let ahora = 0;
    const limitador = crearLimitadorIntentos({
      maximo: 5,
      ventanaMs: 1000,
      ahora: () => ahora,
    });

    for (let i = 0; i < 4; i++) limitador.registrarFallo('a');
    expect(limitador.bloqueado('a')).toBe(false);

    limitador.registrarFallo('a');
    expect(limitador.bloqueado('a')).toBe(true);
    expect(limitador.bloqueado('otra')).toBe(false);
    expect(ahora).toBe(0);
  });

  it('reiniciar libera la clave', () => {
    const limitador = crearLimitadorIntentos({ maximo: 2, ventanaMs: 1000 });
    limitador.registrarFallo('a');
    limitador.registrarFallo('a');
    expect(limitador.bloqueado('a')).toBe(true);

    limitador.reiniciar('a');
    expect(limitador.bloqueado('a')).toBe(false);
  });

  it('se libera al terminar la ventana de tiempo', () => {
    let ahora = 0;
    const limitador = crearLimitadorIntentos({
      maximo: 2,
      ventanaMs: 1000,
      ahora: () => ahora,
    });
    limitador.registrarFallo('a');
    limitador.registrarFallo('a');
    expect(limitador.bloqueado('a')).toBe(true);

    ahora = 1000;
    expect(limitador.bloqueado('a')).toBe(false);
  });
});