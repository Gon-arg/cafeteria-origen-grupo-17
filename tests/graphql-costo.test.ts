import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { inicializarBase } from '../src/inicializar';

async function gql(query: string, variables?: Record<string, unknown>) {
  return request(app)
    .post('/graphql')
    .set('Content-Type', 'application/json')
    .send({ query, variables });
}

// Profundidad 6 (dentro del máximo), pero con listas anidadas: costo enorme.
const CONSULTA_ABUSIVA = `query Abusiva {
  pedidos { id estado
    items { cantidad producto { nombre } }
    mesa { numero pedidos { id estado items { cantidad producto { nombre } } } }
  }
}`;

// La consulta de barra.html: pedidos con ítems y mesa.
const CONSULTA_BARRA = `query Barra {
  pedidos { id estado
    items { cantidad producto { nombre } }
    mesa { numero }
  }
}`;

// El test pide productos: carga el catálogo en vez de depender de datos previos.
beforeAll(async () => {
  await inicializarBase();
});

describe('Falla 28: límite de resultados', () => {
  it('CA-5: productos respeta el limit pedido', async () => {
    const r = await gql('query { productos(limit: 3) { id } }');
    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.productos).toHaveLength(3);
  });

  it('CA-6: productos con limit 0 devuelve BAD_USER_INPUT', async () => {
    const r = await gql('query { productos(limit: 0) { id } }');
    expect(r.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
  });
});

describe('Falla 28: costo por operación', () => {
  it('CA-7: una consulta con listas anidadas es rechazada por costo', async () => {
    const r = await gql(CONSULTA_ABUSIVA);
    expect(r.body.data ?? null).toBeNull();
    expect(r.body.errors[0].extensions.code).toBe('TOO_MANY_REQUESTS');
  });

  it('CA-8: la consulta real de la barra no es rechazada por costo', async () => {
    const r = await gql(CONSULTA_BARRA);
    const codigos = (r.body.errors ?? []).map(
      (e: { extensions?: { code?: string } }) => e.extensions?.code,
    );
    expect(codigos).not.toContain('TOO_MANY_REQUESTS');
  });

  it('CA-9: una variable inválida no termina en INTERNAL_SERVER_ERROR', async () => {
    const r = await gql(
      'query P($limit: Int) { productos(limit: $limit) { id } }',
      { limit: 4.5 },
    );
    const codigo = r.body.errors[0].extensions.code;
    expect(codigo).not.toBe('INTERNAL_SERVER_ERROR');
  });
});