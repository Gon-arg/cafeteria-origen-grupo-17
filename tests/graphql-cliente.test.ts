import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const RUTA = path.resolve(__dirname, '../src/public/js/graphql.js');

type Variables = Record<string, unknown>;
type Cliente = {
  consultar: (operacion: string, variables?: Variables) => Promise<unknown>;
};
type ErrorCliente = Error & { code?: string };

/** Se carga dentro de cada test: si el archivo no existe, falla ese test. */
function cargar(): Cliente {
  return createRequire(RUTA)(RUTA) as Cliente;
}

const CONSULTA = `query Productos { productos { id nombre precio } }`;
const MUTACION = `mutation CrearResena($texto: String!, $puntaje: Int!) {
  crearResena(texto: $texto, puntaje: $puntaje) { id }
}`;

function respuesta(cuerpo: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => cuerpo,
  };
}

const fetchMock = vi.fn();
const documento = { cookie: '' };

function cuerpoEnviado(llamada: number): Record<string, unknown> {
  const opciones = fetchMock.mock.calls[llamada]?.[1] as { body: string };
  return JSON.parse(opciones.body) as Record<string, unknown>;
}

function opcionesEnviadas(llamada: number) {
  return fetchMock.mock.calls[llamada]?.[1] as {
    method: string;
    credentials: string;
    headers: Record<string, string>;
    body: string;
  };
}

async function fallo(promesa: Promise<unknown>): Promise<ErrorCliente> {
  try {
    await promesa;
  } catch (error) {
    return error as ErrorCliente;
  }
  throw new Error('Se esperaba que la consulta fallara.');
}

beforeEach(() => {
  fetchMock.mockReset();
  documento.cookie = '';
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('document', documento);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Cliente GraphQL del front (public/js/graphql.js)', () => {
  it('CA-1: envía un POST a /graphql con JSON, query y variables', async () => {
    fetchMock.mockResolvedValue(respuesta({ data: { productos: [] } }));

    await cargar().consultar(CONSULTA, { a: 1 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/graphql');
    const opciones = opcionesEnviadas(0);
    expect(opciones.method).toBe('POST');
    expect(opciones.credentials).toBe('same-origin');
    expect(opciones.headers['Content-Type']).toBe('application/json');
    expect(cuerpoEnviado(0)).toMatchObject({
      query: CONSULTA,
      variables: { a: 1 },
    });
  });

  it('CA-2: devuelve data cuando la respuesta no trae errors', async () => {
    fetchMock.mockResolvedValue(
      respuesta({ data: { productos: [{ id: '1', nombre: 'Expreso' }] } }),
    );

    const data = await cargar().consultar(CONSULTA);

    expect(data).toEqual({ productos: [{ id: '1', nombre: 'Expreso' }] });
  });

  it('CA-3: con errors rechaza con el message y el code, aunque el HTTP sea 200', async () => {
    fetchMock.mockResolvedValue(
      respuesta({
        data: null,
        errors: [
          {
            message: 'La cantidad debe estar entre 1 y 20',
            extensions: { code: 'BAD_USER_INPUT' },
          },
        ],
      }),
    );

    const error = await fallo(cargar().consultar(MUTACION, { texto: 'x', puntaje: 3 }));

    expect(error.message).toBe('La cantidad debe estar entre 1 y 20');
    expect(error.code).toBe('BAD_USER_INPUT');
  });

  it('CA-4: rechaza una operación sin nombre sin llamar a la red', async () => {
    const error = await fallo(cargar().consultar('{ productos { id } }'));

    expect(error.message).toMatch(/nombre/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('CA-5: los valores del usuario viajan en variables y el texto de la consulta no cambia', async () => {
    fetchMock.mockResolvedValue(respuesta({ data: { crearResena: { id: '1' } } }));
    const texto = `") { id } } mutation X { logout } #`;

    await cargar().consultar(MUTACION, { texto, puntaje: 5 });

    const cuerpo = cuerpoEnviado(0);
    expect(cuerpo.query).toBe(MUTACION);
    expect(cuerpo.variables).toEqual({ texto, puntaje: 5 });
  });

  it('CA-6: con cookie csrf-token la envía en la cabecera y en el body', async () => {
    documento.cookie = 'otra=1; csrf-token=abc123';
    fetchMock.mockResolvedValue(respuesta({ data: { ok: true } }));

    await cargar().consultar(CONSULTA);

    expect(opcionesEnviadas(0).headers['X-CSRF-Token']).toBe('abc123');
    expect(cuerpoEnviado(0)._csrf).toBe('abc123');
  });

  it('CA-7: sin cookie de CSRF no manda token ni hace peticiones extra', async () => {
    fetchMock.mockResolvedValue(respuesta({ data: { ok: true } }));

    await cargar().consultar(CONSULTA);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(opcionesEnviadas(0).headers['X-CSRF-Token']).toBeUndefined();
    expect(cuerpoEnviado(0)._csrf).toBeUndefined();
  });

  it('CA-8: ante un 403 de CSRF pide el token y reintenta una sola vez', async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta({ error: 'Token CSRF inválido o ausente.' }, 403))
      .mockResolvedValueOnce(respuesta({ token: 'nuevo-token' }))
      .mockResolvedValueOnce(respuesta({ data: { crearResena: { id: '7' } } }));

    const data = await cargar().consultar(MUTACION, { texto: 'hola', puntaje: 4 });

    expect(data).toEqual({ crearResena: { id: '7' } });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/csrf-token');
    expect(opcionesEnviadas(2).headers['X-CSRF-Token']).toBe('nuevo-token');
    expect(cuerpoEnviado(2)._csrf).toBe('nuevo-token');
  });

  it('CA-9: si el reintento también da 403, rechaza y no entra en un bucle', async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta({ error: 'Token CSRF inválido o ausente.' }, 403))
      .mockResolvedValueOnce(respuesta({ token: 'nuevo-token' }))
      .mockResolvedValueOnce(respuesta({ error: 'Token CSRF inválido o ausente.' }, 403));

    const error = await fallo(cargar().consultar(MUTACION, { texto: 'hola', puntaje: 4 }));

    expect(error.message).toBe('Token CSRF inválido o ausente.');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('CA-10: si la red falla rechaza con un mensaje en castellano', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    const error = await fallo(cargar().consultar(CONSULTA));

    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.message).toMatch(/conectar/i);
    expect(error.message).not.toMatch(/Failed to fetch/);
  });

  it('CA-11: si la respuesta no es JSON rechaza con un mensaje genérico', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => {
        throw new SyntaxError('Unexpected token <');
      },
    });

    const error = await fallo(cargar().consultar(CONSULTA));

    expect(error.message).toMatch(/respuesta/i);
    expect(error.message).not.toMatch(/Unexpected token/);
  });

  it('CA-12: un error HTTP fuera de GraphQL usa el mensaje del servidor', async () => {
    fetchMock.mockResolvedValue(
      respuesta({ error: 'Origen de la petición no permitido.' }, 403),
    );
    documento.cookie = 'csrf-token=abc';

    const error = await fallo(cargar().consultar(CONSULTA));

    expect(error.message).toBe('Origen de la petición no permitido.');
  });

  it('CA-13: el módulo no usa innerHTML, eval ni new Function', () => {
    const fuente = fs.readFileSync(RUTA, 'utf8');

    expect(fuente).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML/);
    expect(fuente).not.toMatch(/\beval\s*\(|new\s+Function\s*\(/);
  });
});