import { expect, test } from '@playwright/test';

test('real IGNITE CPU Worker responds while the page remains responsive', async ({ page }) => {
  await page.goto('/tests/browser/worker-harness.html');
  await page.locator('#run').click();
  await expect(page.locator('#result')).not.toHaveText('running', { timeout: 2_100 });
  const result = JSON.parse((await page.locator('#result').textContent()) || '{}') as {
    ok: boolean;
    realWorker: boolean;
    heartbeats: number;
    simulations: number;
    decision: { validation: string; action: { shot: { power: number } } };
  };
  expect(result.ok).toBe(true);
  expect(result.realWorker).toBe(true);
  expect(result.heartbeats).toBeGreaterThan(0);
  expect(result.simulations).toBeGreaterThan(0);
  expect(result.decision.action.shot.power).toBeGreaterThan(0);
  expect(['executable', 'simulated', 'rules-legal']).toContain(result.decision.validation);
});

test('real Worker rejects invalid messages with a typed error response', async ({ page }) => {
  await page.goto('/tests/browser/worker-harness.html');
  const response = await page.evaluate(async () => {
    const harness = window as unknown as Window & {
      runInvalidWorkerRequest: () => Promise<{ type: string; message?: string }>;
    };
    return harness.runInvalidWorkerRequest();
  });
  expect(response.type).toBe('error');
  expect(response.message).toMatch(/invalid/i);
});

test('timeout terminates a stuck Worker and returns only an executable fallback', async ({
  page,
}) => {
  await page.goto('/tests/browser/worker-harness.html');
  const result = await page.evaluate(async () => {
    const harness = window as unknown as Window & {
      runTimeoutFallback: () => Promise<{ decision: { validation: string }; terminated: boolean }>;
    };
    return harness.runTimeoutFallback();
  });
  expect(result.terminated).toBe(true);
  expect(result.decision.validation).toBe('executable');
});
