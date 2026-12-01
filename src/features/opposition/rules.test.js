import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialState } from '../../app/state.js';
import { ensureWorld } from '../world/rules.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { recordCampaignHistory } from '../career/campaign-history.js';
import { oppositionReason, beginOppositionTask, advanceOpposition, expertiseLevel } from './rules.js';
import { decodeSave } from '../save/codec.js';

function fixture() {
  const s=initialState();s.week=44;ensureWorld(s);
  recordCampaignHistory(s,{year:s.year,office:'concejal'},{won:false,summary:'Candidatura no electa · Concejal'},{votes:100,total:1000});
  return s;
}
const time=(s,n)=>{s.year=Math.floor((n-1)/52);s.week=(n-1)%52+1;};

test('defeat opens a real opposition route; audit and alternative require evidence and do not enact unfunded services',()=>{
  const s=fixture(),post=s.world.posts.find(post=>post.key==='alcalde/Maipú'),policy=POLICIES_CATALOG[0];
  assert.match(oppositionReason(s,'alternative',post,policy),/Primero completa/);
  assert.equal(oppositionReason(s,'audit',post,policy),'');
  beginOppositionTask(s,'audit',post,policy);assert.match(oppositionReason(s,'audit',post,policy),/en curso/);
  assert.deepEqual(decodeSave(JSON.stringify(s)),s);
  s.week+=2;advanceOpposition(s);
  assert.equal(s.opposition.mission,null);assert.match(s.opposition.history[0].detail,/No acredita corrupción/);
  const snapshot=JSON.stringify(s);advanceOpposition(s);assert.equal(JSON.stringify(s),snapshot);
  assert.match(oppositionReason(s,'audit',post,policy),/semanas/);
  assert.equal(oppositionReason(s,'alternative',post,policy),'');
  beginOppositionTask(s,'alternative',post,policy);s.week+=4;advanceOpposition(s);
  assert.equal(s.opposition.history[0].kind,'alternative');assert.deepEqual(s.publicServices,[]);
  assert.deepEqual(decodeSave(JSON.stringify(s)),s);
});

test('specialization has capped progress, persists between offices and never transfers unfinished tasks to a successor',()=>{
  const s=fixture(),policy=POLICIES_CATALOG[0];
  for(let level=1;level<=3;level++) {
    assert.equal(oppositionReason(s,'specialize',null,policy),'');
    beginOppositionTask(s,'specialize',null,policy);time(s,s.year*52+s.week+4);advanceOpposition(s);
    assert.equal(expertiseLevel(s,policy.issue),level);
    time(s,s.year*52+s.week+9);
  }
  assert.match(oppositionReason(s,'specialize',null,policy),/máxima/);
  assert.deepEqual(decodeSave(JSON.stringify(s)),s);
  beginOppositionTask(s,'organize',null,policy);s.player.name='Sucesora';time(s,s.year*52+s.week+4);
  const volunteers=s.volunteers;advanceOpposition(s);
  assert.equal(s.volunteers,volunteers);assert.equal(s.opposition.history[0].status,'cancelled');
  assert.equal(expertiseLevel(s,policy.issue),0);
});

test('citizens before their first election and governing executives get explicit reasons; malformed tasks fail load',()=>{
  const s=initialState();ensureWorld(s);const post=s.world.posts.find(post=>post.key==='alcalde/Maipú'),policy=POLICIES_CATALOG[0];
  assert.match(oppositionReason(s,'audit',post,policy),/derrota/);
  s.player.officeId='alcalde';assert.match(oppositionReason(s,'audit',post,policy),/ejecutivo/);
  s.player.officeId='';beginOppositionTask(s,'specialize',null,policy);
  s.opposition.mission.due++;
  assert.throws(()=>decodeSave(JSON.stringify(s)),/oposición/);
});
