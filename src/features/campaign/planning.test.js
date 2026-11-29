import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../../app/state.js';
import { quoteAd } from './advertising.js';
import { grantCampaignWeek, campaignPayment } from './funding.js';
import { advancePersonalWork, incomeOpportunity } from './personal-income.js';
import { scheduleAffordability, scheduleTasks } from './schedule-rules.js';
import { decodeSave } from '../save/codec.js';

test('an alcalde receives 500000 on registration and every new campaign week without duplicate credits on load', () => {
  let state = initialState(); state.week = 8;
  state.localElection = { year: 2024, office: 'alcalde', pact: 'ind', support: 0, result: '' };
  for (let week = 8; week <= 12; week++) {
    state.week = week;
    assert.equal(grantCampaignWeek(state.localElection, week, state), 500000);
    state = decodeSave(JSON.stringify(state));
    assert.equal(grantCampaignWeek(state.localElection, week, state), 0);
  }
  assert.equal(state.localElection.campaignFunds, 2500000);
  assert.equal(state.localElection.campaignReceived, 2500000);
  assert.equal(state.finance.entries.filter(row => row.account === 'campaign').length, 5);
  assert.equal(state.player.funds, 10000000);
});

test('ad budgets scale monotonically with diminishing returns and depend on the target office', () => {
  for (const key of ['radio','digital','video','policy','palomas']) {
    const low = quoteAd(key, 100000, 'concejal', {}, { impact: 80, urgency: 0.8 });
    const high = quoteAd(key, 1000000, 'concejal', {}, { impact: 80, urgency: 0.8 });
    const national = quoteAd(key, 100000, 'presidente', {}, { impact: 80, urgency: 0.8 });
    assert.ok(high.support > low.support);
    assert.ok(high.recognition > low.recognition);
    assert.ok(high.intensity < low.intensity * 10);
    assert.ok(low.support > national.support);
    assert.equal(high.funds, 1000000);
  }
  for (const amount of [-1, 0, 9999, NaN, Infinity, 10000.5, 20000001]) assert.ok(quoteAd('radio', amount, 'concejal').error);
});

test('campaign debits and income receipts remain atomic and never fund private savings', () => {
  const state = initialState(); state.week = 8;
  state.localElection = { year: 2024, office: 'alcalde', pact: 'ind', support: 0, result: '' };
  grantCampaignWeek(state.localElection, 8, state);
  assert.equal(campaignPayment(state.localElection, { hours: 4, funds: 100000 }, () => false, state.player, state), false);
  assert.equal(state.finance.entries.length, 1);
  assert.equal(campaignPayment(state.localElection, { hours: 4, funds: 100000, label: 'Radio' }, () => true, state.player, state), true);
  assert.equal(state.localElection.campaignFunds, 400000);
  assert.equal(state.localElection.campaignSpent, 100000);
  assert.equal(state.player.personalFunds, 2000000);
  assert.equal(state.finance.entries[0].amount, -100000);
  assert.equal(decodeSave(JSON.stringify(state)).finance.entries.length, 2);
});

test('scheduled campaigns respect the combined cap, protected treasury and actual available hours', () => {
  const state = initialState();
  state.player.funds = 0;
  state.localElection = { campaignFunds: 200000 };
  assert.equal(scheduleAffordability(state, state.localElection, { hours: 4, funds: 100000 }), '');
  assert.match(scheduleAffordability(state, state.localElection, { funds: 100001 }, 100000), /tope/);
  assert.match(scheduleAffordability(state, state.localElection, { funds: 300000 }), /tope/);
  state.delegation.spendingLimit = 1000000;
  assert.match(scheduleAffordability(state, state.localElection, { funds: 300000 }), /fondos/);
  state.delegation.mode = 'stages';
  state.week = 12; assert.equal(scheduleTasks(state).activity, 'recognition');
  state.week = 24; assert.equal(scheduleTasks(state).ad, 'policy');
  state.week = 40; assert.equal(scheduleTasks(state).activity, 'mitin');
});

test('personal contract pays once per calendar week and consumes political time', () => {
  const state = initialState(); state.player.workContract = true;
  const before = state.player.personalFunds;
  assert.equal(advancePersonalWork(state), 120000);
  assert.equal(advancePersonalWork(state), 0);
  assert.equal(state.player.hours, 92);
  assert.equal(state.player.personalFunds, before + 120000);
  assert.equal(state.player.funds, 10000000);
  assert.equal(incomeOpportunity(state, 'professional').amount, 235000);
  const loaded = decodeSave(JSON.stringify(state));
  assert.equal(advancePersonalWork(loaded), 0);
  loaded.week++; loaded.player.hours = 100;
  assert.equal(advancePersonalWork(loaded), 120000);
});

test('old saves gain forty hours once and malformed financial plans are rejected', () => {
  const state = initialState();
  delete state.player.baseHours; state.player.hours = 48; state.player.maxHours = 60;
  const loaded = decodeSave(JSON.stringify(state));
  assert.equal(loaded.player.hours, 88);
  assert.equal(loaded.player.maxHours, 100);
  assert.equal(decodeSave(JSON.stringify(loaded)).player.hours, 88);
  loaded.delegation.adBudget = -100;
  assert.throws(() => decodeSave(JSON.stringify(loaded)), /Programación/);
});
