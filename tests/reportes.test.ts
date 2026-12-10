import './node-test-bootstrap';
import { before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app, anonimo, codigoError, crearSesion, graphql, prepararBase, productoPorNombre } from './helpers';

const REPORTE = 'query ReportePorOrigen($desde: String, $hasta: String) { reportePorOrigen(desde: $desde, hasta: $hasta) { origen unidades facturado } }';
const CREAR_PEDIDO = 'mutation CrearPedido($input: NuevoPedidoInput!) { crearPedido(input: $input) { id total } }';
type Fila = { origen: string; unidades: number; facturado: number };

async function filasReporte(): Promise<Fila[]> {
  const admin = await crearSesion('admin');
  const respuesta = await graphql(admin, REPORTE);
  assert.equal(codigoError(respuesta), undefined);
  return respuesta.body.data.reportePorOrigen as Fila[];
}

before(async () => {
  await prepararBase();
});

describe('Reportes GraphQL', () => {
  test('reportePorOrigen devuelve totales numéricos', async () => {
    const filas = await filasReporte();
    const facturado = filas.reduce((total, fila) => total + fila.facturado, 0);
    const unidades = filas.reduce((total, fila) => total + fila.unidades, 0);

    assert.ok(Number.isInteger(facturado));
    assert.ok(Number.isInteger(unidades));
    assert.ok(filas.every((fila) => typeof fila.origen === 'string'));
  });

  test('la facturación crece al crear un pedido', async () => {
    const producto = await productoPorNombre('Espresso Pocillo Brasil');
    const antes = await filasReporte();
    const admin = await crearSesion('admin');
    const pedido = await graphql(anonimo(), CREAR_PEDIDO, {
      input: { items: [{ productoId: producto.id, cantidad: 2 }] },
    });

    assert.equal(codigoError(pedido), undefined);
    assert.equal(pedido.body.data.crearPedido.total, producto.precio * 2);

    const despues = await graphql(admin, REPORTE);
    assert.equal(codigoError(despues), undefined);
    const filas = despues.body.data.reportePorOrigen as Fila[];
    const brasilAntes = antes.find((fila) => fila.origen === 'Brasil')?.facturado ?? 0;
    const brasilDespues = filas.find((fila) => fila.origen === 'Brasil')?.facturado ?? 0;
    assert.ok(brasilDespues >= brasilAntes + producto.precio * 2);
  });

  test('el reporte agrupa unidades y facturación por origen', async () => {
    const filas = await filasReporte();
    const origenes = ['Brasil', 'Colombia', 'Etiopía'];

    assert.ok(filas.every((fila) => origenes.includes(fila.origen)));
    assert.equal(new Set(filas.map((fila) => fila.origen)).size, filas.length);
    assert.ok(filas.every((fila) => Number.isInteger(fila.unidades) && Number.isInteger(fila.facturado)));
  });

  test('el reporte incluye el origen Brasil tras una venta', async () => {
    const producto = await productoPorNombre('Espresso Pocillo Brasil');
    const pedido = await graphql(anonimo(), CREAR_PEDIDO, {
      input: { items: [{ productoId: producto.id, cantidad: 1 }] },
    });
    assert.equal(codigoError(pedido), undefined);

    const filas = await filasReporte();
    assert.ok(filas.some((fila) => fila.origen === 'Brasil'));
  });
});

describe('Superficie HTTP que sigue en REST', () => {
  test('la página principal se sirve', async () => {
    const respuesta = await request(app).get('/');
    assert.equal(respuesta.status, 200);
    assert.ok(respuesta.text.includes('Origen'));
  });

  test('el panel de administración se sirve', async () => {
    const respuesta = await request(app).get('/admin.html');
    assert.equal(respuesta.status, 200);
  });

  test('GET /api/salud responde ok', async () => {
    const respuesta = await request(app).get('/api/salud');
    assert.equal(respuesta.status, 200);
    assert.equal(respuesta.body.ok, true);
  });
});
