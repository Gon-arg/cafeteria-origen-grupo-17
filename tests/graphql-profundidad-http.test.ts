import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app';

describe('Falla 27: profundidad máxima por HTTP', () => {
  it('CA-4: Apollo rechaza una consulta de profundidad 9', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({
        query:
          'query Profunda { pedido(id: "1") { mesa { pedidos { mesa { pedidos { mesa { pedidos { mesa { id } } } } } } } } }',
      });

    expect(r.body.data).toBeUndefined();
    expect(r.body.errors[0].message).toMatch(/profundidad/i);
  });

  it('CA-5: una consulta de profundidad 6 no es rechazada por profundidad', async () => {
    const r = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({
        query:
          'query Normal { pedido(id: "1") { mesa { pedidos { mesa { pedidos { id } } } } } }',
      });

    const mensajes = (r.body.errors ?? []).map(
      (e: { message: string }) => e.message,
    );
    expect(mensajes.join(' ')).not.toMatch(/profundidad/i);
  });
});