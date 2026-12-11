import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import * as db from '../src/db';
import { crearSesion } from './helpers';

afterAll(async () => {
  await db.pool.end();
});

// Toda la API vive en /graphql. Las únicas rutas REST son /api/salud,
// /api/csrf-token y la subida de imágenes.
describe('Migración completa: ya no existe la API REST', () => {
  it.each([
    '/api/productos',
    '/api/pedidos',
    '/api/reportes/facturacion',
    '/api/comentarios',
    '/api/auth/yo',
    '/api/admin/usuarios',
    '/api/admin/subir-archivo',
    '/api/_diagnostico',
  ])('CA-1: GET %s responde 404', async (ruta) => {
    const r = await request(app).get(ruta);
    expect(r.status).toBe(404);
  });

  it('CA-2: /api/salud sigue respondiendo ok (healthcheck de Docker)', async () => {
    const r = await request(app).get('/api/salud');
    expect(r.status).toBe(200);
    expect(r.body.ok).toBe(true);
  });

  it('CA-3: /api/csrf-token sigue existiendo: sin sesión 401, con sesión entrega el token', async () => {
    const anonimo = await request(app).get('/api/csrf-token');
    expect(anonimo.status).toBe(401);

    const sesion = await crearSesion('cliente');
    const r = await sesion.agente.get('/api/csrf-token');
    expect(r.status).toBe(200);
    expect(typeof r.body.token).toBe('string');
  });

  it('CA-4: la subida de imágenes sigue existiendo y exige autenticación', async () => {
    const r = await request(app).post('/api/admin/imagenes').send({});
    expect([401, 403]).toContain(r.status);
  });
});
