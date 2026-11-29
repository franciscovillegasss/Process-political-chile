import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialState } from '../../app/state.js';
import { partyAffinity, primaryScore, advanceParty } from './rules.js';
import { ensureProgramme } from '../programme/rules.js';
import { newGovernmentProject, projectTerms } from '../career/governance-rules.js';
import { POLICIES_CATALOG } from '../character/programs.js';

test('party coherence and organization change readiness and monthly trust', () => {
  const state = initialState();
  state.player.partyId = 'PS';
  state.player.corePolicies = ['p27', 'p8', 'p30'];
  ensureProgramme(state.player);
  const affinity = partyAffinity(state);
  const prior = primaryScore(state);
  state.party.influence = 80;
  state.party.loyalty = 90;
  assert.ok(primaryScore(state) > prior);
  state.week = 4;
  advanceParty(state);
  assert.ok(state.party.loyalty > 90);
  state.player.partyId = 'PREP';
  assert.ok(partyAffinity(state) < affinity);
});

test('coalitions insert their concession only for an agreed issue and within their term', () => {
  const state = initialState();
  state.player.officeId = 'diputado';
  state.party.coalitions = [{ bloc: 'ofic', issue: 'Salud', until: state.year * 52 + 10 }];
  const health = newGovernmentProject(state, POLICIES_CATALOG.find(policy => policy.id === 'p27'));
  assert.deepEqual(health.agreements, ['ofic']);
  assert.ok(projectTerms(health).cost > 3_000_000);
  assert.deepEqual(newGovernmentProject(state, POLICIES_CATALOG[0]).agreements, []);
  state.week = 11;
  assert.deepEqual(newGovernmentProject(state, POLICIES_CATALOG.find(policy => policy.id === 'p27')).agreements, []);
});
