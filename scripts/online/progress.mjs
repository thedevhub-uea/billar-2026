/**
 * What a player keeps, in a page with the platform's sandbox policy and in three browsers:
 * node scripts/online/progress.mjs
 */
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { chromium, expect, firefox, webkit } from '@playwright/test';
import { gamingDouble } from './gaming-double.mjs';
import { localTarget } from './local-target.mjs';

const evidence = 'output/playwright/';
mkdirSync(evidence, { recursive: true });
const report = {};
const graphics = (name) =>
  // Headless Chromium on Windows draws WebGL in software unless asked for the graphics card.
  name === 'chromium' && process.platform === 'win32'
    ? { args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }
    : {};
const click = (page, id) => page.locator('#' + id).click({ timeout: 15000 });
const progress = (page) => page.locator('#progress');

async function enter(page) {
  await click(page, 'confirm');
  await page.locator('#duel').waitFor();
}
async function settings(page) {
  await click(page, 'settings');
  await page.locator('[name=quality][value=Medium]').check();
  for (const summary of await page.locator('#options summary').all()) await summary.click();
  await page.locator('[data-slide=music]').fill('10');
  await page.locator('[data-flag=contrast]').check();
  await click(page, 'apply');
}
async function checkSettings(page) {
  await click(page, 'settings');
  await expect(page.locator('[name=quality][value=Medium]')).toBeChecked();
  await expect(page.locator('[data-slide=music]')).toHaveValue('10');
  await expect(page.locator('[data-flag=contrast]')).toBeChecked();
  await expect(page.locator('#pocket')).toHaveClass(/contrast/);
  await click(page, 'back');
}
/** One shot each in a local duel, then out through the menu. */
async function duel(page) {
  await click(page, 'local');
  await page.locator('#p1').fill('Lucía');
  await page.locator('#p2').fill('Alex');
  await click(page, 'play');
  await page.locator('#surface[data-ready=true]').waitFor({ timeout: 60000 });
  await click(page, 'place');
  await click(page, 'shoot');
  await page
    .locator('#skip')
    .click({ timeout: 2000 })
    .catch(() => {});
  await page.locator('#place:enabled,#shoot:enabled').first().waitFor({ timeout: 30000 });
  await click(page, 'pause');
  await click(page, 'save');
  await page.locator('#duel').waitFor();
}
async function checkDuel(page) {
  await click(page, 'local');
  await expect(page.locator('#resumeLocal')).toContainText('Lucía / Alex');
  await click(page, 'back');
}
async function run(page) {
  await click(page, 'run');
  await page.locator('#surface[data-ready=true]').waitFor({ timeout: 60000 });
  await page.locator('#place,#shoot').first().waitFor();
  await click(page, 'pause');
  await click(page, 'save');
  await expect(page.locator('#resume')).toBeEnabled();
}

async function check(name, engine) {
  const gaming = gamingDouble();
  const port = 4310 + Object.keys(report).length;
  const seen = (report[name] = { errors: [] });
  const target = await localTarget({ port, gaming });
  const browser = await engine.launch(graphics(name));
  const open = async () => {
    const context = await browser.newContext({ locale: 'es-ES' });
    const page = await context.newPage();
    page.on('pageerror', (e) => seen.errors.push(e.message));
    await page.goto(target.url);
    assert.equal(await page.evaluate(() => String(globalThis.origin)), 'null');
    return page;
  };
  const signIn = async (page, player) => {
    await click(page, 'keepProgress');
    const code = await page.locator('#clubCode').textContent();
    await expect(page.locator('#clubEntry')).toHaveAttribute(
      'href',
      'https://club.example/jugar/dispositivo?codigo=' + code,
    );
    gaming.approve(code, player);
  };
  try {
    // Without an account: everything survives a reload, and the menu says what is not kept.
    const guest = await open();
    await enter(guest);
    await expect(progress(guest)).toContainText('se pierde al cerrar o salir de esta página');
    await settings(guest);
    await duel(guest);
    await run(guest);
    await guest.reload();
    await enter(guest);
    await expect(guest.locator('#resume')).toBeEnabled();
    await checkSettings(guest);
    await checkDuel(guest);
    seen.reload = true;

    // The same page signs in and its progress goes to the account.
    const ana = { id: 'ana', name: 'Ana <b>' };
    await signIn(guest, ana);
    await expect(progress(guest)).toContainText('Progreso guardado en tu cuenta · Ana <b>.');
    assert.ok(gaming.values('ana')['pocket.hotseat.v1'].includes('Lucía'));
    await guest.reload();
    await enter(guest);
    await expect(progress(guest)).toContainText('Progreso guardado en tu cuenta');

    // Another device starts empty and receives it.
    const other = await open();
    await enter(other);
    await expect(other.locator('#resume')).toBeDisabled();
    await signIn(other, ana);
    await expect(progress(other)).toContainText('Progreso guardado en tu cuenta');
    await expect(other.locator('#resume')).toBeEnabled();
    await checkSettings(other);
    await checkDuel(other);
    seen.anotherDevice = true;

    // It saves; the first one finds out and asks instead of replacing.
    const writes = gaming.state.writes;
    await click(other, 'settings');
    await other.locator('#options summary').last().click();
    await other.locator('[data-slide=music]').fill('60');
    await click(other, 'apply');
    await expect.poll(() => gaming.state.writes, { timeout: 15000 }).toBeGreaterThan(writes);
    await click(guest, 'settings');
    await guest.locator('#options summary').last().click();
    await guest.locator('[data-slide=music]').fill('90');
    await click(guest, 'apply');
    await expect(progress(guest)).toContainText('tienen progresos distintos', { timeout: 15000 });
    await click(guest, 'chooseProgress');
    await click(guest, 'account');
    await expect(progress(guest)).toContainText('Progreso guardado en tu cuenta');
    await click(guest, 'settings');
    await expect(guest.locator('[data-slide=music]')).toHaveValue('60');
    await click(guest, 'back');
    seen.conflict = true;

    // The club goes away and returns; then the pass ends.
    gaming.state.down = true;
    await click(guest, 'settings');
    await guest.locator('[name=quality][value=High]').check();
    await click(guest, 'apply');
    await expect(progress(guest)).toContainText('Tu cuenta no responde', { timeout: 15000 });
    gaming.state.down = false;
    await click(guest, 'retryProgress');
    await expect(progress(guest)).toContainText('Progreso guardado en tu cuenta');
    assert.equal(gaming.values('ana')['pocket:quality'], 'High');
    gaming.expire();
    await click(guest, 'settings');
    await guest.locator('[name=quality][value=Low]').check();
    await click(guest, 'apply');
    await expect(progress(guest)).toContainText('Tu sesión del club ha terminado', {
      timeout: 15000,
    });
    await expect(guest.locator('#resume')).toBeEnabled();
    await signIn(guest, ana);
    await expect(progress(guest)).toContainText('Progreso guardado en tu cuenta');
    assert.equal(gaming.values('ana')['pocket:quality'], 'Low');
    seen.interruptions = true;

    // Signing out leaves nothing for the next person.
    await click(guest, 'leaveAccount');
    await expect(progress(guest)).toContainText('se pierde al cerrar o salir');
    await expect(guest.locator('#resume')).toBeDisabled();
    await guest.reload();
    await enter(guest);
    await expect(guest.locator('#resume')).toBeDisabled();
    seen.signOut = true;

    // A guest of the club keeps progress too, and the menu says from where it can be recovered.
    await signIn(guest, { id: 'leo', name: 'Invitado 7', guest: true });
    await expect(progress(guest)).toContainText('Solo se recupera desde este navegador');
    seen.clubGuest = true;
    assert.deepEqual(seen.errors, []);
  } catch (error) {
    for (const [i, page] of browser
      .contexts()
      .flatMap((c) => c.pages())
      .entries())
      await page.screenshot({ path: `${evidence}progress-${name}-${i}.png` }).catch(() => {});
    throw new Error(name + ': ' + error.message, { cause: error });
  } finally {
    await browser.close();
    await target.close();
  }
}
const only = process.argv[2];
const results = await Promise.allSettled(
  Object.entries({ chromium, firefox, webkit })
    .filter(([name]) => !only || name === only)
    .map(([name, engine]) => check(name, engine)),
);
writeFileSync(evidence + 'progress.json', JSON.stringify(report, null, 2) + '\n');
console.info(JSON.stringify(report));
for (const { reason } of results) if (reason) console.error(reason);
process.exit(results.every((r) => r.status === 'fulfilled') ? 0 : 1);
