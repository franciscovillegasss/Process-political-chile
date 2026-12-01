import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialState } from '../../app/state.js';
import { openMandate, completeProject, giveUpOffice } from '../career/rules.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { newGovernmentProject, enactGovernmentProject } from '../career/governance-rules.js';
import { advancePolicyEffects } from './rules.js';
import { electoralMemory, campaignMemory, advanceElectoralLegacy, recordCivicSignal } from '../electorate/legacy.js';
import { campaignClimate } from '../electorate/rules.js';
import { decodeSave } from '../save/codec.js';
import { ensureWorld, renewWorld } from '../world/rules.js';
import { advancePublicBudget } from '../career/governance-rules.js';
import { advanceOpposition, beginOppositionTask, oppositionReason } from '../opposition/rules.js';

const setTime=(s,n)=>{s.year=Math.floor((n-1)/52);s.week=(n-1)%52+1;};
function investment() {
  const s=initialState();s.player.officeId='presidente';s.player.age=45;
  const policy=POLICIES_CATALOG.find(row=>row.issue==='Educación');
  s.player.corePolicies=[policy.id,'p4','p9'];openMandate(s);
  const p=newGovernmentProject(s,policy);p.status='authorized';p.approvals=['Cámara de Diputados','Senado'];s.mandate.project=p;
  enactGovernmentProject(s,s.year*52+s.week);
  return s;
}

test('education costs public money now, has uneven group effects, and labor benefits arrive after a year',()=>{
  const s=investment(),row=s.policyEffects.projects[0],before=s.macroMetrics.unemployment;
  assert.equal(s.player.funds,10000000);assert.ok(s.mandate.budget<12000000);
  assert.ok(electoralMemory(s).groups.some(n=>n<0));
  setTime(s,row.due);completeProject(s);advancePolicyEffects(s);
  assert.equal(row.delivered,true);assert.equal(row.matured,false);assert.equal(s.macroMetrics.unemployment,before);
  setTime(s,row.benefitAt-1);advancePolicyEffects(s);assert.equal(s.macroMetrics.unemployment,before);
  setTime(s,row.benefitAt);advancePolicyEffects(s);assert.ok(s.macroMetrics.unemployment<before);
  const snapshot=JSON.stringify(s);advancePolicyEffects(s);assert.equal(JSON.stringify(s),snapshot);
  assert.equal(row.matured,true);assert.deepEqual(decodeSave(JSON.stringify(s)),s);
});

test('funded work and author credit survive defeat and succession without paying twice or disappearing',()=>{
  const s=investment(),row=s.policyEffects.projects[0],owner=s.player.name;
  giveUpOffice(s);s.player.name='Nueva generación';s.player.officeId='presidente';openMandate(s);
  setTime(s,row.due);advancePolicyEffects(s);
  assert.equal(row.delivered,true);assert.equal(s.mandate.completed,0);
  assert.equal(s.promises.find(p=>p.name===owner).status,'fulfilled');
  assert.ok(s.career.some(entry=>entry.name===owner && entry.type==='Gestión'));
  const funds=s.mandate.budget,recognition=s.player.nameRecognition;
  setTime(s,row.benefitAt);advancePolicyEffects(s);
  assert.equal(s.mandate.budget,funds);assert.equal(s.player.nameRecognition,recognition+0.25);
  assert.match(s.policyEffects.history[0].detail,/comparte parte de la visibilidad/);
  assert.deepEqual(decodeSave(JSON.stringify(s)),s);
});

test('a single advertisement does not change durable preferences, sustained campaigns do, and another commune remains separate',()=>{
  const s=initialState(),policy={economy:-1.5,authority:-0.5};
  recordCivicSignal(s,'Maipú',policy,2);s.week=13;advanceElectoralLegacy(s);
  assert.equal(electoralMemory(s).economy,0);
  for (const week of [14,15,16]) {s.week=week;recordCivicSignal(s,'Maipú',policy,2);}
  s.week=26;advanceElectoralLegacy(s);
  assert.ok(electoralMemory(s).economy<0);
  assert.equal(electoralMemory(s,'Pudahuel','rm').economy,0);
  const snapshot=JSON.stringify(s);advanceElectoralLegacy(s);assert.equal(JSON.stringify(s),snapshot);
  const baseline=campaignClimate(s).groups;
  s.player.commune='Pudahuel';
  assert.ok(campaignClimate(s).groups[0].economy>baseline[0].economy);
  assert.deepEqual(decodeSave(JSON.stringify(s)),s);
});

test('malformed effects, promises and territorial persuasion are rejected; old saves receive empty systems',()=>{
  const s=investment();
  for(const mutate of [x=>x.policyEffects.projects[0].cost=-1,x=>x.policyEffects.projects[0].benefitAt++,x=>x.electoralLegacy.territories[0].groups.push(99)]) {
    const invalid=structuredClone(s);mutate(invalid);assert.throws(()=>decodeSave(JSON.stringify(invalid)));
  }
  const legacy=initialState();delete legacy.policyEffects;delete legacy.electoralLegacy;delete legacy.opposition;
  const restored=decodeSave(JSON.stringify(legacy));assert.deepEqual(restored.policyEffects,initialState().policyEffects);
  assert.deepEqual(restored.electoralLegacy,initialState().electoralLegacy);
});

test('an approved electoral reform still takes effect if its funded delivery follows the end of the presidency',()=>{
  const s=investment();
  // Use a fresh, actually funded electoral reform in place of the education fixture.
  giveUpOffice(s);s.player.officeId='presidente';openMandate(s);
  const p=newGovernmentProject(s,POLICIES_CATALOG.find(row=>row.id==='p51'));
  Object.assign(p,{status:'authorized',approvals:['Cámara de Diputados','Senado']});s.mandate.project=p;
  enactGovernmentProject(s,s.year*52+s.week);const row=s.policyEffects.projects.at(-1);
  giveUpOffice(s);setTime(s,row.due);advancePolicyEffects(s);
  assert.equal(s.electoralRules.compulsory,true);assert.equal(s.electoralRules.revision,1);
  const snapshot=JSON.stringify(s);advancePolicyEffects(s);assert.equal(JSON.stringify(s),snapshot);
});

test('83 years of investments, term changes, specialties and delayed outcomes stay playable and bounded',()=>{
  const s=initialState();s.player.age=25;s.player.officeId='alcalde';ensureWorld(s);openMandate(s);
  let deliveries=0;
  for(let year=2024;year<=2106;year++) {
    s.year=year;s.week=1;
    if(year>2024)s.player.age++;
    if(s.player.age>=95) {giveUpOffice(s);s.player.name=`Generación ${year}`;s.player.age=25;s.player.officeId='alcalde';openMandate(s);}
    renewWorld(s);
    if(year>2024 && year%4===0) {giveUpOffice(s);s.player.officeId='alcalde';openMandate(s);}
    for(const week of [1,13,26,39,52]) {
      s.week=week;advancePublicBudget(s);completeProject(s);advancePolicyEffects(s);advanceOpposition(s);advanceElectoralLegacy(s);
      const policy=POLICIES_CATALOG[(year+week)%POLICIES_CATALOG.length];
      if(!s.mandate.project) {
        const project=newGovernmentProject(s,policy);
        if(s.mandate.budget>=4000000) {
          project.status='authorized';project.approvals=['Concejo municipal'];s.mandate.project=project;
          assert.equal(enactGovernmentProject(s,s.year*52+s.week),true);deliveries++;
        }
      }
      const specialty=POLICIES_CATALOG.find(row=>row.id===s.player.corePolicies[0]);
      if(!oppositionReason(s,'specialize',null,specialty))beginOppositionTask(s,'specialize',null,specialty);
    }
    assert.deepEqual(decodeSave(JSON.stringify(s)),s);
  }
  assert.ok(deliveries>100);
  assert.ok(s.policyEffects.projects.length<=40);assert.ok(s.policyEffects.history.length<=64);
  assert.ok(s.opposition.history.length<=64);assert.ok(s.electoralLegacy.territories.every(row=>row.evidence.length<=8));
  assert.ok(JSON.stringify(s).length<1500000);
});

test('a communal legacy influences local races while national and regional races use their own scope',()=>{
  const s=initialState();
  for(const week of [1,2,3]) {s.week=week;recordCivicSignal(s,'Maipú',{economy:-2,authority:0},2);}
  s.week=13;advanceElectoralLegacy(s);
  s.localElection={year:s.year,office:'concejal'};assert.ok(campaignMemory(s).economy<0);
  s.localElection.office='presidente';assert.equal(campaignMemory(s).economy,0);
  s.localElection.office='gobernador';assert.equal(campaignMemory(s).economy,0);
});
