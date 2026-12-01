import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialState } from '../../app/state.js';
import { ensureWorld } from '../world/rules.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { openMandate, completeProject, giveUpOffice } from './rules.js';
import { legislativeActors, personDealReason, acceptPersonDeal } from './negotiation.js';
import { newGovernmentProject, governmentVote, projectTerms, enactGovernmentProject } from './governance-rules.js';
import { partyBloc } from '../world/rules.js';
import { decodeSave } from '../save/codec.js';

function fixture() {
  const state=initialState();state.player.officeId='diputado';state.player.age=45;
  state.player.corePolicies=['p27','p8','p30'];ensureWorld(state);openMandate(state);
  state.mandate.project=newGovernmentProject(state,POLICIES_CATALOG.find(row=>row.id==='p27'));
  state.congress.lower={ofic:0,cv:100,rep:0,cent:0};
  return state;
}

test('a named pragmatist can deliver a partial bloc for a concrete amendment, while doctrine can refuse',()=>{
  const state=fixture(),project=state.mandate.project;
  const person=legislativeActors(state,project).find(person=>partyBloc(person.party)==='cv');
  person.personality='Doctrinario';
  assert.match(personDealReason(state,project,person,'gradual'),/convicciones|programática/);
  assert.match(personDealReason(state,project,person,'coherence'),/contradice/);
  person.personality='Pragmático';
  assert.equal(personDealReason(state,project,person,'gradual'),'');
  const before=governmentVote(state,project);
  assert.equal(before.approved,false);
  acceptPersonDeal(state,project,person,'gradual');
  const after=governmentVote(state,project);
  assert.ok(after.yes>before.yes && after.yes<after.total);
  assert.equal(after.approved,true);
  assert.equal(projectTerms(project).impact,6);
  assert.match(personDealReason(state,project,person,'gradual'),/ya tiene/);
  assert.deepEqual(decodeSave(JSON.stringify(state)),state);
});

test('review amendments must return to origin, and retired interlocutors cannot lend votes to their replacement',()=>{
  const state=fixture(),project=state.mandate.project;
  project.status='review';project.approvals=['Cámara de Diputados'];
  const person=legislativeActors(state,project)[0];person.personality='Pragmático';
  acceptPersonDeal(state,project,person,'oversight');
  assert.equal(project.status,'proposal');assert.deepEqual(project.approvals,[]);
  assert.equal(project.personDeals[0].chamber,'senado');
  assert.deepEqual(decodeSave(JSON.stringify(state)),state);
  const cv=legislativeActors(state,project).find(person=>partyBloc(person.party)==='cv');cv.personality='Pragmático';
  acceptPersonDeal(state,project,cv,'gradual');
  assert.ok(governmentVote(state,project).yes>0);
  cv.generation++;
  assert.equal(governmentVote(state,project).yes,0);
});

test('a negotiated reduction is recorded as partial fulfillment after delivery and remains partial at term end',()=>{
  const state=fixture(),project=state.mandate.project;
  const person=legislativeActors(state,project)[0];person.personality='Pragmático';
  acceptPersonDeal(state,project,person,'gradual');
  project.status='authorized';project.approvals=['Cámara de Diputados','Senado'];
  enactGovernmentProject(state,state.year*52+state.week);
  state.week+=projectTerms(project).weeks;
  assert.equal(completeProject(state),true);
  assert.equal(state.promises[0].status,'partial');assert.equal(state.promises[0].fulfillment,0.75);
  giveUpOffice(state);assert.equal(state.promises[0].status,'partial');
  assert.deepEqual(decodeSave(JSON.stringify(state)),state);
});

test('reconfirming the same amendment in review does not restart an unchanged bill',()=>{
  const state=fixture(),project=state.mandate.project;
  const first=legislativeActors(state,project).find(person=>partyBloc(person.party)==='cv');first.personality='Pragmático';
  acceptPersonDeal(state,project,first,'gradual');
  project.status='review';project.approvals=['Cámara de Diputados'];
  const second=legislativeActors(state,project)[0];second.personality='Pragmático';
  const cost=projectTerms(project).cost;
  acceptPersonDeal(state,project,second,'gradual');
  assert.equal(project.status,'review');assert.equal(projectTerms(project).cost,cost);
  project.status='proposal';project.approvals=[];
  // Preparation of another MP does not strip an existing MP of their agreement.
  const other=Object.values(state.world.people).find(person=>person.id!==first.id && person.office==='diputado' && partyBloc(person.party)==='cv');
  other.skill=100;other.victories=100;
  assert.ok(governmentVote(state,project).yes>0);
});

test('regional priorities deliver a real territorial share and beneficiary expansion increases coverage',()=>{
  const state=fixture(),project=state.mandate.project;
  const person=legislativeActors(state,project)[0];person.personality='Competitivo';
  const initial=projectTerms(project).impact;
  acceptPersonDeal(state,project,person,'regional');
  project.status='authorized';project.approvals=['Cámara de Diputados','Senado'];
  enactGovernmentProject(state,state.year*52+state.week);state.week+=projectTerms(project).weeks;completeProject(state);
  const national=state.publicServices.find(row=>row.territory==='Chile').improvement;
  const regional=state.publicServices.find(row=>row.territory===person.region).improvement;
  assert.ok(Math.abs(regional/(national+regional)-0.35)<1e-10);
  const next=newGovernmentProject(state,POLICIES_CATALOG.find(row=>row.id==='p27'));
  const leal=legislativeActors(state,next)[0];leal.personality='Leal';
  acceptPersonDeal(state,next,leal,'expand');assert.ok(projectTerms(next).impact>initial);
});
