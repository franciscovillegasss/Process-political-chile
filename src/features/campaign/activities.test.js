import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../../app/state.js';
import { grantOfficeWeek, OFFICE_ALLOWANCES, campaignPayment, RESERVE_LIMIT } from './funding.js';
import { activityReason, applyActivity } from './activities.js';
import { decodeSave } from '../save/codec.js';

test('every office accrues restricted funds once per calendar week including year rollover', () => {
  for (const [officeId, amount] of Object.entries(OFFICE_ALLOWANCES)) {
    const state = initialState();
    state.player.officeId = officeId;
    const general = state.player.funds;
    assert.equal(grantOfficeWeek(state), amount);
    assert.equal(grantOfficeWeek(state), 0);
    state.year++; state.week = 1;
    assert.equal(grantOfficeWeek(state), amount);
    assert.equal(state.player.funds, general);
    state.player.officeId = '';
    state.week++;
    assert.equal(grantOfficeWeek(state), 0);
    assert.equal(state.player.campaignReserve, amount * 2);
  }
});

test('restricted spending uses election, accumulated reserve, then treasury atomically', () => {
  const race = { campaignFunds: 100 };
  const player = { campaignReserve: 200 };
  let requested;
  assert.equal(campaignPayment(race, { hours: 8, funds: 400 }, cost => { requested = cost; return false; }, player), false);
  assert.equal(requested.funds, 100);
  assert.equal(race.campaignFunds, 100);
  assert.equal(player.campaignReserve, 200);
  assert.equal(campaignPayment(race, { hours: 8, funds: 400 }, () => true, player), true);
  assert.equal(race.campaignFunds + player.campaignReserve, 0);
});

test('reserve is capped and survives saving without minting another payment', () => {
  const state = initialState();
  state.player.officeId = 'alcalde';
  state.player.campaignReserve = RESERVE_LIMIT - 10;
  assert.equal(grantOfficeWeek(state), 10);
  const loaded = decodeSave(JSON.stringify(state));
  assert.equal(grantOfficeWeek(loaded), 0);
  assert.equal(loaded.player.campaignReserve, RESERVE_LIMIT);
  state.player.campaignReserve++;
  assert.throws(() => decodeSave(JSON.stringify(state)), /Reserva/);
});

test('recognition, motivation and development target separate incentives and cooldowns', () => {
  const state = initialState();
  assert.equal(activityReason(state, 'entrevista', null), '');
  applyActivity(state, 'entrevista', null);
  assert.equal(state.player.nameRecognition, 26.8);
  assert.match(activityReason(state, 'entrevista', null), /próxima semana/);
  assert.match(activityReason(state, 'asamblea', null), /candidatura/);
  const race = { support: 0, motivation: 40, turnoutEnabled: true };
  const before = state.player.nameRecognition;
  applyActivity(state, 'movilizacion', race);
  assert.equal(race.support, 0);
  assert.equal(race.motivation, 53);
  assert.equal(state.player.nameRecognition, before);
  applyActivity(state, 'formacion', null);
  state.week++;
  assert.match(activityReason(state, 'formacion', null), /cuatro semanas/);
  assert.equal(decodeSave(JSON.stringify(state)).campaign.activityUses.formacion, 2024 * 52 + 1);
});
