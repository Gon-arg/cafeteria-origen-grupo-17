/**
 * Soporte para los recorridos E2E (Playwright).
 *
 * Habla con la API real por HTTP, igual que cualquier cliente: no importa
 * código del server. Las mutaciones `resetear` y `sembrar` solo existen con
 * NODE_ENV=test (src/graphql/entorno-test.ts), así que estos recorridos
 * TIENEN que correr contra la app de test (`npm run e2e:up`), nunca contra
 * desarrollo ni producción.
 */

const PUERTO = Number(process.env.APP_PORT || 8081);
export const BASE_URL = process.env.BASE_URL || `http://localhost:${PUERTO}`;

/** Usuario y contraseña de prueba que siembra `sembrarBase()` (src/sembrar.ts). */
export const USUARIO_BARISTA = 'barista_test';
export const CLAVE_BARISTA = process.env.TEST_PASSWORD_BARISTA || 'Barista-Test-2026!';

/** Mesa usada en los dos recorridos (la misma del ejemplo del TP). */
export const MESA_DE_PRUEBA = 4;

interface ErrorGraphQL {
  message: string;
  extensions?: { code?: string };
}

interface RespuestaGraphQL<T> {
  data: T | null;
  errors?: ErrorGraphQL[];
}

async function graphql<T>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const res = await fetch(`${BASE_URL}/graphql`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const cuerpo = (await res.json()) as unknown as RespuestaGraphQL<T>;

  if (cuerpo.errors && cuerpo.errors.length > 0) {
    throw new Error(`Error GraphQL (${BASE_URL}/graphql): ${cuerpo.errors[0].message}`);
  }
  if (!cuerpo.data) {
    throw new Error(`La respuesta de ${BASE_URL}/graphql no trajo data.`);
  }
  return cuerpo.data;
}

/**
 * Vacía y vuelve a cargar la base de test (catálogo, mesas 1..10 y los
 * usuarios BARISTA/CLIENTE de prueba). Se llama antes de cada recorrido,
 * para que ninguno dependa del orden en que corren ni de datos de otro.
 */
export async function prepararBase(): Promise<void> {
  await graphql('mutation ResetearE2E { resetear }');
  await graphql('mutation SembrarE2E { sembrar }');
}

interface ProductoDePrueba {
  id: string;
  nombre: string;
}

/** Primer producto del catálogo recién sembrado: alcanza para armar un pedido. */
export async function primerProducto(): Promise<ProductoDePrueba> {
  const data = await graphql<{ productos: ProductoDePrueba[] }>(
    'query ProductosE2E { productos(limit: 1) { id nombre } }',
  );
  const [producto] = data.productos;
  if (!producto) throw new Error('El catálogo recién sembrado no tiene productos.');
  return producto;
}

interface PedidoDePrueba {
  id: string;
  estado: string;
}

/**
 * Crea un pedido PENDIENTE directamente por la API (sin pasar por el sitio),
 * para los recorridos que arrancan con un pedido ya esperando en la cola.
 */
export async function crearPedidoDePrueba(
  mesaId: number = MESA_DE_PRUEBA,
): Promise<PedidoDePrueba> {
  const producto = await primerProducto();
  const data = await graphql<{ crearPedido: PedidoDePrueba }>(
    `mutation CrearPedidoE2E($input: NuevoPedidoInput!) {
      crearPedido(input: $input) { id estado }
    }`,
    { input: { mesaId, items: [{ productoId: producto.id, cantidad: 1 }] } },
  );
  return data.crearPedido;
}

/** Estado actual de un pedido, consultado sin sesión (como lo haría el cliente). */
export async function estadoDePedido(id: string): Promise<string> {
  const data = await graphql<{ pedido: { estado: string } | null }>(
    'query PedidoE2E($id: ID!) { pedido(id: $id) { estado } }',
    { id },
  );
  if (!data.pedido) throw new Error(`El pedido ${id} no existe.`);
  return data.pedido.estado;
}
