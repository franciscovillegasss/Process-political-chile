import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeSave } from '../save/codec.js';
import { initialState } from '../../app/state.js';
import { electionField } from './field.js';
import { applyElectoralReform } from './participation.js';
import { completeProject, openMandate } from '../career/rules.js';
import { newGovernmentProject } from '../career/governance-rules.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { campaignClimate } from '../electorate/rules.js';

test('voluntary turnout abstains, motivation moves shares, compulsory voting reduces that advantage', () => {
  const state = initialState();
  const race = { office: 'alcalde', pact: 'ind', support: 1400, electorate: 30000, turnoutEnabled: true, motivation: 40 };
  const field = (motivation, compulsory) => electionField({ ...race, motivation }, state.player, 40, { compulsory });
  const voluntary = field(40, false), motivated = field(90, false), compulsory = field(40, true), compulsoryMotivated = field(90, true);
  assert.equal(voluntary.total, 16500);
  assert.equal(compulsory.total, 27000);
  assert.ok(motivated.total <= race.electorate);
  assert.ok(motivated.votes / motivated.total - voluntary.votes / voluntary.total > compulsoryMotivated.votes / compulsoryMotivated.total - compulsory.votes / compulsory.total);
  for (const value of [voluntary, motivated, compulsory, compulsoryMotivated]) assert.equal(value.votes + value.rivals.reduce((sum, r) => sum + r.votes, 0), value.total);
  const legacy = electionField({ ...race, turnoutEnabled: false }, state.player);
  assert.equal(legacy.total, race.electorate);
});

test('only an executed presidential reform with both chamber approvals changes the global rule', () => {
  const state = initialState();
  state.player.officeId = 'presidente';
  openMandate(state);
  const project = newGovernmentProject(state, POLICIES_CATALOG.find(p => p.id === 'p51'));
  assert.equal(applyElectoralReform(state, project), false);
  Object.assign(project, { status: 'executing', approvals: ['Cámara de Diputados', 'Senado'], due: state.year * 52 + state.week });
  state.mandate.project = project;
  assert.equal(completeProject(state), true);
  assert.equal(campaignClimate(state).compulsory, true);
  assert.equal(state.electoralRules.revision, 1);
  assert.equal(completeProject(state), false);
  const reversal = { ...project, policyId: 'p52', office: 'alcalde' };
  assert.equal(applyElectoralReform(state, reversal), false);
  reversal.office = 'presidente';
  assert.equal(applyElectoralReform(state, reversal), true);
  assert.equal(state.electoralRules.compulsory, false);
});

test('old active finite first rounds migrate while completed and runoff ballots keep their original model', () => {
  const state = initialState();
  state.week = 12;
  state.localElection = { year: 2024, office: 'alcalde', pact: 'ind', support: 100, electorate: 20000, result: '' };
  assert.equal(decodeSave(JSON.stringify(state)).localElection.turnoutEnabled, true);
  state.localElection.result = 'Resultado histórico';
  assert.equal(decodeSave(JSON.stringify(state)).localElection.turnoutEnabled, false);
  delete state.localElection.result;
  state.localElection.office = 'gobernador';
  state.localElection.runoffWeek = 48;
  state.localElection.runoffRival = 0;
  state.week = 45;
  assert.equal(decodeSave(JSON.stringify(state)).localElection.turnoutEnabled, false);
});
