import assert from 'node:assert/strict';
import test from 'node:test';
import { initialState } from '../../app/state.js';
import { publishBulletin, takeEdition, anchorScript } from './rules.js';
import { decodeSave } from '../save/codec.js';
import { campaignAllowance, grantCampaignWeek } from '../campaign/funding.js';

const story = (id, kind = 'country') => ({ id, kind, headline: 'Nueva información', body: 'Información del escenario.', impact: 'Revisa tus opciones.' });
test('simultaneous stories form one edition, duplicate delivery is prevented and saves retain pending news', () => {
  const state = initialState();
  assert.equal(publishBulletin(state, story('a')), true);
  assert.equal(publishBulletin(state, story('a')), false);
  publishBulletin(state, story('b', 'law'));
  const restored = decodeSave(JSON.stringify(state));
  const edition = takeEdition(restored, true);
  assert.equal(edition.lead.id, 'b');
  assert.equal(edition.others.length, 1);
  assert.match(anchorScript(edition.lead), /Clara Fuentes/);
  assert.equal(takeEdition(restored, true), null);
  assert.equal(publishBulletin(restored, story('a')), false);
  assert.equal(decodeSave(JSON.stringify(restored)).newsroom.history.length, 2);
});

test('quiet mode preserves manual access and the newsroom remains bounded over a long career', () => {
  const state = initialState();
  state.newsroom.automatic = false;
  for (let n = 0; n < 100; n++) {
    state.week = n % 52 + 1; state.year = 2024 + Math.floor(n / 52);
    publishBulletin(state, story(`story/${n}`));
    assert.equal(takeEdition(state, true), null);
    if (n % 4 === 0) takeEdition(state);
  }
  assert.ok(state.newsroom.pending.length <= 6);
  assert.ok(state.newsroom.history.length <= 32);
  const restored = decodeSave(JSON.stringify(state));
  assert.ok(takeEdition(restored));
  restored.newsroom.pending.push({ ...story('invalid'), week: 99999999 });
  assert.throws(() => decodeSave(JSON.stringify(restored)), /Noticiero/);
});

test('every target office has its own campaign grant, independent of the office currently held', () => {
  const offices = ['concejal','core','alcalde','diputado','gobernador','senador','presidente'];
  assert.equal(new Set(offices.map(campaignAllowance)).size, offices.length);
  assert.ok(campaignAllowance('presidente') > campaignAllowance('concejal'));
  for (const office of offices) {
    const race = { office, campaignFunds: 0, weeklyPartyGrant: 150000 };
    const expected = campaignAllowance(office) + 150000;
    assert.equal(grantCampaignWeek(race, 8), expected);
    assert.equal(grantCampaignWeek(race, 8), 0);
    assert.equal(grantCampaignWeek(race, 9), expected);
    assert.equal(race.campaignFunds, expected * 2);
  }
});

test('a headline generated early in a four-week advance is still delivered at the end', () => {
  const state = initialState();
  publishBulletin(state, story('mid-batch', 'law'));
  state.week += 3;
  const edition = takeEdition(state, true);
  assert.equal(edition.lead.id, 'mid-batch');
  assert.equal(takeEdition(state, true), null);
});
