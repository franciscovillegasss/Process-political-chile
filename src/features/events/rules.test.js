import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialState } from '../../app/state.js';
import { advanceEvents, eventOptions, finishEvent, eventRoll } from './rules.js';
import { advanceSociety } from '../electorate/society.js';
import { publicAgenda } from '../electorate/agenda.js';

test('incidents expire once and responses leave a lasting record', () => {
  const state = initialState();
  state.week = 13;
  for (let seed = 1; seed < 100000; seed++) {
    state.events.seed = seed;
    if (eventRoll(state, 13) < 0.03 && eventRoll(state, 26) < 0.03) break;
  }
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

test('rare events are reproducible per save, have a low roll probability and a twelve-week cooldown', () => {
  const state = initialState();
  state.events.seed = 123456;
  let hits = 0;
  for (let year = 2024; year < 2124; year++) {
    state.year = year;
    for (let week = 1; week <= 52; week++) if (eventRoll(state, week) < 0.03) hits++;
  }
  assert.ok(hits > 80 && hits < 230, `${hits} successful rolls over 5200 weeks`);
  state.year = 2024;
  state.week = 15;
  state.events.lastCreated = state.year * 52 + 10;
  assert.equal(advanceEvents(state), false);
  assert.equal(advanceEvents(state), false);
});
