import { chromium, firefox, webkit } from '@playwright/test';
import { preview } from 'vite';
import process from 'node:process';
const server = await preview({
  configFile: 'tests/browser/vite.config.ts',
  preview: { host: '127.0.0.1', port: 4195, strictPort: true },
});
const folder = 'output/playwright/club/';
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-precise-memory-info'],
});
const url = server.resolvedUrls.local[0];
async function play(type) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    ...(process.argv.includes('--record')
      ? { recordVideo: { dir: folder, size: { width: 960, height: 540 } } }
      : {}),
  });
  page.on('pageerror', (e) => console.error(e.message));
  page.on('console', (e) => {
    if (e.type() === 'warning') console.info(e.text().slice(0, 120));
  });
  const click = (id) => page.click('#' + id);
  const snap = async (name, delay = 0) => {
    if (delay) await page.waitForTimeout(delay);
    await page.screenshot({ path: folder + name + '.jpg', quality: 90 });
  };
  await page.goto(url);
  await page.check('[value=High]');
  await click('confirm');
  if (type === 'clear') {
    await click('settings');
    await page.locator('.prefs summary').first().click();
    await snap('settings', 420);
    await click('apply');
  }
  const duel = ['win', 'loss', 'turn', 'nine'].includes(type);
  if (duel) {
    await click('duel');
    if (type === 'nine') await page.check('[value=nine]');
    if (type === 'turn') await page.check('[value=chaos]');
    await page.click('summary');
    await page.fill('#seed', 'acceptance');
    await click('play');
  } else await click('run');
  await page.waitForSelector('#surface[data-ready]');
  await click('place');
  await page.waitForTimeout(300);
  if (type === 'turn' || type === 'nine') {
    await snap(type, 1550);
    if (type === 'turn') {
      await click('shoot');
      await page.waitForSelector('#skip');
      await page.waitForTimeout(1400);
      await click('skip');
      await snap('change', 240);
    }
  } else {
    await page.evaluate((type) => {
      const key = 'pocket-chaos:save',
        save = JSON.parse(localStorage.getItem(key));
      const g = save.data.game;
      g.isBreak = false;
      g.shotCount = 5;
      const single = ['win', 'loss', 'basket'].includes(type);
      if (!g.run) g.rulesState.groups = { player: 'solids', cpu: 'stripes' };
      if (type === 'combo') {
        g.run.round = 11;
        g.run.target = 5500;
      }
      for (const b of g.physics.balls) {
        const id = b.id;
        b.potted = single
          ? id !== 0 && id !== (g.run ? 1 : 8) && !(type === 'loss' && id === 2)
          : id > (type === 'combo' ? 4 : 3);
        if (type === 'basket' && id === 4) b.potted = false;
        if (b.potted) {
          if (type === 'basket' && [2, 3].includes(id)) b.pos = { x: 0.01 * (id - 2), z: -0.68 };
          continue;
        }
        b.pos = single
          ? id === 4
            ? { x: -0.7, z: 0.12 }
            : id === 2
              ? { x: -0.7, z: 0.12 }
              : { x: 0, z: id ? -0.3 : 0.3 }
          : id === 4
            ? { x: -0.83, z: 0.35 }
            : {
                x: id <= 1 ? 0 : id === 2 ? 0.056423435781398766 : -0.056423435781398766,
                z: !id ? 0.125 : id === 1 ? -0.42271339895102344 : -0.43298074498699446,
              };
      }
      localStorage.setItem(key, JSON.stringify(save));
    }, type);
    await page.reload();
    await click('confirm');
    await click('resume');
    await page.waitForSelector('#surface[data-ready]');
    await page.fill('#angle', '-90');
    if (!['combo', 'clear'].includes(type)) await page.locator('#power').fill('42');
    await page.waitForTimeout(1600);
    if (type === 'basket') await snap('run');
    await click('shoot');
    await page.waitForSelector('#skip');
    if (type === 'basket' || type === 'win') {
      await page.waitForSelector(
        '#surface[data-shot="follow"],#surface[data-shot="final"],#surface[data-shot="drop"]',
        { timeout: 3500 },
      );
      await snap(type + '-focus', 195);
      await page.waitForSelector('#surface[data-shot="basket"]', { timeout: 3500 });
      await snap(type + '-basket', 65);
    }
    await page.waitForSelector('#skip', { state: 'detached', timeout: 15000 });
    await snap(type, 460);
    console.info(
      type,
      await page.locator('#status').innerText(),
      await page.locator('#surface').getAttribute('data-stored'),
      await page.locator('#dialog').textContent(),
    );
    if (type === 'basket' || type === 'combo') await snap(type + '-settled', 1300);
  }
  const video = page.video();
  await page.close();
  if (video) await video.saveAs(folder + type + '.webm');
}
async function compatibility(name, driver) {
  const b = await driver.launch({ args: driver === chromium ? ['--disable-webgl'] : [] });
  try {
    const page = await b.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    await page.goto(url);
    await page.tap('#confirm');
    await page.tap('#run');
    await page.tap('#place');
    await page.waitForTimeout(1800);
    await page.screenshot({ path: folder + name + '.jpg', quality: 85, scale: 'css' });
    await page.tap('#shoot');
    await page.tap('#skip');
    console.info(
      name,
      b.version(),
      await page.locator('#issue').innerText(),
      await page.locator('#status').innerText(),
    );
  } finally {
    await b.close();
  }
}
try {
  for (const type of process.argv.slice(2).filter((t) => !t.startsWith('--')).length
    ? process.argv.slice(2).filter((t) => !t.startsWith('--'))
    : ['basket', 'combo', 'clear', 'win', 'loss', 'turn', 'nine']) {
    await play(type);
  }
  if (process.argv.includes('--compat'))
    for (const [name, driver] of Object.entries({ flat: chromium, firefox, webkit }))
      await compatibility(name, driver);
} finally {
  await browser.close();
  await server.close();
}
