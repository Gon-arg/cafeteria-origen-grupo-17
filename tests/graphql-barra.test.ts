import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

const RAIZ = path.resolve(__dirname, '../src/public');
const RUTA_JS = path.join(RAIZ, 'js/barra.js');
const RUTA_HTML = path.join(RAIZ, 'barra.html');

type Pedido = { id: string; estado: string; creadoEn: string };
type Cliente = { consultar: ReturnType<typeof vi.fn> };
type Barra = {
  INTERVALO_MS: number;
  COLA: string;
  AVANZAR: string;
  siguienteEstado: (estado: string) => string | null;
  cargarCola: (cliente: Cliente) => Promise<Pedido[]>;
  avanzar: (cliente: Cliente, id: string, estado: string) => Promise<unknown>;
};

function cargar(): Barra {
  return createRequire(RUTA_JS)(RUTA_JS) as Barra;
}

describe('Cola de la barra (barra.html)', () => {
  it('CA-1: la cola es una sola operación con nombre, pide ambos estados, ítems y mesa, y no pide gramosCafe', () => {
    const { COLA } = cargar();
    expect(COLA).toMatch(/^\s*query\s+ColaBarra/);
    expect(COLA).toContain('PENDIENTE');
    expect(COLA).toContain('EN_PREPARACION');
    expect(COLA).toMatch(/items\s*{/);
    expect(COLA).toMatch(/mesa\s*{/);
    expect(COLA).not.toContain('gramosCafe');
  });

  it('CA-2: cargarCola hace una sola llamada y ordena por creadoEn ascendente', async () => {
    const { cargarCola } = cargar();
    const cliente = {
      consultar: vi.fn().mockResolvedValue({
        pendientes: [{ id: '2', estado: 'PENDIENTE', creadoEn: '2026-12-04T10:05:00Z' }],
        enPreparacion: [{ id: '1', estado: 'EN_PREPARACION', creadoEn: '2026-12-04T10:00:00Z' }],
      }),
    };
    const cola = await cargarCola(cliente);
    expect(cliente.consultar).toHaveBeenCalledTimes(1);
    expect(cola.map((p) => p.id)).toEqual(['1', '2']);
  });

  it('CA-3: si la consulta falla, cargarCola propaga el error para conservar la pantalla', async () => {
    const { cargarCola } = cargar();
    const cliente = { consultar: vi.fn().mockRejectedValue(new Error('Necesitás iniciar sesión')) };
    await expect(cargarCola(cliente)).rejects.toThrow('Necesitás iniciar sesión');
  });

  it('CA-4: siguienteEstado respeta las transiciones válidas', () => {
    const { siguienteEstado } = cargar();
    expect(siguienteEstado('PENDIENTE')).toBe('EN_PREPARACION');
    expect(siguienteEstado('EN_PREPARACION')).toBe('LISTO');
    expect(siguienteEstado('LISTO')).toBeNull();
    expect(siguienteEstado('ENTREGADO')).toBeNull();
    expect(siguienteEstado('CANCELADO')).toBeNull();
  });

  it('CA-5: avanzar envía la mutación con id y estado en variables, sin interpolar', async () => {
    const { avanzar, AVANZAR } = cargar();
    const cliente = { consultar: vi.fn().mockResolvedValue({}) };
    await avanzar(cliente, '31', 'LISTO');
    expect(AVANZAR).toMatch(/^\s*mutation\s+CambiarEstadoPedido/);
    expect(AVANZAR).not.toContain('31');
    expect(cliente.consultar).toHaveBeenCalledWith(AVANZAR, { id: '31', estado: 'LISTO' });
  });

  it('CA-6: la lista se actualiza cada 10 segundos', () => {
    expect(cargar().INTERVALO_MS).toBe(10000);
  });

  it('CA-7: barra.js no usa fetch ni innerHTML, y barra.html carga graphql.js antes que barra.js', () => {
    const js = fs.readFileSync(RUTA_JS, 'utf8');
    expect(js).not.toMatch(/\bfetch\s*\(/);
    expect(js).not.toMatch(/innerHTML|insertAdjacentHTML|document\.write/);
    const html = fs.readFileSync(RUTA_HTML, 'utf8');
    expect(html.indexOf('/js/graphql.js')).toBeGreaterThan(-1);
    expect(html.indexOf('/js/barra.js')).toBeGreaterThan(html.indexOf('/js/graphql.js'));
    expect(html).not.toMatch(/<script>[^<]/);
  });
});