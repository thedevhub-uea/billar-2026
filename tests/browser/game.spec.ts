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

for (const variant of ['eight', 'nine'])
  test(
    variant + ' hot-seat offline, reload the second player, finish and rematch',
    async ({ page, context }) => {
      let sockets = 0;
      page.on('websocket', (ws) => {
        // Vite reconnects its own HMR socket on the development-only reload.
        const url = new URL(ws.url());
        if (url.host === '127.0.0.1:4174' && url.pathname === '/' && url.searchParams.has('token'))
          return;
        sockets++;
      });
      await click(page, 'confirm');
      await click(page, 'local');
      await page.locator('#p1').fill('<img>');
      await click(page, 'play');
      await expect(page.locator('#rules')).toContainText('nombres');
      await page.locator('#p1').fill('Lucía');
      await page.locator('#p2').fill('Alex');
      await page.locator('[name=variant][value=' + variant + ']').check();
      await page.locator('[name=style][value=chaos]').check();
      await click(page, 'play');
      await expect(page.locator('#surface')).toHaveAttribute('data-ready', 'true', {
        timeout: 30000,
      });
      const state = () =>
        page.evaluate(() => JSON.parse(localStorage.getItem('pocket.hotseat.v1')!).game);
      for (let i = 0; i < 12; i++) {
        await page.locator('#place,#shoot').first().waitFor();
        await expect(page.locator('.side.active b')).toHaveText(i % 2 ? 'Alex' : 'Lucía');
        if (i === 1) {
          const game = await state();
          await click(page, 'pause');
          await click(page, 'save');
          await page.reload();
          await click(page, 'confirm');
          await click(page, 'local');
          await click(page, 'resumeLocal');
          await expect(page.locator('#surface')).toHaveAttribute('data-ready', 'true', {
            timeout: 30000,
          });
          expect(await state()).toEqual(game);
          await context.setOffline(true);
        }
        if (await page.locator('#place').count()) await click(page, 'place');
        await page.locator('#power').fill(i ? '15' : '85');
        await click(page, 'shoot');
        await click(page, 'skip');
        await page.keyboard.press('Space');
        expect((await state()).shotCount).toBe(i + 1);
      }
      await expect(page.locator('#dialog')).toBeVisible();
      for (const seat of ['player', 'cpu']) expect((await state()).sides[seat].shots).toBe(6);
      expect(await page.evaluate(() => performance.getEntriesByName('pocket:cpu').length)).toBe(0);
      await click(page, 'again');
      await expect(page.locator('#place')).toBeVisible();
      expect((await state()).shotCount).toBe(0);
      await click(page, 'pause');
      await click(page, 'save');
      await expect(page.locator('#resume')).toBeDisabled();
      expect(sockets).toBe(0);
    },
  );
test.afterEach(() => expect(errors).toEqual([]));
const click = (page: Page, id: string) => page.locator('#' + id).click({ timeout: 15000 });
async function duel(page: Page, variant: string, level: string, style = 'classic') {
  await click(page, 'duel');
  for (const [name, value] of Object.entries({ variant, level, style }))
    await page.locator(`[name=${name}][value=${value}]`).check();
  await page.locator('summary').click();
  await page.locator('#seed').fill('acceptance');
  await click(page, 'play');
  await expect(page.locator('#camera')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('#surface')).toHaveAttribute('data-ready', 'true', { timeout: 30000 });
}
async function skip(page: Page) {
  await page.locator('#skip,#shoot,#place,#again,#next').first().waitFor({ timeout: 12000 });
  while (await page.locator('#skip').count()) {
    await click(page, 'skip');
    await page.locator('#skip,#shoot,#place,#again,#next').first().waitFor({ timeout: 12000 });
  }
}
async function shoot(page: Page, power: number, angle = 0) {
  await page.locator('#angle').fill(String(angle));
  await page.locator('#power').focus();
  await page.keyboard.press('Home');
  if (power > 3) await page.locator('#power').fill(String(power));
  await click(page, 'shoot');
  await skip(page);
}
test.use({ channel: 'chromium' });
test.describe('deterministic games on the public table', () => {
  for (const variant of ['eight', 'nine'])
    test(
      variant + ' from public break through CPU victory, reload and rematch',
      async ({ page }) => {
        await click(page, 'confirm');
        await duel(page, variant, 'hard');
        await click(page, 'place');
        await click(page, 'pause');
        await click(page, 'save');
        await page.reload();
        await click(page, 'confirm');
        await click(page, 'resume');
        await expect(page.locator('#status')).toContainText(
          variant === 'eight' ? 'Bola 8' : 'Bola 9',
        );
        for (let i = 0; i < 38 && !(await page.locator('#again').count()); i++) {
          if (await page.locator('#place').count()) await click(page, 'place');
          await shoot(page, i === 0 ? 85 : 3);
        }
        await expect(page.locator('#heading')).toHaveText('Derrota');
        const metrics = await page.evaluate(() =>
          performance.getEntriesByName('pocket:cpu').map((m) => (m as PerformanceMark).detail),
        );
        expect(metrics.length).toBeGreaterThan(0);
        expect(metrics.every((m) => m.reason === 'done' && m.simulations > 0 && m.ms < 2000)).toBe(
          true,
        );
        await click(page, 'again');
        await click(page, 'pause');
        await click(page, 'restart');
        await expect(page.locator('#place')).toBeVisible();
        await click(page, 'pause');
        await click(page, 'quit');
        await click(page, 'decline');
        await expect(page.locator('#dialog')).toBeVisible();
        await click(page, 'quit');
        await click(page, 'accept');
        await expect(page.locator('#resume')).toBeDisabled();
      },
    );
  for (const variant of ['eight', 'nine'])
    test(variant + ' legal human finish from a late save', async ({ page }) => {
      await click(page, 'confirm');
      await duel(page, variant, 'easy');
      await click(page, 'place');
      await page.evaluate((variant) => {
        const key = 'pocket-chaos:save';
        const save = JSON.parse(localStorage.getItem(key)!);
        const game = save.data.game;
        game.isBreak = false;
        game.shotCount = 10;
        if (variant === 'eight') game.rulesState.groups = { player: 'solids', cpu: 'stripes' };
        for (const b of game.physics.balls) {
          b.potted = b.id !== 0 && b.id !== (variant === 'eight' ? 8 : 9);
          if (!b.potted) b.pos = { x: 0, z: b.id ? -0.3 : 0.3 };
        }
        localStorage.setItem(key, JSON.stringify(save));
      }, variant);
      await page.reload();
      await click(page, 'confirm');
      await click(page, 'resume');
      await shoot(page, 42, -90);
      await expect(page.locator('#heading')).toHaveText('¡Victoria!');
      await click(page, 'exit');
      await expect(page.locator('#duel')).toBeVisible();
    });
});

for (const variant of ['eight', 'nine'])
  test(
    variant + ' Chaos scores alternate, survive reload and finish on equal shots',
    async ({ page }) => {
      await click(page, 'confirm');
      await duel(page, variant, 'normal', 'chaos');
      const state = () =>
        page.evaluate(() => JSON.parse(localStorage.getItem('pocket-chaos:save')!).data.game);
      for (let i = 0; i < 6; i++) {
        if (await page.locator('#place').count()) await click(page, 'place');
        await shoot(page, i ? 3 : 85);
        const g = await state();
        expect(g.sides.player.shots).toBe(i + 1);
        expect(g.sides.cpu.shots).toBe(i + 1);
        if (i === 1) {
          await click(page, 'score');
          await expect(page.locator('#dialog details')).toHaveAttribute('open', '');
          await click(page, 'save');
          await page.reload();
          await click(page, 'confirm');
          await click(page, 'resume');
          expect((await state()).sides).toEqual(g.sides);
        }
      }
      const g = await state();
      expect(g.phase).toBe('game_over');
      expect(g.winner).toBe(
        g.sides.player.score === g.sides.cpu.score
          ? null
          : g.sides.player.score > g.sides.cpu.score
            ? 'player'
            : 'cpu',
      );
      await expect(page.locator('#dialog')).toBeVisible();
    },
  );
test('Run reveals a foul, pays reward once, advances and restores the new round', async ({
  page,
}) => {
  await click(page, 'confirm');
  await click(page, 'run');
  await click(page, 'place');
  await shoot(page, 3);
  await expect(page.locator('#status')).toContainText('Sin contacto');
  await expect(page.locator('#place')).toBeVisible();
  await click(page, 'place');
  await page.evaluate(() => {
    const k = 'pocket-chaos:save',
      save = JSON.parse(localStorage.getItem(k)!);
    const game = save.data.game;
    game.run.score = 250;
    game.run.coins = 10;
    for (const b of game.physics.balls) {
      b.potted = b.id > 1;
      if (!b.potted) b.pos = { x: 0, z: b.id ? -0.3 : 0.3 };
    }
    localStorage.setItem(k, JSON.stringify(save));
  });
  await page.reload();
  await click(page, 'confirm');
  await click(page, 'resume');
  await shoot(page, 42, -90);
  await expect(page.locator('#dialog')).toContainText('+11 monedas');
  await click(page, 'next');
  await expect(page.locator('#status')).toContainText('Ronda 2/20');
  await page.reload();
  await click(page, 'confirm');
  await click(page, 'resume');
  await expect(page.locator('#status')).toContainText('21 monedas');
});
test('a player can cut the lens, resume playback, and toggle cinema without scoring twice', async ({
  page,
}) => {
  await click(page, 'confirm');
  await click(page, 'run');
  await click(page, 'place');
  await page.evaluate(() => {
    const k = 'pocket-chaos:save',
      save = JSON.parse(localStorage.getItem(k)!);
    const game = save.data.game;
    game.isBreak = false;
    for (const b of game.physics.balls) {
      b.potted = b.id > 2;
      if (!b.potted) b.pos = b.id === 2 ? { x: -0.7, z: 0.12 } : { x: 0, z: b.id ? -0.3 : 0.3 };
    }
    localStorage.setItem(k, JSON.stringify(save));
  });
  await page.reload();
  await click(page, 'confirm');
  await click(page, 'resume');
  await page.locator('#angle').fill('-90');
  await page.locator('#power').fill('42');
  await click(page, 'shoot');
  await expect(page.locator('#surface')).toHaveAttribute('data-shot', /follow|drop|basket/);
  await click(page, 'cut');
  await expect(page.locator('#surface')).toHaveAttribute('data-shot', '');
  await click(page, 'pause');
  for (const active of [false, true]) {
    await click(page, 'customize');
    await page.locator('.prefs summary').first().click();
    const checkbox = page.locator('[data-flag=cinema]');
    await expect(checkbox).toBeChecked({ checked: !active });
    await checkbox.setChecked(active);
    await click(page, 'applyMatch');
    if (!active) await click(page, 'pause');
  }
  if (await page.locator('#skip').count()) await click(page, 'skip');
  await expect(page.locator('[data-total=player]')).toHaveText('100');
  await expect(page.locator('#camera')).toHaveValue('5');
  await page.reload();
  await click(page, 'confirm');
  await click(page, 'resume');
  await expect(page.locator('[data-total=player]')).toHaveText('100');
  await expect(page.locator('.points')).toHaveCount(0);
});
