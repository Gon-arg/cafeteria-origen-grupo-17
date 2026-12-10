import { describe, expect, it, vi } from 'vitest';

// Unitario: no usa la base. config.ts exige estas variables al importarse
// (el pool de pg no se conecta hasta la primera consulta).
vi.hoisted(() => {
  process.env.DB_USER ??= 'unitario';
  process.env.DB_PASSWORD ??= 'unitario';
});

import { esquemaResena } from '../src/graphql/resenas.resolvers';

const mensajes = (entrada: unknown): string[] => {
  const r = esquemaResena.safeParse(entrada);
  return r.success ? [] : r.error.issues.map((i) => i.message);
};

describe('Validación Zod de reseñas (unitario)', () => {
  it('CA-1: acepta texto de 1 carácter y puntaje 1', () => {
    expect(esquemaResena.safeParse({ texto: 'a', puntaje: 1 }).success).toBe(true);
  });

  it('CA-2: acepta texto de 500 caracteres y puntaje 5', () => {
    expect(esquemaResena.safeParse({ texto: 'a'.repeat(500), puntaje: 5 }).success).toBe(true);
  });

  it.each(['', '   ', '\n\t '])('CA-3: rechaza el texto vacío o de solo espacios (%j)', (texto) => {
    expect(mensajes({ texto, puntaje: 3 })).toContain('El texto de la reseña no puede estar vacío.');
  });

  it('CA-4: rechaza 501 caracteres con un mensaje legible', () => {
    const m = mensajes({ texto: 'a'.repeat(501), puntaje: 3 });
    expect(m.join(' ')).toMatch(/no puede superar los 500 caracteres/);
  });

  it.each([0, 6, -1, 2.5])('CA-5: rechaza el puntaje %s', (puntaje) => {
    expect(mensajes({ texto: 'bien', puntaje }).join(' ')).toMatch(/entero entre 1 y 5/);
  });

  it('CA-6: rechaza tipos incorrectos', () => {
    expect(esquemaResena.safeParse({ texto: 123, puntaje: 3 }).success).toBe(false);
    expect(esquemaResena.safeParse({ texto: 'bien', puntaje: '3' }).success).toBe(false);
    expect(esquemaResena.safeParse({ texto: 'bien' }).success).toBe(false);
  });

  it('CA-7: no altera el texto (se guarda tal cual, se escapa al mostrar)', () => {
    const texto = `<script>alert(1)</script> '; DROP TABLE comentarios; --`;
    const r = esquemaResena.safeParse({ texto, puntaje: 4 });
    expect(r.success && r.data.texto).toBe(texto);
  });
});
