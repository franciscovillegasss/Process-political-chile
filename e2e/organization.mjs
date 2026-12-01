import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { initialState } from '../src/app/state.js';
import { startFoundation, registerFoundation } from '../src/features/party/foundation.js';
import { ensureProgramme } from '../src/features/programme/rules.js';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: process.env.BETA_BROWSER_CHANNEL || undefined });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  await page.addLocatorHandler(page.locator('#newsroom-dialog[open]'), async () => { await page.locator('#newsroom-close').click(); });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(() => typeof window.loadGameQuick === 'function');
  const invoke = (name, ...args) => page.evaluate(([name, args]) => window[name](...args), [name, args]);
  const save = () => page.evaluate(() => { window.saveGameQuick(); return JSON.parse(localStorage.getItem('tpp_chile_clean_save')); });
  const load = async state => {
    await page.evaluate(s => { localStorage.setItem('tpp_chile_clean_save', JSON.stringify(s)); window.loadGameQuick(); }, state);
    assert.doesNotMatch(await page.locator('#notice-message').innerText(), /No se pudo cargar/);
    await invoke('openOrganization');
  };
  const base = initialState(); base.week = 8;
  base.newsroom.automatic = false;
  await load(base);
  assert.equal(await page.locator('#network-claim').isDisabled(), true);
  assert.match(await page.locator('#network-claim').getAttribute('data-unavailable'), /influencia/);
  await page.locator('#network-scout').click();
  const discovered = await save();
  assert.equal(discovered.organization.members.length, 1);
  assert.equal(discovered.player.funds, base.player.funds - 150000);
  assert.equal(await page.locator('#network-scout').isDisabled(), true);
  const id = discovered.organization.members[0].person;
  const card = () => page.locator(`[data-person="${id}"]`);
  await card().getByRole('button', { name: 'Preparar y acompañar' }).click();
  assert.equal((await save()).world.people[id].skill, discovered.world.people[id].skill + 3);
  assert.equal(await card().getByRole('button', { name: 'Preparar y acompañar' }).isDisabled(), true);
  // Earn leadership through the existing gameplay action, with its real cooldown.
  for (let meeting = 0; meeting < 5; meeting++) {
    await page.getByRole('button', { name: 'Trabajo interno (8 h' }).click();
    if (meeting < 4) await invoke('advanceTurn', 4);
  }
  assert.equal(await page.locator('#network-claim').isDisabled(), false);
  await page.locator('#network-claim').click();
  assert.ok((await save()).organization.directorUntil > base.year * 52 + 24);
  await page.locator('#network-transfer').fill('2000000');
  await page.getByRole('button', { name: 'Aportar al fondo común' }).click();
  await card().locator('[data-post]').selectOption('concejal/Maipú');
  await card().getByRole('button', { name: 'Inscribir candidatura' }).click();
  const nominated = await save();
  assert.equal(nominated.organization.races.length, 1);
  assert.equal(nominated.organization.balance, 1850000);
  assert.equal(nominated.organization.races[0].person, id);
  // The player's ballot cannot overwrite a protected candidate's reserved contest.
  await invoke('switchMainView', 'view-elections');
  await page.locator('#election-office').selectOption('concejal');
  await invoke('registerCandidate');
  assert.match(await page.locator('#notice-message').innerText(), /organización|red|contienda/i);
  assert.equal((await save()).localElection, null);
  await invoke('openOrganization');
  await card().locator('[data-budget]').fill('100000');
  await card().getByRole('button', { name: 'Guardar plan de apoyo' }).click();
  await page.locator('#network-weekly-limit').fill('100000');
  await page.locator('#network-limit-save').click();
  const planned = await save();
  await invoke('advanceTurn', 1);
  const spent = await save();
  assert.equal(spent.organization.balance, planned.organization.balance - 100000);
  assert.ok(spent.organization.races[0].support > 0);
  assert.equal(spent.player.funds, planned.player.funds);
  assert.equal(spent.player.personalFunds, planned.player.personalFunds);
  await invoke('loadGameQuick');
  assert.equal((await save()).organization.balance, spent.organization.balance);
  await invoke('openOrganization');
  if (process.env.ORGANIZATION_SCREENSHOT) await page.screenshot({ path: process.env.ORGANIZATION_SCREENSHOT, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await page.setViewportSize({ width: 1440, height: 1100 });
  let state = await save();
  while (state.week < 44) {
    const before = state.week;
    await invoke('advanceTurn', state.week <= 40 ? 4 : 1);
    state = await save();
    assert.ok(state.week > before, 'The organization must not block the weekly clock.');
  }
  const race = state.organization.races[0];
  assert.ok(['elected','lost'].includes(race.status));
  assert.equal(state.world.posts.find(post => post.key === race.post).holders.includes(id), race.status === 'elected');
  assert.equal(state.organization.wins + state.organization.losses, 1);
  await invoke('openOrganization');
  assert.match(await page.locator('#network-results').innerText(), /Candidatura (electa|no electa)/);
  await invoke('advanceTurn', 1);
  assert.equal((await save()).organization.balance, state.organization.balance);
  await page.reload();
  await page.waitForFunction(() => typeof window.loadGameQuick === 'function');
  assert.equal((await save()).organization.races[0].status, race.status);
  // Registered custom parties recruit real politicians without corrupting saves.
  const custom = initialState(); custom.week = 8; custom.newsroom.automatic = false;
  ensureProgramme(custom.player);
  startFoundation(custom, 'Horizonte Cívico', 'HC');
  Object.assign(custom.party.custom, { members: 150, committees: 3 });
  registerFoundation(custom);
  await load(custom);
  await page.locator('#network-claim').click();
  await page.locator('#network-scout').click();
  const created = await save();
  assert.equal(created.world.people[created.organization.members[0].person].party, 'CUSTOM');
  await invoke('loadGameQuick');
  assert.equal((await save()).organization.members.length, 1);
  assert.deepEqual(errors, []);
  console.log('Organización: reclutamiento, mentoría, dirección ganada, presupuesto, candidatura real, conflictos, elección, guardado, móvil y partido propio: OK');
} finally {
  await browser?.close();
  await server.close();
}
