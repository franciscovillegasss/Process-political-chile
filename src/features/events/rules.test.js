import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialState } from '../../app/state.js';
import { advanceEvents, eventOptions, finishEvent } from './rules.js';
import { advanceSociety } from '../electorate/society.js';
import { publicAgenda } from '../electorate/agenda.js';

test('incidents expire once and responses leave a lasting record', () => {
  const state = initialState();
  state.week = 13;
  assert.equal(advanceEvents(state), true);
  assert.equal(advanceEvents(state), false);
  const deadline = state.events.active.deadline;
  state.week = deadline;
  advanceEvents(state);
  assert.equal(state.events.active, null);
  assert.equal(state.events.history.length, 1);
  advanceEvents(state);
  assert.equal(state.events.history.length, 1);
  state.week = 26;
  advanceEvents(state);
  const choice = eventOptions(state).find(option => option.id === 'community');
  finishEvent(state, choice, {});
  assert.equal(state.events.active, null);
  assert.equal(state.events.history[0].choice, 'community');
  assert.equal(finishEvent(state, choice, {}), '');
});

test('a crisis can redirect the agenda and voter weights remain normalized', () => {
  const state = initialState();
  advanceSociety(state);
  state.week = 12;
  state.events.active = { issue: 'Medioambiente' };
  advanceSociety(state);
  assert.equal(publicAgenda(state).title, 'Sequía y recuperación territorial');
  assert.ok(Math.abs(state.society.weights.reduce((sum, value) => sum + value, 0) - 100) < 0.001);
});
