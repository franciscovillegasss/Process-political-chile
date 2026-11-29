import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialState } from '../../app/state.js';
import { ensureWorld, renewWorld, simulateWorldElections, electionRivals, playerPost, recordPlayerElection } from './rules.js';
import { validateWorld } from './save.js';
import { simulateAdministrations } from './administration.js';
import { advanceRivals } from './people.js';
import { electionWeek } from '../elections/offices.js';
import { electionField } from '../elections/field.js';
import { countElection } from '../elections/count.js';
import { decodeSave } from '../save/codec.js';

test('the world keeps one holder per person through 83 years of elections and retirements', () => {
  const state = initialState();
  ensureWorld(state);
  for (let year = 2024; year <= 2106; year++) {
    state.year = year;
    state.week = 1;
    renewWorld(state);
    if (electionWeek(year)) {
      state.week = electionWeek(year);
      simulateWorldElections(state);
      const prior = JSON.stringify(state.world);
      simulateWorldElections(state);
      assert.equal(JSON.stringify(state.world), prior);
    }
    validateWorld(state);
  }
  assert.ok(Object.values(state.world.people).some(person => person.generation > 1));
  assert.ok(Object.values(state.world.people).some(person => person.history.some(entry => entry.includes('Ganó'))));
  assert.ok(JSON.stringify(state.world).length < 1_000_000);
  assert.deepEqual(decodeSave(JSON.stringify(state)), state);
});

test('rivals spend finite funds, react to a stronger campaign and never act twice in the same week', () => {
  const state = initialState();
  const election = { year: 2024, office: 'alcalde', support: 5000, rivals: electionRivals(state, 'alcalde') };
  assert.equal(election.rivals.length, 12);
  election.rivals[0].strategy = 'media';
  advanceRivals(election, 12, { agenda: { title: 'Empleo', topics: ['Economía'] } }, 2024);
  assert.equal(election.rivals[0].strategy, 'territory');
  assert.ok(election.rivals.every(person => person.support > 0 && person.budget >= 0));
  const prior = JSON.stringify(election);
  advanceRivals(election, 12, { agenda: { title: 'Empleo', topics: ['Economía'] } }, 2024);
  assert.equal(JSON.stringify(election), prior);
  election.result = 'Concluida';
  const done = JSON.stringify(election);
  advanceRivals(election, 13, { agenda: { title: 'Empleo', topics: ['Economía'] } }, 2024);
  assert.equal(JSON.stringify(election), done);
});

test('the elected council agrees with the same ballot used for the player result', () => {
  const state = initialState();
  const election = { year: 2024, office: 'concejal', profile: 'rm-reference', pact: 'ind', support: 5000,
    rivals: electionRivals(state, 'concejal') };
  const result = countElection(election, state.player, 6, 44, undefined, state.roster);
  assert.equal(result.won, true);
  recordPlayerElection(state, election, result, electionField(election, state.player, 44, undefined, state.roster));
  const post = playerPost(state, 'concejal');
  const elected = result.elected.map(id => id === 'player' ? id : election.rivals.find(person => `rival-${person.slot}` === id).id);
  assert.ok(elected.every(id => post.holders.includes(id)));
  validateWorld(state);
});

test('other governments execute services with their own budgets once per quarter', () => {
  const state = initialState();
  ensureWorld(state);
  state.week = 13;
  const privateFunds = state.player.funds;
  simulateAdministrations(state);
  const president = state.world.posts.find(post => post.office === 'presidente');
  assert.equal(president.budget, 11_000_000);
  assert.ok(state.world.people[president.holders[0]].lastPolicy.length);
  assert.ok(state.publicServices.some(record => record.territory === 'Chile'));
  const prior = JSON.stringify(state);
  simulateAdministrations(state);
  assert.equal(JSON.stringify(state), prior);
  assert.equal(state.player.funds, privateFunds);
});
