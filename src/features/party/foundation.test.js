import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../../app/state.js';
import { startFoundation, foundationReason, registerFoundation } from './foundation.js';
import { decodeSave } from '../save/codec.js';
import { campaignClimate } from '../electorate/rules.js';
import { ensureProgramme } from '../programme/rules.js';

test('founding from scratch and splitting have visible organizational costs and persist', () => {
  for (const origin of ['IND', 'PS']) {
    const state = initialState();
    state.player.partyId = origin;
    state.party.influence = 60;
    ensureProgramme(state.player);
    startFoundation(state, 'Nuevo Horizonte', 'NH');
    assert.equal(state.player.partyId, 'IND');
    assert.equal(state.party.influence, origin === 'IND' ? 30 : 15);
    assert.match(foundationReason(state, 'register'), /adherentes/);
    assert.equal(decodeSave(JSON.stringify(state)).party.custom.origin, origin);
    Object.assign(state.party.custom, { members: 150, committees: 3 });
    assert.equal(foundationReason(state, 'register'), '');
    registerFoundation(state);
    const restored = decodeSave(JSON.stringify(state));
    assert.equal(restored.player.partyId, 'CUSTOM');
    assert.equal(restored.player.partyName, 'Nuevo Horizonte');
    const weak = campaignClimate(restored).multiplier;
    restored.party.custom.members = 600;
    assert.ok(campaignClimate(restored).multiplier > weak);
    restored.party.custom.members = 149;
    assert.throws(() => decodeSave(JSON.stringify(restored)), /partido/);
  }
});

test('a live campaign freezes party affiliation and new foundations cannot be spammed', () => {
  const state = initialState();
  state.localElection = { year: state.year, office: 'concejal', result: '' };
  assert.match(foundationReason(state, 'start'), /campaña/);
  state.localElection = null;
  startFoundation(state, 'Nuevo Horizonte', 'NH');
  assert.match(foundationReason(state, 'start'), /Ya tienes/);
});
