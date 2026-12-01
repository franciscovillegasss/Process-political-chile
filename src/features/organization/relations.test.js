import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialState } from '../../app/state.js';
import { ensureWorld, renewWorld } from '../world/rules.js';
import { recruitMember, organizationWeek, directorReason } from './rules.js';
import { advanceOrganization } from './weekly.js';
import { resolveLeadership } from './relations.js';
import { decodeSave } from '../save/codec.js';

function fixture() {
  const s=initialState();ensureWorld(s);
  Object.assign(s.organization,{affiliation:'IND',directorUntil:organizationWeek(s)+208});s.party.influence=20;
  const person=s.world.people[s.world.posts.find(post=>post.key==='concejal/Maipú').holders[0]];
  Object.assign(person,{party:'IND',personality:'Competitivo',skill:100,victories:2});
  const member=recruitMember(s,person);member.loyalty=35;
  person.dynamics={grievance:35,reason:'Falta de protagonismo',lastChallenge:-100,brokenSeen:0};
  return {s,person,member};
}

test('ambition warns before a challenge, shows its cause, can end direction and locks repeat attempts',()=>{
  const {s,member}=fixture();s.week=13;advanceOrganization(s);
  assert.ok(member.warning);assert.equal(s.organization.challenge,null);
  s.week=26;advanceOrganization(s);assert.ok(s.organization.challenge);
  assert.match(s.organization.challenge.reason,/liderazgo|acompañamiento/);
  assert.deepEqual(decodeSave(JSON.stringify(s)),s);
  const detail=resolveLeadership(s,'contest');assert.match(detail,/Perdiste/);
  assert.equal(s.organization.directorUntil,0);assert.match(directorReason(s),/52 semanas/);
  assert.deepEqual(decodeSave(JSON.stringify(s)),s);
});

test('an unaddressed challenge resolves once, and retirement closes it without attaching it to another generation',()=>{
  const {s,person}=fixture();s.week=13;advanceOrganization(s);s.week=26;advanceOrganization(s);
  s.week=30;advanceOrganization(s);assert.equal(s.organization.challenge,null);
  const snapshot=JSON.stringify(s);advanceOrganization(s);assert.equal(JSON.stringify(s),snapshot);
  s.organization.lockedUntil=0;s.organization.directorUntil=organizationWeek(s)+208;
  s.organization.challenge={person:person.id,generation:person.generation,opened:organizationWeek(s),deadline:organizationWeek(s)+4,reason:'Rivalidad registrada'};
  person.born=s.year-77;s.year++;s.week=1;renewWorld(s);
  assert.equal(s.organization.challenge,null);assert.equal(s.organization.members[0].status,'retired');
  assert.deepEqual(decodeSave(JSON.stringify(s)),s);
});
