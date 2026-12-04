import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

const RAIZ = path.resolve(__dirname, '../src/public');
const RUTA_JS = path.join(RAIZ, 'js/admin.js');
const RUTA_HTML = path.join(RAIZ, 'admin.html');

type Cliente = { consultar: ReturnType<typeof vi.fn> };
type Panel = {
  LOGIN: string;
  LOGOUT: string;
  YO: string;
  PEDIDOS: string;
  CAMBIAR_ESTADO: string;
  USUARIOS: string;
  CAMBIAR_ROL: string;
  REPORTE: string;
  PROBAR_CONEXION: string;
  vistasPermitidas: (rol: string | null) => string[];
  iniciarSesion: (c: Cliente, usuario: string, contrasena: string) => Promise<unknown>;
  sesionActual: (c: Cliente) => Promise<unknown>;
  cambiarEstado: (c: Cliente, id: string, estado: string) => Promise<unknown>;
  cambiarRol: (c: Cliente, usuarioId: string, rol: string) => Promise<unknown>;
  cargarReporte: (c: Cliente, desde: string, hasta: string) => Promise<unknown>;
  probarConexion: (c: Cliente, host: string) => Promise<unknown>;
};

function cargar(): Panel {
  return createRequire(RUTA_JS)(RUTA_JS) as Panel;
}

describe('Panel de administración sobre GraphQL (admin.html + admin.js)', () => {
  it('CA-1: admin.js no usa fetch, innerHTML ni eval', () => {
    const js = fs.readFileSync(RUTA_JS, 'utf8');
    expect(js).not.toMatch(/\bfetch\s*\(/);
    expect(js).not.toMatch(/innerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/);
    expect(js).not.toContain('/api/');
  });

  it('CA-2: todas las operaciones tienen nombre y la lista de usuarios no pide contraseña', () => {
    const p = cargar();
    expect(p.LOGIN).toMatch(/^\s*mutation\s+Login/);
    expect(p.LOGOUT).toMatch(/^\s*mutation\s+Logout/);
    expect(p.YO).toMatch(/^\s*query\s+Yo/);
    expect(p.PEDIDOS).toMatch(/^\s*query\s+PedidosPanel/);
    expect(p.CAMBIAR_ESTADO).toMatch(/^\s*mutation\s+CambiarEstadoPedido/);
    expect(p.USUARIOS).toMatch(/^\s*query\s+Usuarios/);
    expect(p.CAMBIAR_ROL).toMatch(/^\s*mutation\s+CambiarRol/);
    expect(p.REPORTE).toMatch(/^\s*query\s+ReportePorOrigen/);
    expect(p.PROBAR_CONEXION).toMatch(/^\s*mutation\s+ProbarConexion/);
    expect(p.USUARIOS).not.toMatch(/contrasena|password/i);
  });

  it('CA-3: iniciarSesion envía usuario y contraseña en variables, nunca en el texto', async () => {
    const { iniciarSesion, LOGIN } = cargar();
    const cliente = { consultar: vi.fn().mockResolvedValue({ login: { id: '1', usuario: 'ana', rol: 'ADMIN' } }) };
    const usuario = await iniciarSesion(cliente, 'ana', 'p"a}ss');
    expect(cliente.consultar).toHaveBeenCalledWith(LOGIN, { usuario: 'ana', contrasena: 'p"a}ss' });
    expect(LOGIN).not.toContain('p"a}ss');
    expect(usuario).toEqual({ id: '1', usuario: 'ana', rol: 'ADMIN' });
  });

  it('CA-4: sesionActual devuelve el usuario o null', async () => {
    const { sesionActual } = cargar();
    const con = { consultar: vi.fn().mockResolvedValue({ yo: { id: '1', usuario: 'ana', rol: 'MOZO' } }) };
    const sin = { consultar: vi.fn().mockResolvedValue({ yo: null }) };
    expect(await sesionActual(con)).toEqual({ id: '1', usuario: 'ana', rol: 'MOZO' });
    expect(await sesionActual(sin)).toBeNull();
  });

  it('CA-5: vistasPermitidas muestra a cada rol solo lo que le corresponde', () => {
    const { vistasPermitidas } = cargar();
    expect(vistasPermitidas('ADMIN')).toEqual(['pedidos', 'reportes', 'usuarios', 'herramientas']);
    expect(vistasPermitidas('BARISTA')).toEqual(['pedidos']);
    expect(vistasPermitidas('MOZO')).toEqual(['pedidos']);
    expect(vistasPermitidas('CLIENTE')).toEqual([]);
    expect(vistasPermitidas(null)).toEqual([]);
  });

  it('CA-6: cambiarEstado y cambiarRol envían sus valores en variables', async () => {
    const { cambiarEstado, cambiarRol, CAMBIAR_ESTADO, CAMBIAR_ROL } = cargar();
    const cliente = { consultar: vi.fn().mockResolvedValue({}) };
    await cambiarEstado(cliente, '31', 'LISTO');
    await cambiarRol(cliente, '7', 'MOZO');
    expect(cliente.consultar).toHaveBeenNthCalledWith(1, CAMBIAR_ESTADO, { id: '31', estado: 'LISTO' });
    expect(cliente.consultar).toHaveBeenNthCalledWith(2, CAMBIAR_ROL, { usuarioId: '7', rol: 'MOZO' });
  });

  it('CA-7: cargarReporte manda solo las fechas completas y devuelve las filas', async () => {
    const { cargarReporte, REPORTE } = cargar();
    const filas = [{ origen: 'Colombia', unidades: 3, facturado: 22080 }];
    const cliente = { consultar: vi.fn().mockResolvedValue({ reportePorOrigen: filas }) };
    expect(await cargarReporte(cliente, '2026-12-01', '')).toEqual(filas);
    expect(cliente.consultar).toHaveBeenCalledWith(REPORTE, { desde: '2026-12-01' });
  });

  it('CA-8: probarConexion envía el host en variables y devuelve el booleano', async () => {
    const { probarConexion, PROBAR_CONEXION } = cargar();
    const cliente = { consultar: vi.fn().mockResolvedValue({ probarConexion: true }) };
    expect(await probarConexion(cliente, 'proveedor.origen.com')).toBe(true);
    expect(cliente.consultar).toHaveBeenCalledWith(PROBAR_CONEXION, { host: 'proveedor.origen.com' });
  });

  it('CA-9: los errores del servidor se propagan para mostrarlos con textContent', async () => {
    const { cambiarRol } = cargar();
    const cliente = { consultar: vi.fn().mockRejectedValue(new Error('No podés cambiar tu propio rol')) };
    await expect(cambiarRol(cliente, '1', 'ADMIN')).rejects.toThrow('No podés cambiar tu propio rol');
  });

  it('CA-10: admin.html carga graphql.js antes que admin.js, sin credenciales de prueba ni diagnóstico', () => {
    const html = fs.readFileSync(RUTA_HTML, 'utf8');
    expect(html.indexOf('/js/graphql.js')).toBeGreaterThan(-1);
    expect(html.indexOf('/js/admin.js')).toBeGreaterThan(html.indexOf('/js/graphql.js'));
    expect(html).not.toMatch(/admin\/admin|cliente\/cliente|origen2024|cafe123|mozo123/);
    expect(html).not.toContain('btn-diagnostico');
    expect(html).not.toContain('form-password');
  });
});