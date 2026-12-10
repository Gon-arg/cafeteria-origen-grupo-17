import './node-test-bootstrap';
import { before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  anonimo,
  codigoError,
  crearSesion,
  graphql,
  prepararBase,
  productoPorNombre,
} from './helpers';

const CREAR_PEDIDO = 'mutation CrearPedido($input: NuevoPedidoInput!) { crearPedido(input: $input) { id estado total mesa { numero } items { cantidad subtotal producto { id nombre precio } } } }';
const PEDIDOS = 'query Pedidos { pedidos { id estado } }';
const PEDIDO = 'query Pedido($id: ID!) { pedido(id: $id) { id estado total mesa { numero } items { cantidad subtotal producto { nombre } } } }';
const CAMBIAR_ESTADO = 'mutation CambiarEstado($id: ID!, $estado: EstadoPedido!) { cambiarEstadoPedido(id: $id, estado: $estado) { id estado } }';

async function crearPedido(input: Record<string, unknown>) {
  const respuesta = await graphql(anonimo(), CREAR_PEDIDO, { input });
  assert.equal(codigoError(respuesta), undefined);
  return respuesta.body.data.crearPedido as {
    id: string;
    estado: string;
    total: number;
    mesa: { numero: number } | null;
    items: Array<{ cantidad: number; subtotal: number; producto: { nombre: string } }>;
  };
}

before(async () => {
  await prepararBase();
});

describe('Pedidos GraphQL', () => {
  test('crearPedido calcula el total y devuelve los ítems', async () => {
    const espresso = await productoPorNombre('Espresso Pocillo Colombia');
    const muffin = await productoPorNombre('Muffin de chocolate');

    const pedido = await crearPedido({
      mesaId: 3,
      items: [
        { productoId: espresso.id, cantidad: 2 },
        { productoId: muffin.id, cantidad: 1 },
      ],
    });

    assert.equal(pedido.estado, 'PENDIENTE');
    assert.equal(pedido.mesa?.numero, 3);
    assert.equal(pedido.total, espresso.precio * 2 + muffin.precio);
    assert.equal(pedido.items.length, 2);
  });

  test('el total suma precio por cantidad', async () => {
    const filtrado = await productoPorNombre('Filtrado Taza grande Brasil');
    const pedido = await crearPedido({
      items: [{ productoId: filtrado.id, cantidad: 3 }],
    });

    assert.equal(pedido.total, filtrado.precio * 3);
    assert.equal(pedido.items[0].subtotal, filtrado.precio * 3);
  });

  test('pedidos lista la cola para el personal', async () => {
    const uno = await crearPedido({ items: [{ productoId: (await productoPorNombre('Espresso Pocillo Brasil')).id, cantidad: 1 }] });
    const dos = await crearPedido({ items: [{ productoId: (await productoPorNombre('Muffin de chocolate')).id, cantidad: 1 }] });
    const barista = await crearSesion('barista');
    const respuesta = await graphql(barista, PEDIDOS);

    assert.equal(codigoError(respuesta), undefined);
    const ids = (respuesta.body.data.pedidos as Array<{ id: string }>).map((pedido) => pedido.id);
    assert.ok(ids.includes(uno.id));
    assert.ok(ids.includes(dos.id));
  });

  test('pedido(id) devuelve el pedido con la mesa y sus ítems', async () => {
    const producto = await productoPorNombre('Espresso Taza grande Etiopía');
    const creado = await crearPedido({
      mesaId: 7,
      items: [{ productoId: producto.id, cantidad: 1 }],
    });

    const respuesta = await graphql(anonimo(), PEDIDO, { id: creado.id });
    assert.equal(codigoError(respuesta), undefined);
    assert.equal(respuesta.body.data.pedido.id, creado.id);
    assert.equal(respuesta.body.data.pedido.mesa.numero, 7);
    assert.equal(respuesta.body.data.pedido.items[0].producto.nombre, producto.nombre);
    assert.equal(respuesta.body.data.pedido.total, producto.precio);
  });

  test('barista puede avanzar el estado del pedido', async () => {
    const producto = await productoPorNombre('Espresso Pocillo Colombia');
    const creado = await crearPedido({
      mesaId: 2,
      items: [{ productoId: producto.id, cantidad: 1 }],
    });
    const barista = await crearSesion('barista');

    const respuesta = await graphql(barista, CAMBIAR_ESTADO, {
      id: creado.id,
      estado: 'EN_PREPARACION',
    });

    assert.equal(codigoError(respuesta), undefined);
    assert.equal(respuesta.body.data.cambiarEstadoPedido.estado, 'EN_PREPARACION');
  });
});
