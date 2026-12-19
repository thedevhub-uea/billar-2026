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
