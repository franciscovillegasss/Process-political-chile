import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { eventRoll } from '../src/features/events/rules.js';
import { initialState } from '../src/app/state.js';
import { openMandate } from '../src/features/career/rules.js';
import { ensureProgramme } from '../src/features/programme/rules.js';
import { successorPreview } from '../src/features/career/succession.js';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: process.env.BETA_BROWSER_CHANNEL || undefined });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  // These career regressions dismiss news as a player would; newsroom.mjs verifies the broadcasts.
  await page.addLocatorHandler(page.locator('#newsroom-dialog[open]'), async () => { await page.locator('#newsroom-close').click(); });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(() => typeof window.loadGameQuick === 'function');
  const invoke = (name, ...args) => page.evaluate(([name, args]) => window[name](...args), [name, args]);
  const save = () => page.evaluate(() => {
    window.saveGameQuick();
    return JSON.parse(localStorage.getItem('tpp_chile_clean_save'));
  });
  const load = value => page.evaluate(value => {
    localStorage.setItem('tpp_chile_clean_save', JSON.stringify(value));
    window.loadGameQuick();
  }, value);
  const click = selector => page.locator(selector).click();
  const fixture = initialState();
  fixture.week = 8;
  Object.assign(fixture.player, { partyId: 'PS', age: 45, corePolicies: ['p27', 'p8', 'p30'], nameRecognition: 75 });
  Object.assign(fixture.party, { loyalty: 90, influence: 50 });
  ensureProgramme(fixture.player);
  await load(fixture);
  await click('[data-view="view-profile"]');
  await click('[onclick="window.partyMeeting()"]');
  assert.equal((await save()).party.influence, 54);
  await page.locator('#coalition-bloc').selectOption('cv');
  await page.locator('#coalition-issue').selectOption('Salud');
  await click('[onclick="window.negotiateCoalition()"]');
  assert.equal((await save()).party.coalitions.length, 1);
  await click('[data-view="view-elections"]');
  await page.locator('#election-office').selectOption('alcalde');
  await click('[onclick="window.seekNomination()"]');
  assert.equal((await save()).party.primaries[0].won, true);
  await click('#local-register');
  const endorsed = await save();
  assert.equal(endorsed.localElection.weeklyPartyGrant, 150_000);
  assert.equal(endorsed.localElection.campaignFunds, 650_000);
  assert.equal(endorsed.localElection.rivals.length, 12);
  await invoke('advanceTurn', 1);
  const campaigned = await save();
  assert.equal(campaigned.localElection.campaignFunds, 1_300_000);
  assert.ok(campaigned.localElection.rivals.every(rival => rival.support > 0));
  const supported = campaigned.localElection.rivals[0];
  await invoke('backPolitician', supported.id);
  const supportedState = await save();
  assert.equal(supportedState.localElection.rivals[0].support, supported.support + 60);
  assert.equal(supportedState.player.funds, campaigned.player.funds - 150_000);
  await invoke('backPolitician', supported.id);
  assert.equal((await save()).player.funds, supportedState.player.funds);
  const position = campaigned.player.platformPolicies.find(id => !campaigned.player.corePolicies.includes(id));
  await click('[data-view="view-campaign"]');
  await click(`[onclick="window.switchSubpanel('campaign', 'policies', this)"]`);
  await page.locator('#policy-revision summary').click();
  await page.locator('#revision-current').selectOption('p27');
  await page.locator('#revision-new').selectOption(position);
  await click('#revision-apply');
  const refocused = await save();
  assert.equal(refocused.player.politicalPoints, campaigned.player.politicalPoints);
  assert.equal(refocused.localElection.revisions, 0);
  assert.deepEqual(refocused.player.platformPolicies, campaigned.player.platformPolicies);
  await invoke('loadGameQuick');
  assert.deepEqual((await save()).localElection.rivals, refocused.localElection.rivals);

  const legislature = structuredClone(refocused);
  legislature.localElection = null;
  legislature.player.officeId = 'diputado';
  legislature.player.currentOffice = 'Diputación';
  legislature.player.hours = 60;
  openMandate(legislature);
  await load(legislature);
  await click('[data-view="view-office"]');
  await page.locator('#gov-policy').selectOption('p27');
  await click('#gov-propose');
  assert.ok((await save()).mandate.project.agreements.includes('cv'));
  await click('#gov-vote');
  assert.equal((await save()).mandate.project.status, 'review');
  console.log('Programa estable, primaria, aporte partidario, rivales persistentes y coalición por tema: OK');

  const emergency = initialState();
  emergency.week = 13;
  emergency.player.officeId = 'alcalde';
  emergency.player.currentOffice = 'Alcaldía';
  openMandate(emergency);
  emergency.events.active = { title: 'Listas de espera', type: 'incident', issue: 'Salud', opened: emergency.year * 52 + 13,
    deadline: emergency.year * 52 + 17, election: '' };
  emergency.events.lastCreated = emergency.year * 52 + 13;
  await load(emergency);
  await page.locator('#story-event-actions button').filter({ hasText: 'Financiar' }).click();
  const responded = await save();
  assert.equal(responded.mandate.budget, 11_000_000);
  assert.equal(responded.player.funds, emergency.player.funds);
  assert.equal(responded.events.active, null);
  assert.ok(responded.publicServices.some(record => record.issue === 'Salud' && record.improvement === 3));
  await invoke('respondToEvent', 'public');
  assert.equal((await save()).mandate.budget, responded.mandate.budget);

  const delegated = initialState();
  delegated.week = 8;
  for (let seed = 1; seed < 100000; seed++) {
    delegated.events.seed = seed;
    if ([9,10,11,12].every(week => eventRoll(delegated, week) >= 0.03) && eventRoll(delegated, 13) < 0.03) break;
  }
  delegated.player.funds = 1_000_000;
  delegated.agendaPlan = 'balanced';
  delegated.localElection = { year: 2024, office: 'concejal', pact: 'ind', support: 0, campaignFunds: 350_000, result: '' };
  await load(delegated);
  await invoke('advanceTurn', 1);
  assert.equal((await save()).campaign.radio, 0);
  const settings = page.locator('#agenda-spending').locator('xpath=ancestor::details');
  if (!await settings.evaluate(details => details.open)) await settings.locator('summary').click();
  await page.locator('#agenda-spending').fill('500000');
  await page.locator('#agenda-reserve').fill('900000');
  await click('[onclick="window.configureAgenda()"]');
  await invoke('advanceTurn', 1);
  assert.equal((await save()).campaign.radio, 1);
  assert.equal((await save()).player.funds, 1_000_000);
  await invoke('advanceTurn', 4);
  const paused = await save();
  assert.equal(paused.week, 13);
  assert.ok(paused.events.active);
  assert.equal(paused.player.hours, paused.player.maxHours);
  console.log('Respuesta pública con presupuesto separado, pago único y delegación con límites y pausas: OK');

  const retirement = initialState();
  retirement.player.age = 70;
  retirement.careerOptions.successorStyle = 'organizer';
  retirement.party.influence = 80;
  ensureProgramme(retirement.player);
  const preview = successorPreview(retirement);
  await load(retirement);
  await click('[data-view="view-profile"]');
  await page.locator('#successor-name').fill('Antonia Soto');
  await click('[onclick="window.retirePolitician()"]');
  const heir = await save();
  assert.equal(heir.player.name, 'Antonia Soto');
  assert.equal(heir.player.funds, preview.funds);
  assert.equal(heir.player.nameRecognition, preview.recognition);
  assert.equal(heir.party.influence, preview.influence);
  assert.deepEqual(heir.player.attributes, preview.attributes);
  assert.deepEqual(heir.player.corePolicies, preview.policies);
  console.log('Sucesor elegido con atributos, fondos y apoyos anunciados: OK');

  const marathon = initialState();
  marathon.profile = 'rm-reference';
  await load(marathon);
  const result = await page.evaluate(async () => {
    const module = await import('/src/app/state.js');
    let turns = 0;
    let entries = 0;
    let checks = 0;
    while (module.GAME_STATE.year < 2106 && turns < 2000) {
      const state = module.GAME_STATE;
      const yearBefore = state.year;
      const tick = state.year * 52 + state.week;
      if (state.player.politicalPoints < 12 && tick - state.campaign.lastCommunity >= 4) window.buildPoliticalCapital();
      if (state.player.funds < 2_000_000) window.fundraiseAction();
      if (state.week === 8 && state.year % 4 <= 1) {
        window.registerCandidate();
        if (module.GAME_STATE.localElection?.year === state.year) entries++;
      }
      if (state.localElection?.pendingSummary) window.resolvePendingElection();
      window.advanceTurn(4);
      const after = module.GAME_STATE;
      if (after.year * 52 + after.week <= tick) throw new Error(`Turno detenido en ${state.year}/${state.week}`);
      if (after.year !== yearBefore && after.year % 20 === 0) {
        const year = after.year;
        window.saveGameQuick();
        window.loadGameQuick();
        if (module.GAME_STATE.year !== year) throw new Error('No se conservó el guardado prolongado');
        checks++;
      }
      turns++;
    }
    return { year: module.GAME_STATE.year, turns, entries, checks,
      people: Object.keys(module.GAME_STATE.world.people).length,
      storage: Object.keys(localStorage).reduce((sum, key) => sum + localStorage.getItem(key).length * 2, 0) };
  });
  assert.equal(result.year, 2106);
  assert.ok(result.entries >= 30);
  assert.ok(result.checks >= 4);
  assert.ok(result.storage < 5_242_880);
  assert.deepEqual(errors, []);
  console.log('RM de 82 años con mundo, gobierno automático y puntos de recuperación:', result);
} finally {
  await browser?.close();
  await server.close();
}
