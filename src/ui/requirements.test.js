import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../app/state.js';
import { registrationReason, campaignReason, voteReason, controlReason } from './requirements.js';

test('unavailable controls explain dates, prerequisite careers and weekly limits', () => {
  const state = initialState();
  assert.match(registrationReason(state), /semana 8/);
  state.week = 8;
  assert.equal(registrationReason(state), '');
  assert.match(campaignReason(state), /inscribirte/);
  assert.match(voteReason(state, true), /ocupar un cargo/);
  state.campaign.fundraising = 2;
  assert.match(controlReason(state, 'fundraiseAction'), /próxima semana/);
  state.localElection = { year: state.year, office: 'concejal', result: '' };
  assert.equal(campaignReason(state), '');
  state.localElection.pendingSummary = 'Empate';
  assert.match(campaignReason(state), /recuento/);
});
