import { test, expect } from '@playwright/test';
import {
  prepararBase,
  crearPedidoDePrueba,
  estadoDePedido,
  USUARIO_BARISTA,
  CLAVE_BARISTA,
} from './soporte';

/**
 * Recorrido E2E — la barista atiende la cola.
 *
 * CA-2: Dado un pedido PENDIENTE y una barista con sesión iniciada, cuando
 * entra a la cola de la barra y lo hace avanzar dos veces (a EN_PREPARACION
 * y a LISTO), entonces el pedido sale de la cola (que solo muestra
 * PENDIENTE/EN_PREPARACION) y su estado real pasa a LISTO.
 *
 * El pedido se crea directo por la API (no por el sitio): este recorrido
 * prueba la pantalla de la barra, no el alta del pedido — eso ya lo cubre
 * "Cliente arma y envía un pedido".
 */
test.describe('La barista atiende la cola', () => {
  test.beforeEach(async () => {
    await prepararBase();
  });

  test('ve el pedido pendiente, lo pasa a preparación y lo marca como listo', async ({
    page,
  }) => {
    const pedido = await crearPedidoDePrueba();
    expect(pedido.estado).toBe('PENDIENTE');

    // Login como barista desde el panel (misma sesión y cookie que usará
    // después la pantalla de la barra).
    await page.goto('/admin.html');
    await page.fill('#login-usuario', USUARIO_BARISTA);
    await page.fill('#login-password', CLAVE_BARISTA);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.locator('#vista-panel')).toBeVisible();

    await page.goto('/barra.html');
    const tarjeta = page.locator('article.card', { hasText: `Pedido #${pedido.id}` });
    await expect(tarjeta).toBeVisible();
    await expect(tarjeta).toContainText('Pendiente');

    await tarjeta.getByRole('button', { name: 'Empezar a preparar' }).click();
    await expect(tarjeta).toContainText('En preparación');

    await tarjeta.getByRole('button', { name: 'Marcar como listo' }).click();
    await expect(
      page.locator('article.card', { hasText: `Pedido #${pedido.id}` }),
    ).toHaveCount(0);

    // La cola ya no lo muestra: se confirma contra la API real que el
    // estado efectivamente quedó en LISTO (no solo que desapareció de la UI).
    expect(await estadoDePedido(pedido.id)).toBe('LISTO');
  });
});
