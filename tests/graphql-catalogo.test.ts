import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { inicializarBase } from '../src/inicializar';

describe('GraphQL - Catálogo', () => {
  beforeAll(async () => {
    await inicializarBase();
  });

  it('devuelve los 20 productos con sus datos y precios calculados', async () => {
    const respuesta = await request(app)
      .post('/graphql')
      .send({
        query: `
          query {
            productos {
              id
              tipo
              nombre
              tamanio
              gramosCafe
              variedad {
                nombre
                descripcion
              }
              precio
            }
          }
        `,
      });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.errors).toBeUndefined();

    const productos = respuesta.body.data.productos;

    expect(productos).toHaveLength(20);

    const brasil = productos.find(
      (producto: { nombre: string }) =>
        producto.nombre === 'Espresso Pocillo Brasil',
    );

    expect(brasil).toMatchObject({
      tipo: 'EXPRESO',
      nombre: 'Espresso Pocillo Brasil',
      tamanio: 'Pocillo',
      gramosCafe: 18,
      variedad: {
        nombre: 'Brasil',
      },
      precio: 5020,
    });

    expect(brasil.variedad.descripcion).toBeTruthy();
  });

  it('filtra productos por tipo', async () => {
    const respuesta = await request(app)
      .post('/graphql')
      .send({
        query: `
          query {
            productos(filtro: { tipo: EXPRESO }) {
              nombre
              tipo
            }
          }
        `,
      });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.errors).toBeUndefined();

    const productos = respuesta.body.data.productos;

    expect(productos).toHaveLength(9);
    expect(
      productos.every(
        (producto: { tipo: string }) => producto.tipo === 'EXPRESO',
      ),
    ).toBe(true);
  });

  it('filtra productos por origen', async () => {
    const respuesta = await request(app)
      .post('/graphql')
      .send({
        query: `
          query {
            productos(filtro: { origen: "Colombia" }) {
              nombre
              variedad {
                nombre
              }
            }
          }
        `,
      });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.errors).toBeUndefined();

    const productos = respuesta.body.data.productos;

    expect(productos).toHaveLength(6);
    expect(
      productos.every(
        (producto: { variedad: { nombre: string } }) =>
          producto.variedad.nombre === 'Colombia',
      ),
    ).toBe(true);
  });

  it('filtra productos por texto', async () => {
    const respuesta = await request(app)
      .post('/graphql')
      .send({
        query: `
          query {
            productos(filtro: { texto: "Muffin" }) {
              nombre
            }
          }
        `,
      });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.errors).toBeUndefined();
    expect(respuesta.body.data.productos).toHaveLength(1);
    expect(respuesta.body.data.productos[0].nombre).toBe(
      'Muffin de chocolate',
    );
  });

  it('obtiene un producto por id', async () => {
    const listado = await request(app)
      .post('/graphql')
      .send({
        query: `
          query {
            productos {
              id
              nombre
            }
          }
        `,
      });

    const producto = listado.body.data.productos.find(
      (item: { nombre: string }) =>
        item.nombre === 'Espresso Pocillo Brasil',
    );

    const respuesta = await request(app)
      .post('/graphql')
      .send({
        query: `
          query ObtenerProducto($id: ID!) {
            producto(id: $id) {
              id
              nombre
              precio
            }
          }
        `,
        variables: { id: producto.id },
      });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.errors).toBeUndefined();
    expect(respuesta.body.data.producto).toMatchObject({
      id: producto.id,
      nombre: 'Espresso Pocillo Brasil',
      precio: 5020,
    });
  });

  it('devuelve null cuando el producto no existe', async () => {
    const respuesta = await request(app)
      .post('/graphql')
      .send({
        query: `
          query {
            producto(id: "99999") {
              id
              nombre
            }
          }
        `,
      });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.errors).toBeUndefined();
    expect(respuesta.body.data.producto).toBeNull();
  });
});
