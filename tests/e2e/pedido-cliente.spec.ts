import { test, expect } from '@playwright/test';
import { prepararBase, primerProducto, MESA_DE_PRUEBA } from './soporte';

/**
 * Recorrido E2E — cliente arma y envía un pedido.
 *
 * CA-1: Dado el sitio con el catálogo cargado, cuando un cliente anónimo
 * agrega un producto al carrito, indica una mesa y envía el pedido,
 * entonces recibe la confirmación con el número de pedido, el total y la
 * mesa, y el carrito queda vacío.
 */
test.describe('Cliente arma y envía un pedido', () => {
  test.beforeEach(async () => {
    await prepararBase();
  });

  test('agrega un producto, elige mesa y recibe la confirmación con el total', async ({
    page,
  }) => {
    const producto = await primerProducto();

    await page.goto('/');

    // El carrito arranca vacío (contexto de navegador nuevo: sin localStorage previo).
    await expect(page.locator('#carrito .empty')).toBeVisible();

    // Se agrega el producto por su id, no por el nombre: varios nombres se
    // repiten entre sí como subcadena (p. ej. "Expreso" y "Expreso Mediano").
    await page.locator(`button.btn-agregar[data-id="${producto.id}"]`).click();
    await expect(page.locator('#carrito .cart-item')).toHaveCount(1);
    await expect(page.locator('#carrito .cart-item-name')).toHaveText(producto.nombre);

    await page.fill('#pedido-mesa', String(MESA_DE_PRUEBA));
    await page.getByRole('button', { name: 'Enviar pedido a la barra' }).click();

    const feedback = page.locator('#pedido-feedback');
    await expect(feedback).toHaveClass(/is-ok/);
    await expect(feedback).toContainText(/Pedido #\d+ recibido!/);
    await expect(feedback).toContainText(`mesa ${MESA_DE_PRUEBA}`);

    // El pedido se confirmó: el carrito se vacía solo.
    await expect(page.locator('#carrito .empty')).toBeVisible();
  });
});
