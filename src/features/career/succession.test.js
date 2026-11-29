import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialState } from '../../app/state.js';
import { ensureProgramme } from '../programme/rules.js';
import { successorPreview, completeCareerGoal } from './succession.js';

test('successor profiles inherit distinct resources, networks and attributes', () => {
  const state = initialState();
  ensureProgramme(state.player);
  const territorial = successorPreview(state, 'territorial');
  const technical = successorPreview(state, 'technical');
  const organizer = successorPreview(state, 'organizer');
  assert.ok(territorial.volunteers > technical.volunteers);
  assert.ok(technical.attributes.management > territorial.attributes.management);
  assert.ok(organizer.attributes.negotiation > technical.attributes.negotiation);
  assert.ok(technical.funds > territorial.funds);
  for (const heir of [territorial, technical, organizer]) {
    assert.equal(heir.policies.length, 3);
    assert.ok(heir.policies.every(id => state.player.platformPolicies.includes(id)));
  }
});

test('career objectives reward achievements once per person and preserve free choice of career', () => {
  const state = initialState();
  state.careerOptions.goal = 'executive';
  assert.equal(completeCareerGoal(state), false);
  state.player.officeId = 'presidente';
  assert.equal(completeCareerGoal(state), true);
  const points = state.player.politicalPoints;
  assert.equal(completeCareerGoal(state), false);
  assert.equal(state.player.politicalPoints, points);
});
