import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Meta-test: `npm run test:seguridad` tiene que ejecutar la batería completa,
 * o sea las fallas 1 a 24 del TP4 (node:test) y las fallas 25 a 32 (Vitest).
 */
const paquete = JSON.parse(
  readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'),
) as { scripts: Record<string, string> };

const ARCHIVOS_FALLAS_25_A_32 = [
  'graphql-seguridad-config.test.ts', // 25, 29, 31, 32
  'graphql-alias.test.ts', // 26
  'graphql-seguridad-login.test.ts', // 26
  'graphql-profundidad.test.ts', // 27
  'graphql-profundidad-http.test.ts', // 27
  'graphql-costo.test.ts', // 28
  'graphql-limites.test.ts', // 28
  'graphql-batching.test.ts', // 29
  'graphql-pedidos.test.ts', // 30 (CA-9 y CA-10)
];

describe('Script test:seguridad (fallas 1 a 32)', () => {
  it('CA-1: sigue ejecutando la batería del TP4 con node:test', () => {
    const completo = paquete.scripts['test:seguridad'] + ' ' + (paquete.scripts['test:seguridad:tp4'] ?? '');
    expect(completo).toContain('tests/seguridad.test.ts');
    expect(completo).toContain('tests/seguridad-login.test.ts');
    expect(completo).toContain('tests/seguridad-fuerza-bruta.test.ts');
  });

  it.each(ARCHIVOS_FALLAS_25_A_32)(
    'CA-2: la batería incluye %s (fallas 25 a 32)',
    (archivo) => {
      const completo =
        paquete.scripts['test:seguridad'] + ' ' + (paquete.scripts['test:seguridad:graphql'] ?? '');
      expect(completo).toContain(archivo);
    },
  );

  it('CA-3: test:seguridad encadena las dos baterías', () => {
    const script = paquete.scripts['test:seguridad'];
    expect(script).toContain('test:seguridad:tp4');
    expect(script).toContain('test:seguridad:graphql');
  });
});