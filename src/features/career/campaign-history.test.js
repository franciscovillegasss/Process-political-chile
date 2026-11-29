import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../../app/state.js';
import { recordCampaignHistory } from './campaign-history.js';
import { decodeSave } from '../save/codec.js';

test('a candidacy records rounds and final results once, retaining real votes and campaign money', () => {
  const state = initialState(); state.week = 8;
  const race = { year: 2024, office: 'alcalde', campaignReceived: 500000, campaignSpent: 100000 };
  recordCampaignHistory(state, race);
  state.week = 44;
  recordCampaignHistory(state, race, { won: true, summary: 'Candidatura electa · Alcaldía.' }, { votes: 12000, total: 20000 });
  recordCampaignHistory(state, race, { won: true, summary: 'Candidatura electa · Alcaldía.' }, { votes: 12000, total: 20000 });
  assert.equal(state.campaignHistory.length, 1);
  const entry = decodeSave(JSON.stringify(state)).campaignHistory[0];
  assert.equal(entry.share, 60);
  assert.equal(entry.received, 500000);
  assert.equal(entry.spent, 100000);
  assert.equal(entry.status, 'elected');
});

test('legacy elections are recovered from recorded text without inventing missing party or percentages', () => {
  const state = initialState(); state.week = 45;
  delete state.campaignHistory;
  state.career = [{ date: 'Semana 44, 2024', name: 'Gabriel Silva', type: 'Elección', office: '', title: 'Candidatura no electa · Concejal.\nLista propia · 1.234 votos personales · puesto 2 de la lista.' }];
  const loaded = decodeSave(JSON.stringify(state));
  assert.equal(loaded.campaignHistory.length, 1);
  assert.equal(loaded.campaignHistory[0].votes, 1234);
  assert.equal(loaded.campaignHistory[0].share, null);
  assert.equal(loaded.campaignHistory[0].party, 'Partido no registrado');
  assert.equal(loaded.campaignHistory[0].won, false);
  assert.equal(decodeSave(JSON.stringify(loaded)).campaignHistory.length, 1);
});

test('a pre-update active candidacy appears in the profile without inventing past contributions', () => {
  const state = initialState(); state.week = 12;
  delete state.campaignHistory;
  state.localElection = { year: 2024, office: 'alcalde', pact: 'ind', support: 100, campaignFunds: 1000000, campaignGrantWeek: 12, result: '' };
  const loaded = decodeSave(JSON.stringify(state));
  assert.equal(loaded.campaignHistory[0].status, 'candidate');
  assert.equal(loaded.campaignHistory[0].office, 'alcalde');
  assert.equal(loaded.campaignHistory[0].received, 0);
  assert.equal(loaded.campaignHistory[0].votes, null);
  assert.equal(loaded.localElection.campaignFunds, 1000000);
});
