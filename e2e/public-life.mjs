import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { initialState } from '../src/app/state.js';
import { ensureWorld, partyBloc } from '../src/features/world/rules.js';
import { openMandate } from '../src/features/career/rules.js';
import { recordCampaignHistory } from '../src/features/career/campaign-history.js';
import { legislativeActors } from '../src/features/career/negotiation.js';
import { recruitMember, organizationWeek } from '../src/features/organization/rules.js';
import { advanceOrganization } from '../src/features/organization/weekly.js';

const server=await createServer({server:{host:'127.0.0.1',port:0}});
let browser;
try {
  await server.listen();browser=await chromium.launch({channel:process.env.BETA_BROWSER_CHANNEL||undefined});
  const page=await browser.newPage({viewport:{width:1440,height:1100}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>typeof window.startOppositionTask==='function');
  const invoke=(name,...args)=>page.evaluate(([name,args])=>window[name](...args),[name,args]);
  const save=()=>page.evaluate(()=>{window.saveGameQuick();return JSON.parse(localStorage.getItem('tpp_chile_clean_save'));});
  const load=async state=>{
    state.newsroom.automatic=false;
    await page.evaluate(state=>{localStorage.setItem('tpp_chile_clean_save',JSON.stringify(state));window.loadGameQuick();},state);
    assert.doesNotMatch(await page.locator('#notice-message').innerText(),/No se pudo cargar/);
  };
  const advanceTo=async stamp=>{
    let state=await save();
    while(state.year*52+state.week<stamp) {
      const before=state.year*52+state.week;
      await invoke('advanceTurn',stamp-before>=4?4:1);state=await save();
      assert.ok(state.year*52+state.week>before,'Weekly progression must remain playable.');
    }
    return state;
  };
  const citizen=initialState();await load(citizen);await invoke('openOpposition');
  assert.equal(await page.locator('#opposition-start').isDisabled(),true);
  assert.match(await page.locator('#opposition-start').getAttribute('data-unavailable'),/derrota/);
  const defeated=initialState();defeated.week=44;
  recordCampaignHistory(defeated,{year:2024,office:'concejal'},{won:false,summary:'Candidatura no electa · Concejal'},{votes:100,total:1000});
  await load(defeated);await invoke('openOpposition');
  await page.locator('#opposition-target').selectOption('alcalde/Maipú');
  await page.locator('#opposition-policy').selectOption('p1');
  await page.locator('#opposition-start').click();
  const auditing=await save();assert.equal(auditing.player.funds,9900000);
  assert.equal(await page.locator('#opposition-start').isDisabled(),true);
  await invoke('loadGameQuick');assert.equal((await save()).opposition.lastActions.audit,2024*52+44);
  await advanceTo(auditing.opposition.mission.due);await invoke('openOpposition');
  assert.match(await page.locator('#opposition-history').innerText(),/No acredita corrupción/);
  await page.locator('#opposition-kind').selectOption('alternative');
  await page.locator('#opposition-target').selectOption('alcalde/Maipú');
  await page.locator('#opposition-start').click();const alternative=await save();
  assert.equal(alternative.opposition.mission.kind,'alternative');await advanceTo(alternative.opposition.mission.due);
  await invoke('openOpposition');await page.locator('#opposition-kind').selectOption('specialize');
  await page.locator('#opposition-start').click();const specializing=await save();
  await advanceTo(specializing.opposition.mission.due);
  assert.equal((await save()).opposition.specialties[0].level,1);

  const governing=initialState();governing.year=2025;governing.week=8;
  Object.assign(governing.player,{officeId:'presidente',currentOffice:'Presidencia',officeEndYear:2029,age:45,corePolicies:['p27','p8','p30']});
  governing.congress.lower={ofic:0,cv:100,rep:0,cent:0};governing.congress.upper={ofic:0,cv:100,rep:0,cent:0};
  ensureWorld(governing);openMandate(governing);
  const lower=legislativeActors(governing,{office:'presidente',status:'proposal'}).find(p=>partyBloc(p.party)==='cv');
  const upper=legislativeActors(governing,{office:'presidente',status:'review'}).find(p=>partyBloc(p.party)==='cv');
  lower.personality=upper.personality='Pragmático';
  await load(governing);await invoke('switchMainView','view-office');await invoke('switchSubpanel','office','overview');
  await page.locator('#gov-policy').selectOption('p27');await page.locator('#gov-propose').click();
  await page.locator('#gov-person').selectOption(lower.id);await page.locator('#gov-amendment').selectOption('gradual');
  assert.equal(await page.locator('#gov-negotiate-person').isDisabled(),false);
  await page.locator('#gov-negotiate-person').click();assert.match(await page.locator('#policy-outcome-preview').innerText(),/75 %/);
  await page.locator('#gov-vote').click();assert.equal((await save()).mandate.project.status,'review');
  await page.locator('#gov-person').selectOption(upper.id);await page.locator('#gov-amendment').selectOption('oversight');
  await page.locator('#gov-negotiate-person').click();const revised=await save();
  assert.equal(revised.mandate.project.status,'proposal');assert.deepEqual(revised.mandate.project.approvals,[]);
  await page.locator('#gov-vote').click();await page.locator('#gov-vote').click();
  assert.equal((await save()).mandate.project.status,'authorized');
  await page.locator('#gov-implement').click();const funded=await save();
  assert.equal(funded.policyEffects.projects.length,1);assert.equal(funded.mandate.budget,6100000);
  await invoke('implementGovernment');assert.equal((await save()).mandate.budget,funded.mandate.budget);
  const delivered=await advanceTo(funded.policyEffects.projects[0].due);
  assert.equal(delivered.promises[0].status,'partial');assert.equal(delivered.promises[0].fulfillment,0.75);
  assert.equal(delivered.policyEffects.projects[0].delivered,true);
  await invoke('switchMainView','view-office');await invoke('switchSubpanel','office','legacy');
  assert.match(await page.locator('#investment-ledger').innerText(),/75 %/);
  assert.match(await page.locator('#electoral-memory-evidence').innerText(),/financió|resultados/);
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
  await page.setViewportSize({width:1440,height:1100});
  if(process.env.PUBLIC_LIFE_SCREENSHOT) {await page.evaluate(()=>document.querySelector('main').scrollTop=0);await page.screenshot({path:process.env.PUBLIC_LIFE_SCREENSHOT,fullPage:true});}
  const mature=await advanceTo(funded.policyEffects.projects[0].benefitAt);
  assert.equal(mature.policyEffects.projects[0].matured,true);
  await page.reload();await page.waitForFunction(()=>typeof window.startOppositionTask==='function');
  assert.equal((await save()).promises[0].status,'partial');

  // General bloc amendments also change the bill and must revisit origin.
  await load(governing);await invoke('switchMainView','view-office');await invoke('switchSubpanel','office','overview');
  await page.locator('#gov-policy').selectOption('p27');await page.locator('#gov-propose').click();
  await page.locator('#gov-bloc').selectOption('cv');await page.locator('#gov-negotiate').click();await page.locator('#gov-vote').click();
  assert.equal((await save()).mandate.project.status,'review');
  await page.locator('#gov-bloc').selectOption('rep');await page.locator('#gov-negotiate').click();
  assert.equal((await save()).mandate.project.status,'proposal');assert.deepEqual((await save()).mandate.project.approvals,[]);

  const conflicted=initialState();ensureWorld(conflicted);
  Object.assign(conflicted.organization,{affiliation:'IND',directorUntil:organizationWeek(conflicted)+208});conflicted.party.influence=20;
  const rival=conflicted.world.people[conflicted.world.posts.find(p=>p.key==='concejal/Maipú').holders[0]];
  Object.assign(rival,{party:'IND',personality:'Competitivo',skill:100,victories:2});
  recruitMember(conflicted,rival).loyalty=35;rival.dynamics={grievance:35,reason:'Rivalidad',lastChallenge:-100,brokenSeen:0};
  conflicted.week=13;advanceOrganization(conflicted);conflicted.week=26;advanceOrganization(conflicted);
  await load(conflicted);await invoke('openOrganization');
  assert.equal(await page.locator('#network-conflict').isVisible(),true);
  assert.match(await page.locator('#play-guide-status').innerText(),/Disputa interna/);
  await page.locator('#network-contest').click();assert.equal((await save()).organization.directorUntil,0);
  assert.equal(await page.locator('#network-claim').isDisabled(),true);
  assert.deepEqual(errors,[]);
  console.log('Vida pública: oposición tras derrota, informes, alternativas, especialidad, negociación personal, doble cámara revisada, promesa parcial, inversión diferida, huella, móvil, guardado y disputa interna: OK');
} finally {await browser?.close();await server.close();}
