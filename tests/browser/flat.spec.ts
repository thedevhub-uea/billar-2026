import { test, expect } from '@playwright/test';
test.use({ launchOptions: { args: ['--disable-webgl'] } });
test('local IGNITE package metadata stays outside the frontend', async ({ request }) => {
  const response = await request.get('/.ignite/sdk/package.json', {
    headers: { Accept: 'application/json' },
  });
  expect([403, 404]).toContain(response.status());
});
test('warns about a future schema, preserves the backup and plays without WebGL', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() =>
    localStorage.setItem(
      'pocket-chaos:save',
      JSON.stringify({ engineVersion: 'future', schemaVersion: 99, revision: 0, data: {} }),
    ),
  );
  await page.locator('#language').click();
  await page.locator('#confirm').click();
  await expect(page.locator('#notice')).toContainText('Save damaged or incompatible');
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).some((k) => k.startsWith('pocket-chaos:save:quarantine:')),
    ),
  ).toBe(true);
  await page.locator('#run').click();
  await expect(page.locator('#issue')).toContainText('Compatibility');
  await page.locator('#place').click();
  await page.locator('#surface').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#angle')).toHaveValue('0.100');
  await page.keyboard.press('Space');
  await expect(page.locator('#skip')).toBeVisible();
});
