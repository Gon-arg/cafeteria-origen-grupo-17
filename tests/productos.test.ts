import './node-test-bootstrap';
import { before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { anonimo, codigoError, graphql, prepararBase, productoPorNombre } from './helpers';

const PRODUCTOS = 'query Productos { productos(limit: 100) { id tipo nombre tamanio gramosCafe variedad { nombre descripcion } precio } }';
const PRODUCTOS_TIPO = 'query ProductosPorTipo($tipo: TipoProducto!) { productos(filtro: { tipo: $tipo }, limit: 100) { tipo nombre } }';
const PRODUCTOS_ORIGEN = 'query ProductosPorOrigen($origen: String!) { productos(filtro: { origen: $origen }, limit: 100) { nombre variedad { nombre } } }';
const PRODUCTO = 'query Producto($id: ID!) { producto(id: $id) { id tipo nombre precio } }';

before(async () => {
  await prepararBase();
});

describe('Catálogo GraphQL', () => {
  test('productos devuelve el catálogo completo', async () => {
    const respuesta = await graphql(anonimo(), PRODUCTOS);

    assert.equal(codigoError(respuesta), undefined);
    assert.equal(respuesta.body.data.productos.length, 20);
  });

  test('el catálogo incluye los orígenes y la pastelería', async () => {
    const respuesta = await graphql(anonimo(), PRODUCTOS);
    const nombres = (respuesta.body.data.productos as Array<{ nombre: string }>).map((p) => p.nombre);

    assert.ok(nombres.includes('Espresso Pocillo Colombia'));
    assert.ok(nombres.includes('Filtrado Taza grande Etiopía'));
    assert.ok(nombres.includes('Muffin de chocolate'));
    assert.ok(nombres.includes('Porción de torta selva negra'));
  });

  test('filtra los 9 espressos por el enum EXPRESO', async () => {
    const respuesta = await graphql(anonimo(), PRODUCTOS_TIPO, { tipo: 'EXPRESO' });

    assert.equal(codigoError(respuesta), undefined);
    assert.equal(respuesta.body.data.productos.length, 9);
    assert.ok(respuesta.body.data.productos.every((p: { tipo: string }) => p.tipo === 'EXPRESO'));
  });

  test('filtra los 2 productos de pastelería', async () => {
    const respuesta = await graphql(anonimo(), PRODUCTOS_TIPO, { tipo: 'PASTELERIA' });

    assert.equal(codigoError(respuesta), undefined);
    assert.equal(respuesta.body.data.productos.length, 2);
  });

  test('filtra por origen', async () => {
    const respuesta = await graphql(anonimo(), PRODUCTOS_ORIGEN, { origen: 'Colombia' });

    assert.equal(codigoError(respuesta), undefined);
    assert.equal(respuesta.body.data.productos.length, 6);
    assert.ok(respuesta.body.data.productos.every((p: { variedad: { nombre: string } }) => p.variedad.nombre === 'Colombia'));
  });

  test('precio incluye el costo del café y el precio base', async () => {
    const brasil = await productoPorNombre('Espresso Pocillo Brasil');
    assert.equal(brasil.precio, 5020);
  });

  test('respeta los precios establecidos para los productos del parcial', async () => {
    const respuesta = await graphql(anonimo(), PRODUCTOS);
    const precios = Object.fromEntries(
      (respuesta.body.data.productos as Array<{ nombre: string; precio: number }>).map((p) => [p.nombre, p.precio]),
    ) as Record<string, number>;

    assert.equal(precios['Espresso Pocillo Brasil'], 5020);
    assert.equal(precios['Espresso Taza grande Etiopía'], 11140);
    assert.equal(precios['Filtrado Pocillo Brasil'], 4040);
    assert.equal(precios['Filtrado Taza grande Etiopía'], 9200);
    assert.equal(precios['Muffin de chocolate'], 2500);
    assert.equal(precios['Porción de torta selva negra'], 4200);
  });

  test('producto(id) devuelve el producto pedido', async () => {
    const brasil = await productoPorNombre('Espresso Pocillo Brasil');
    const respuesta = await graphql(anonimo(), PRODUCTO, { id: brasil.id });

    assert.equal(codigoError(respuesta), undefined);
    assert.deepEqual(respuesta.body.data.producto, {
      id: brasil.id,
      tipo: 'EXPRESO',
      nombre: 'Espresso Pocillo Brasil',
      precio: 5020,
    });
  });

  test('producto(id) inexistente devuelve null según el esquema', async () => {
    const respuesta = await graphql(anonimo(), PRODUCTO, { id: '99999' });

    assert.equal(codigoError(respuesta), undefined);
    assert.equal(respuesta.body.data.producto, null);
  });
});
