import { test, expect, type Page } from '@playwright/test';
test.setTimeout(120000);
const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('[name=quality]:checked')).toHaveValue('Low');
});
test.afterEach(() => expect(errors).toEqual([]));
const click = (page: Page, id: string) => page.locator('#' + id).click({ timeout: 15000 });
async function duel(page: Page, variant: string, level: string, style = 'classic') {
  await click(page, 'duel');
  for (const [name, value] of Object.entries({ variant, level, style }))
    await page.locator(`[name=${name}][value=${value}]`).check();
  await click(page, 'play');
  await expect(page.locator('#surface')).toHaveAttribute('data-ready', 'true', { timeout: 30000 });
}
test('graphics gate, real canvas, cameras, pointer placement and settings', async ({ page }) => {
  await page.screenshot({ path: 'output/playwright/gate.png' });
  await click(page, 'confirm');
  await duel(page, 'eight', 'normal');
  await page.screenshot({ path: 'output/playwright/break.png' });
  const marker = page.locator('#zone polygon');
  const box = (await marker.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator('#shoot')).toBeVisible();
  if (await page.locator('#camera').isVisible()) await page.locator('#camera').selectOption('0');
  await page.screenshot({ path: 'output/playwright/table.png' });
  await click(page, 'pause');
  await click(page, 'save');
  await click(page, 'settings');
  await page.locator('[value=Medium]').check();
  await click(page, 'apply');
  await page.reload();
  await expect(page.locator('[name=quality]:checked')).toHaveValue('Medium');
  await click(page, 'language');
  await expect(page.locator('#confirm')).toHaveText('Enter game');
});

test('mobile layout, keyboard access and blocked storage', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('Storage disabled');
      },
    }),
  );
  await page.reload();
  await page.screenshot({ path: 'output/playwright/mobile.png' });
  await page.locator('#confirm').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#progress')).toHaveText(
    'El progreso se pierde al cerrar o salir de esta página.',
  );
  await click(page, 'duel');
  await expect(page.locator('#play')).toBeInViewport();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(390);
});

test('free play also waits for an explicit profile and mounts the sandbox', async ({ page }) => {
  await click(page, 'confirm');
  await expect(page.locator('canvas')).toHaveCount(0);
  await click(page, 'sandbox');
  await expect(page.locator('#ui button').first()).toBeAttached({ timeout: 30000 });
  await expect(page.locator('#problem')).toHaveCount(0);
});
