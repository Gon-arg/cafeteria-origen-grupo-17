import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

const RAIZ = path.resolve(__dirname, '../src/public');
const RUTA_JS = path.join(RAIZ, 'js/app.js');
const RUTA_HTML = path.join(RAIZ, 'index.html');

type Item = { id: string; cantidad: number };
type Cliente = { consultar: ReturnType<typeof vi.fn> };
type App = {
  PRODUCTOS: string;
  RESENAS: string;
  CREAR_PEDIDO: string;
  CREAR_RESENA: string;
  construirFiltro: (e: { tipo: string; variedad: string; q: string }) => Record<string, string>;
  armarPedido: (mesa: string, carrito: Item[]) => { input: { mesaId?: number; items: { productoId: string; cantidad: number }[] } };
  cargarProductos: (c: Cliente, e: { tipo: string; variedad: string; q: string }) => Promise<unknown[]>;
  crearPedido: (c: Cliente, mesa: string, carrito: Item[]) => Promise<unknown>;
  crearResena: (c: Cliente, texto: string, puntaje: number) => Promise<unknown>;
};

function cargar(): App {
  return createRequire(RUTA_JS)(RUTA_JS) as App;
}

const CARRITO: Item[] = [{ id: '5', cantidad: 2 }, { id: '19', cantidad: 1 }];

describe('Front público sobre GraphQL (index.html + app.js)', () => {
  it('CA-1: app.js no usa fetch, innerHTML ni eval', () => {
    const js = fs.readFileSync(RUTA_JS, 'utf8');
    expect(js).not.toMatch(/\bfetch\s*\(/);
    expect(js).not.toMatch(/innerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/);
  });

  it('CA-2: las operaciones tienen nombre y el menú no pide gramosCafe', () => {
    const a = cargar();
    expect(a.PRODUCTOS).toMatch(/^\s*query\s+Productos/);
    expect(a.PRODUCTOS).not.toContain('gramosCafe');
    expect(a.RESENAS).toMatch(/^\s*query\s+Resenas/);
    expect(a.CREAR_PEDIDO).toMatch(/^\s*mutation\s+CrearPedido/);
    expect(a.CREAR_RESENA).toMatch(/^\s*mutation\s+CrearResena/);
  });

  it('CA-3: construirFiltro traduce los filtros a FiltroProductos y omite los vacíos', () => {
    const { construirFiltro } = cargar();
    expect(construirFiltro({ tipo: 'EXPRESO', variedad: 'Colombia', q: 'muffin' })).toEqual({
      tipo: 'EXPRESO',
      origen: 'Colombia',
      texto: 'muffin',
    });
    expect(construirFiltro({ tipo: '', variedad: '', q: '' })).toEqual({});
  });

  it('CA-4: cargarProductos hace una sola llamada con el filtro en variables', async () => {
    const { cargarProductos, PRODUCTOS } = cargar();
    const cliente = { consultar: vi.fn().mockResolvedValue({ productos: [{ id: '1' }] }) };
    const lista = await cargarProductos(cliente, { tipo: '', variedad: 'Brasil', q: '" } { x' });
    expect(cliente.consultar).toHaveBeenCalledTimes(1);
    expect(cliente.consultar).toHaveBeenCalledWith(PRODUCTOS, { filtro: { origen: 'Brasil', texto: '" } { x' } });
    expect(lista).toEqual([{ id: '1' }]);
  });

  it('CA-5: armarPedido arma el input con mesaId numérico e ítems con productoId texto', () => {
    const { armarPedido } = cargar();
    expect(armarPedido('4', CARRITO)).toEqual({
      input: {
        mesaId: 4,
        items: [{ productoId: '5', cantidad: 2 }, { productoId: '19', cantidad: 1 }],
      },
    });
  });

  it('CA-6: sin mesa el pedido es para retirar; una mesa no numérica se rechaza con un mensaje legible', () => {
    const { armarPedido } = cargar();
    expect(armarPedido('  ', CARRITO).input).not.toHaveProperty('mesaId');
    expect(() => armarPedido('cuatro', CARRITO)).toThrow(/mesa/i);
  });

  it('CA-7: crearPedido envía la mutación y, si falla, propaga el error sin tocar el carrito', async () => {
    const { crearPedido, CREAR_PEDIDO } = cargar();
    const carrito = [...CARRITO];
    const ok = { consultar: vi.fn().mockResolvedValue({ crearPedido: { id: '31' } }) };
    await crearPedido(ok, '4', carrito);
    expect(ok.consultar).toHaveBeenCalledWith(CREAR_PEDIDO, armarVars());
    const mal = { consultar: vi.fn().mockRejectedValue(new Error('La cantidad debe estar entre 1 y 20')) };
    await expect(crearPedido(mal, '4', carrito)).rejects.toThrow('La cantidad debe estar entre 1 y 20');
    expect(carrito).toEqual(CARRITO);
  });

  it('CA-8: crearResena envía texto y puntaje en variables, sin autor', async () => {
    const { crearResena, CREAR_RESENA } = cargar();
    const cliente = { consultar: vi.fn().mockResolvedValue({}) };
    await crearResena(cliente, 'Muy rico', 5);
    expect(cliente.consultar).toHaveBeenCalledWith(CREAR_RESENA, { texto: 'Muy rico', puntaje: 5 });
  });

  it('CA-9: index.html carga graphql.js antes que app.js y ya no pide nombre de cliente ni autor', () => {
    const html = fs.readFileSync(RUTA_HTML, 'utf8');
    expect(html.indexOf('/js/graphql.js')).toBeGreaterThan(-1);
    expect(html.indexOf('/js/app.js')).toBeGreaterThan(html.indexOf('/js/graphql.js'));
    expect(html).not.toContain('id="pedido-cliente"');
    expect(html).not.toContain('id="resena-autor"');
    expect(html).toContain('data-tipo="EXPRESO"');
    expect(html).toContain('maxlength="500"');
  });
});

function armarVars() {
  return { input: { mesaId: 4, items: [{ productoId: '5', cantidad: 2 }, { productoId: '19', cantidad: 1 }] } };
}