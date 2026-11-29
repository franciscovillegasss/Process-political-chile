import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialState } from '../../app/state.js';
import { ensureProgramme, priorityRevision, applyPriority } from './rules.js';
import { electionField } from '../elections/field.js';
import { countElection } from '../elections/count.js';

test('changing campaign emphasis preserves convictions and adopting a new position costs credibility', () => {
  const state = initialState();
  ensureProgramme(state.player);
  assert.ok(state.player.platformPolicies.length >= 9);
  state.week = 8;
  state.localElection = { year: 2024, office: 'concejal', messages: {}, revisions: 0, lastRevision: 0, result: '' };
  const within = state.player.platformPolicies.find(id => !state.player.corePolicies.includes(id));
  const existing = [...state.player.platformPolicies];
  assert.deepEqual(priorityRevision(state, 'p1', within), { changesConviction: false, hours: 4, points: 0 });
  applyPriority(state, 'p1', within, false);
  assert.deepEqual(state.player.platformPolicies, existing);
  assert.equal(state.localElection.revisions, 0);
  state.week++;
  assert.equal(priorityRevision(state, within, 'p20').changesConviction, true);
  applyPriority(state, within, 'p20', true);
  assert.equal(state.localElection.revisions, 1);
  state.week++;
  assert.match(priorityRevision(state, 'p20', 'p13').error, /cuatro semanas/);
  assert.ok(state.player.platformPolicies.includes('p20'));
});

test('campaign points redistribute a finite electorate and the runoff conserves ballots', () => {
  const player = { nameRecognition: 25, approval: 52 };
  const election = { office: 'gobernador', support: 2250, electorate: 100000 };
  const first = electionField(election, player, 8);
  assert.equal(first.total, 100000);
  const result = countElection(election, player, undefined, 8, undefined, undefined, true);
  assert.equal(result.runoff, 0);
  Object.assign(election, { runoffWeek: 48, runoffRival: result.runoff, runoffSnapshot: result.snapshot });
  const original = electionField(election, player, 8);
  const snapshot = structuredClone(election.runoffSnapshot);
  election.support += 1500;
  const campaigned = electionField(election, player, 8);
  assert.ok(campaigned.votes > original.votes);
  assert.equal(campaigned.total, original.total);
  assert.ok(campaigned.total <= 100000);
  assert.deepEqual(election.runoffSnapshot, snapshot);
});
