import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialState } from '../../app/state.js';
import { ensureWorld, simulateWorldElections, renewWorld } from '../world/rules.js';
import { createPerson } from '../world/people.js';
import { validateWorld } from '../world/save.js';
import { worldCandidates } from '../world/candidates.js';
import { electionWeek } from '../elections/offices.js';
import { decodeSave } from '../save/codec.js';
import { directorReason, recruitmentReason, recruitMember, organizationWeek, currentMembers, reconcileOrganization } from './rules.js';
import { nominationReason, nominateMember, cancelNomination, campaignBoost } from './campaigns.js';
import { advanceOrganization } from './weekly.js';

function fixture() {
  const state = initialState();
  state.week = 8;
  ensureWorld(state);
  Object.assign(state.party, { influence: 30, loyalty: 60 });
  Object.assign(state.organization, { affiliation: 'IND', directorUntil: organizationWeek(state) + 208, balance: 5_000_000 });
  return state;
}

function addMember(state, slot = 100, pool = 'commune/Maipú') {
  const person = createPerson(pool, slot, state.year);
  Object.assign(person, { born: state.year - 30, region: 'rm', party: 'IND', skill: 50 });
  state.world.people[person.id] = person;
  return { person, member: recruitMember(state, person) };
}

const postFor = (state, office = 'alcalde', territory = 'Maipú') => state.world.posts.find(post => post.key === `${office}/${territory}`);
const roundTrip = state => decodeSave(JSON.stringify(state));

test('electoral direction requires earned support, expires and changes recruitment capacity', () => {
  const state = fixture();
  state.organization.directorUntil = 0;
  state.party.influence = 0;
  assert.match(directorReason(state), /influencia/);
  state.party.influence = 12;
  assert.match(directorReason(state), /Refuerza/);
  state.party.influence = 15;
  assert.equal(directorReason(state), '');
  for (let slot = 100; slot < 103; slot++) addMember(state, slot);
  const person = createPerson('commune/Maipú', 104, state.year);
  person.party = 'IND';
  assert.match(recruitmentReason(state, person), /tres personas/);
  state.organization.directorUntil = organizationWeek(state) + 1;
  assert.equal(recruitmentReason(state, person), '');
  state.week++;
  assert.match(recruitmentReason(state, person), /tres personas/);
  assert.equal(currentMembers(state).length, 3);
});

test('nomination respects age, territory, cycle, ballot reservations and player candidacy', () => {
  const state = fixture();
  const { person, member } = addMember(state);
  const post = postFor(state);
  person.born = state.year - 17;
  assert.match(nominationReason(state, member, post), /edad/);
  person.born = state.year - 30;
  assert.match(nominationReason(state, member, postFor(state, 'alcalde', 'Santiago')), /territorio/);
  assert.match(nominationReason(state, member, postFor(state, 'presidente', 'Chile')), /ciclo/);
  state.localElection = { year: state.year, office: 'alcalde' };
  assert.match(nominationReason(state, member, post), /propia candidatura/);
  state.localElection = null;
  assert.equal(nominationReason(state, member, post), '');
  const race = nominateMember(state, member, post);
  assert.equal(worldCandidates(state, post)[0].id, person.id);
  assert.ok(!worldCandidates(state, postFor(state, 'concejal')).some(row => row.id === person.id));
  assert.match(nominationReason(state, member, post), /contienda/);
  const other = addMember(state, 101);
  assert.match(nominationReason(state, other.member, post), /ya presenta/);
  cancelNomination(state, race);
  assert.equal(nominationReason(state, member, postFor(state, 'concejal')), '');
  const replacement = nominateMember(state, member, postFor(state, 'concejal'));
  assert.notEqual(replacement.id, race.id);
  assert.deepEqual(roundTrip(state), state);
});

test('weekly support respects priorities and a common cap, is isolated and executes once', () => {
  const state = fixture();
  const one = addMember(state);
  const two = addMember(state, 101);
  const high = nominateMember(state, one.member, postFor(state), 100_000);
  const low = nominateMember(state, two.member, postFor(state, 'concejal'), 100_000);
  high.priority = 1; low.priority = 3;
  state.organization.weeklyLimit = 100_000;
  const accounts = structuredClone(state.player);
  const before = state.organization.balance;
  state.week++;
  advanceOrganization(state);
  assert.equal(state.organization.balance, before - 100_000);
  assert.ok(high.support > 0);
  assert.equal(low.support, 0);
  assert.equal(campaignBoost(state, one.person, postFor(state)), high.support / 3);
  assert.deepEqual(state.player, accounts);
  const snapshot = JSON.stringify(state);
  advanceOrganization(state);
  assert.equal(JSON.stringify(state), snapshot);
  assert.deepEqual(roundTrip(state), state);
  state.week++;
  state.organization.balance = 50_000;
  advanceOrganization(state);
  assert.equal(state.organization.balance, 50_000);
  state.organization.balance = 5_000_000;
  state.organization.directorUntil = organizationWeek(state);
  state.week++;
  advanceOrganization(state);
  assert.equal(state.organization.balance, 5_000_000);
  assert.match(state.organization.report, /dirección/);
});

test('network candidates can win or lose the actual world election with one reward and no later spending', () => {
  for (const win of [true, false]) {
    const state = fixture();
    const { person, member } = addMember(state);
    const post = postFor(state);
    for (const rival of Object.values(state.world.people)) if (rival.id !== person.id) rival.skill = win ? 0 : 100;
    person.skill = win ? 100 : 0;
    const race = nominateMember(state, member, post, 100_000);
    race.support = win ? 240 : 0;
    const influence = state.party.influence;
    state.week = electionWeek(state.year);
    simulateWorldElections(state);
    assert.equal(race.status, win ? 'elected' : 'lost');
    assert.equal(post.holders.includes(person.id), win);
    assert.equal(state.organization.wins, Number(win));
    assert.equal(state.organization.losses, Number(!win));
    assert.equal(state.party.influence, influence + (win ? 5 : 0));
    assert.ok(race.rank >= 1 && race.rank <= race.candidates);
    const snapshot = JSON.stringify(state);
    simulateWorldElections(state);
    assert.equal(JSON.stringify(state), snapshot);
    const funds = state.organization.balance;
    state.week++;
    advanceOrganization(state);
    assert.equal(state.organization.balance, funds);
    assert.deepEqual(roundTrip(state), state);
    validateWorld(state);
  }
});

test('neglect can end membership, party changes keep old resources and replacements do not inherit mentorship', () => {
  const state = fixture();
  const { person, member } = addMember(state);
  const race = nominateMember(state, member, postFor(state), 100_000);
  member.loyalty = 20;
  person.personality = 'Leal';
  state.week = 13;
  advanceOrganization(state);
  assert.equal(member.status, 'retired');
  assert.equal(race.status, 'cancelled');
  const other = addMember(state, 101);
  other.person.born = state.year - 77;
  const oldName = other.person.name;
  state.year++;
  state.week = 1;
  renewWorld(state);
  assert.equal(other.member.status, 'retired');
  assert.equal(state.world.people[other.person.id].generation, 2);
  assert.ok(state.organization.log.some(row => row.detail.includes(oldName)));
  assert.equal(currentMembers(state).length, 0);
  assert.deepEqual(roundTrip(state), state);
  state.player.partyId = 'PS';
  reconcileOrganization(state);
  assert.equal(state.organization.balance, 0);
  assert.equal(state.organization.directorUntil, 0);
  assert.equal(state.organization.members.length, 0);
  assert.equal(state.finance.entries[0].account, 'party');
  assert.deepEqual(roundTrip(state), state);
});

test('legacy saves restore an empty network and corrupted budgets or duplicate reservations are rejected', () => {
  const old = initialState(); delete old.organization;
  assert.deepEqual(roundTrip(old).organization, initialState().organization);
  const state = fixture();
  const { member } = addMember(state);
  nominateMember(state, member, postFor(state));
  for (const mutate of [
    s => { s.organization.balance = -1; },
    s => { s.organization.races[0].weeklyBudget = 2_000_001; },
    s => { s.organization.members[0].generation++; },
    s => { s.organization.races.push({ ...s.organization.races[0], id: 'duplicated-person' }); },
  ]) {
    const invalid = structuredClone(state); mutate(invalid);
    assert.throws(() => roundTrip(invalid));
  }
});

test('an electoral organization survives 83 years without duplicate offices, open past races or growing unbounded', () => {
  const state = fixture();
  let elections = 0;
  for (let year = 2024; year <= 2106; year++) {
    state.year = year; state.week = 1;
    renewWorld(state);
    advanceOrganization(state);
    state.week = 8;
    state.organization.directorUntil = organizationWeek(state) + 208;
    if (year % 4 === 0) {
      const available = Object.values(state.world.people).find(person => person.pool === 'commune/Maipú' && !person.office && !recruitmentReason(state, person));
      if (available) {
        const member = recruitMember(state, available);
        state.organization.balance = 1_000_000;
        const post = postFor(state, 'concejal');
        assert.equal(nominationReason(state, member, post), '');
        nominateMember(state, member, post, 50_000);
        elections++;
      }
    }
    if (electionWeek(year)) {
      state.week = electionWeek(year) - 1; advanceOrganization(state);
      state.week++; simulateWorldElections(state); advanceOrganization(state);
      assert.ok(!state.organization.races.some(row => row.status === 'active'));
    }
    assert.deepEqual(roundTrip(state), state);
    validateWorld(state);
  }
  assert.ok(elections >= 3);
  assert.ok(state.organization.races.length <= 40);
  assert.ok(state.organization.log.length <= 32);
});
