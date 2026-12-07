import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

const RUTA_JS = path.resolve(__dirname, '../src/public/js/app.js');

type Cliente = { consultar: ReturnType<typeof vi.fn> };
type Estado = { tipo: string; variedad: string; q: string };
type App = {
  INICIO: string;
  cargarInicio: (c: Cliente, e: Estado) => Promise<{ productos: unknown[]; resenas: unknown[] }>;
};

function cargar(): App {
  return createRequire(RUTA_JS)(RUTA_JS) as App;
}

describe('Carga inicial del sitio en una sola petición (Inicio)', () => {
  it('CA-1: Inicio es una operación con nombre que pide menú y reseñas, sin gramosCafe', () => {
    const { INICIO } = cargar();
    expect(INICIO).toMatch(/^\s*query\s+Inicio/);
    expect(INICIO).toMatch(/productos\s*\(/);
    expect(INICIO).toMatch(/resenas\s*{/);
    expect(INICIO).not.toContain('gramosCafe');
  });

  it('CA-2: cargarInicio hace una sola llamada con el filtro en variables y devuelve productos y reseñas', async () => {
    const { cargarInicio, INICIO } = cargar();
    const cliente = {
      consultar: vi.fn().mockResolvedValue({ productos: [{ id: '1' }], resenas: [{ id: '9' }] }),
    };
    const r = await cargarInicio(cliente, { tipo: 'EXPRESO', variedad: '', q: '' });
    expect(cliente.consultar).toHaveBeenCalledTimes(1);
    expect(cliente.consultar).toHaveBeenCalledWith(INICIO, { filtro: { tipo: 'EXPRESO' } });
    expect(r).toEqual({ productos: [{ id: '1' }], resenas: [{ id: '9' }] });
  });

  it('CA-3: si la consulta falla, cargarInicio propaga el error', async () => {
    const { cargarInicio } = cargar();
    const cliente = { consultar: vi.fn().mockRejectedValue(new Error('sin conexión')) };
    await expect(cargarInicio(cliente, { tipo: '', variedad: '', q: '' })).rejects.toThrow('sin conexión');
  });

  it('CA-4: app.js carga el menú y las reseñas iniciales con cargarInicio, no con dos llamadas', () => {
    const js = fs.readFileSync(RUTA_JS, 'utf8');
    const init = js.slice(js.indexOf('// Carga inicial'));
    expect(init).toContain('cargarInicio(');
    expect(init).not.toMatch(/cargarCatalogo\(\)|cargarReseñas\(\)/);
  });
});