/** Walks every screen a player can reach and calls `visit(name)` on each one. */
const click = (page, id) => page.locator('#' + id).click({ timeout: 20000 });

export async function menus(page, visit) {
  await page.locator('#confirm').waitFor();
  await visit('01-welcome');
  await click(page, 'confirm');
  await page.locator('#duel').waitFor();
  await visit('02-menu');
  await click(page, 'duel');
  await visit('03-cpu');
  await page.locator('summary').click();
  await page.locator('[name=style][value=chaos]').check();
  await visit('04-cpu-seed');
  await click(page, 'back');
  await click(page, 'local');
  await visit('05-local');
  await click(page, 'back');
  await click(page, 'settings');
  await visit('06-settings');
  const sections = await page.locator('#options summary').count();
  for (let i = 0; i < sections; i++) {
    await page.locator('#options summary').nth(i).click();
    if (i === 1 || i === sections - 1) await visit('07-settings-open-' + i);
    if (i < sections - 1) await page.locator('#options summary').nth(i).click();
  }
  await click(page, 'back');
  await click(page, 'help');
  await visit('08-controls');
  await click(page, 'back');
}

/** Two pages searching at once would find each other. */
let searching = Promise.resolve();

export async function online(page, visit, name = 'Invitada') {
  await click(page, 'online');
  await page.locator('#nickname').waitFor();
  await visit('10-online-entry');
  await page.locator('#nickname').fill(name);
  await click(page, 'guest');
  await page.locator('#quick').waitFor();
  await visit('11-online-menu');
  for (const [id, wait, label] of [
    ['quick', '#hostGame', '12-quick'],
    ['profile', '.metrics', '13-profile'],
    ['history', '#refresh', '14-history'],
    ['ranking', '#refresh', '15-ranking'],
    ['publicRooms', '#createPublic', '16-rooms'],
    ['joinRoom', '#joinCode', '17-join'],
    ['createRoom', '#hostGame', '18-private'],
  ]) {
    await click(page, id);
    await page.locator(wait).waitFor();
    await visit(label);
    if (id === 'quick') {
      const search = searching.then(async () => {
        await click(page, 'hostGame');
        await page.locator('#cancelQueue').waitFor();
        await visit('12-quick-searching');
        await click(page, 'cancelQueue');
        await page.locator('#quick').waitFor();
      });
      searching = search.catch(() => {});
      await search;
    } else if (id !== 'createRoom') await click(page, 'onlineBack');
  }
}

/** Two pages of the same browser share a room. Leaves both in a match. */
export async function room(host, guest, visit) {
  await click(host, 'hostGame');
  await host.locator('#invitation').waitFor();
  await visit('19-room');
  const code = await host.locator('#invitation').textContent();
  await click(guest, 'joinRoom');
  await guest.locator('#joinCode').fill(code);
  await click(guest, 'enterRoom');
  for (const p of [host, guest]) await click(p, 'ready');
  for (const p of [host, guest]) await p.locator('#status').waitFor();
}

/** A whole local match, the only one with every state of the table and no computer to wait for. */
export async function table(page, visit, shots = 12) {
  await click(page, 'local');
  await page.locator('[name=style][value=chaos]').check();
  await page.locator('#p1').fill('Maximiliano José');
  await page.locator('#p2').fill('Ana');
  await click(page, 'play');
  await page.locator('#surface[data-ready=true]').waitFor({ timeout: 60000 });
  await page.locator('#place').waitFor();
  await visit('20-table-placing');
  await click(page, 'place');
  await page.locator('#shoot').waitFor();
  await visit('21-table-aiming');
  await click(page, 'pause');
  await visit('22-pause');
  await click(page, 'customize');
  await visit('23-pause-settings');
  await click(page, 'return');
  await click(page, 'pause');
  await click(page, 'quit');
  await page.locator('#decline').waitFor();
  await visit('24-question');
  await click(page, 'decline');
  await click(page, 'return');
  for (let i = 0; i < shots; i++) {
    await page.locator('#place:enabled,#shoot:enabled').first().waitFor();
    if (await page.locator('#place').count()) await click(page, 'place');
    await page.locator('#power').fill(i ? '15' : '95');
    await click(page, 'shoot');
    await page.locator('#skip').waitFor();
    if (i === 0) await visit('25-table-playing');
    // The shot may end by itself first.
    await page
      .locator('#skip')
      .click({ timeout: 1500 })
      .catch(() => {});
    if (i === 0) {
      await page.locator('#place:enabled,#shoot:enabled').first().waitFor();
      await visit('26-table-after-shot');
    }
  }
  if (shots < 12) return;
  await page.locator('#again').waitFor();
  await visit('27-result');
  await page
    .locator('#dialog summary')
    .click({ timeout: 2000 })
    .then(() => visit('28-result-detail'))
    .catch(() => {});
}

/** One player gives up, so the other one sees the end of an online match. */
export async function forfeit(host, guest, visit) {
  for (const id of ['pause', 'quit', 'accept']) await click(guest, id);
  await host.locator('#dialog[data-outcome]').waitFor();
  await visit('31-online-result');
}

/** The service disappears during a match and later from the menu. */
export async function outage(host, guest, visit, service) {
  await service.kill();
  await host.locator('#linkState', { hasText: 'Reconectando' }).waitFor();
  await visit('32-online-reconnecting');
  await service.start();
  for (const p of [host, guest])
    await p.locator('#linkState', { hasText: 'Sincronizado' }).waitFor({ timeout: 60000 });
  await visit('33-online-recovered');
  await forfeit(host, guest, async () => {});
  await click(host, 'exit');
  await service.kill();
  await click(host, 'online');
  await host.locator('#roomNotice', { hasText: 'Conectando' }).waitFor({ state: 'hidden' });
  await visit('34-online-unavailable');
  await service.start();
}

/** Without WebGL the table is drawn in 2D and says so. */
export async function fallback(page, visit) {
  await click(page, 'duel');
  await click(page, 'play');
  await page.locator('#surface[data-ready=true]').waitFor();
  await page.locator('#place:enabled,#shoot:enabled,#skip').first().waitFor();
  await visit('35-table-2d');
}

/** IGNITE's free table replaces the page, with a style sheet of its own. */
export async function sandbox(page, visit) {
  await click(page, 'sandbox');
  await page.locator('#ui').waitFor({ timeout: 60000 });
  await page.waitForTimeout(1500);
  await visit('40-sandbox');
}

/** Where the progress is kept, in every state the main menu can show. */
export async function account(page, visit, gaming) {
  const player = { id: 'p' + Math.random(), name: 'Maximiliano José' };
  /** Spanish or English. */
  const text = (...values) =>
    page.locator('#progress', { hasText: RegExp(values.join('|')) }).waitFor({ timeout: 30000 });
  const enter = async (id = 'keepProgress') => {
    await click(page, id);
    return page.locator('#clubCode').textContent();
  };
  const save = async (quality) => {
    await click(page, 'settings');
    await page.locator('[name=quality][value=' + quality + ']').check();
    await click(page, 'apply');
  };
  await page.locator('#keepProgress').waitFor();
  await visit('50-progress-page');
  const code = await enter();
  await visit('51-progress-entry');
  gaming.approve(code, player);
  await text('Progreso guardado en tu cuenta', 'Progress saved to your account');
  await visit('52-progress-account');
  gaming.touch(player.id);
  await save('High');
  await text('progresos distintos', 'different progress');
  await visit('53-progress-choose');
  await click(page, 'chooseProgress');
  await page.locator('.ask').waitFor();
  await visit('54-progress-question');
  await click(page, 'account');
  await text('Progreso guardado en tu cuenta', 'Progress saved to your account');
  await click(page, 'leaveAccount');
  const guest = { ...player, id: player.id + 'g', name: 'Invitado 12345678', guest: true };
  gaming.approve(await enter(), guest);
  await text('Progreso guardado como invitado', 'Progress saved as a guest');
  await visit('55-progress-guest');
  gaming.expire(guest.id);
  await save('Low');
  await text('Tu sesión del club ha terminado', 'Your club session ended');
  await visit('56-progress-expired');
}
