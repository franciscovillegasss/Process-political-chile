import { CHILE_GEO } from '../../shared/geography.js';
import { POLICY_OUTCOMES } from './rules.js';
import { knownServiceTerritories } from '../career/public-services.js';
import { validParty } from '../organization/rules.js';
import { OFFICES } from '../elections/offices.js';
import { POLICIES_CATALOG } from '../character/programs.js';

export function validatePolicyEffects(state) {
  const data = state.policyEffects, now = state.year * 52 + state.week;
  const integer = (n,min,max) => Number.isSafeInteger(n) && n >= min && n <= max;
  const territories = knownServiceTerritories();
  const position = p => p && ['economy','authority'].every(key=>Number.isFinite(p[key]) && Math.abs(p[key])<=2);
  if (!integer(data.sequence,0,1000000) || !integer(data.lastTick,-1,now) || data.projects.length>128 || data.history.length>64 ||
      new Set(data.projects.map(row=>row?.id)).size!==data.projects.length || !data.projects.every(row =>
        integer(row?.id,1,data.sequence) && typeof row.owner==='string' && validParty(state,row.party) && Object.hasOwn(OFFICES,row.office) &&
        integer(row.term,0,now) && territories.has(row.territory) && territories.has(row.region) && Object.hasOwn(POLICY_OUTCOMES,row.issue) &&
        Array.isArray(row.priorityRegions) && row.priorityRegions.length<=8 && new Set(row.priorityRegions).size===row.priorityRegions.length && row.priorityRegions.every(region=>Object.hasOwn(CHILE_GEO,region)) &&
        typeof row.name==='string' && (row.policyId==='' || POLICIES_CATALOG.some(policy=>policy.id===row.policyId && policy.issue===row.issue)) &&
        integer(row.cost,0,12000000) && integer(row.started,0,now) && integer(row.due,row.started,now+104) &&
        row.benefitAt===row.due+POLICY_OUTCOMES[row.issue].delay && typeof row.delivered==='boolean' && typeof row.matured==='boolean' &&
        (!row.delivered || row.due<=now) && (!row.matured || row.delivered && row.benefitAt<=now) &&
        Number.isFinite(row.coverage) && row.coverage>0 && row.coverage<=12 && Number.isFinite(row.fidelity) && row.fidelity>=0.5 && row.fidelity<=1 && position(row.position)) ||
      !data.history.every(row=>integer(row?.id,1,data.sequence) && integer(row.week,0,now) && typeof row.owner==='string' && typeof row.detail==='string')) throw new Error('Resultados de políticas inválidos');
  const project=state.mandate?.project;
  if (project?.investmentId !== undefined) {
    const row=data.projects.find(row=>row.id===project.investmentId);
    if (!row || row.owner!==state.player.name || row.office!==state.player.officeId || row.issue!==project.issue || row.due!==project.due || row.delivered) throw new Error('Inversión del expediente inválida');
  }
}

export function validateElectoralLegacy(state) {
  const data=state.electoralLegacy, now=state.year*52+state.week, territories=knownServiceTerritories();
  const bounded=(n,limit)=>Number.isFinite(n) && Math.abs(n)<=limit;
  if (!Number.isSafeInteger(data.lastTick) || data.lastTick < -1 || data.lastTick>now || data.territories.length>territories.size ||
      new Set(data.territories.map(row=>row?.territory)).size!==data.territories.length || !data.territories.every(row=>
        territories.has(row?.territory) && bounded(row.economy,0.35) && bounded(row.authority,0.35) && bounded(row.trust,12) &&
        Array.isArray(row.groups) && row.groups.length===3 && row.groups.every(n=>bounded(n,12)) &&
        Array.isArray(row.credits) && new Set(row.credits.map(row=>row?.party)).size===row.credits.length &&
        row.credits.every(credit=>validParty(state,credit?.party) && Number.isFinite(credit.score) && credit.score>=0 && credit.score<=20) &&
        Number.isFinite(row.signalWeight) && row.signalWeight>=0 && row.signalWeight<=16 && bounded(row.signalEconomy,row.signalWeight*2+1e-8) && bounded(row.signalAuthority,row.signalWeight*2+1e-8) &&
        Array.isArray(row.signalWeeks) && row.signalWeeks.length<=16 && new Set(row.signalWeeks).size===row.signalWeeks.length && row.signalWeeks.every(n=>Number.isSafeInteger(n) && n>=0 && n<=now) &&
        Array.isArray(row.evidence) && row.evidence.length<=8 && row.evidence.every(entry=>Number.isSafeInteger(entry?.week) && entry.week>=0 && entry.week<=now && typeof entry.detail==='string'))) throw new Error('Huella electoral inválida');
}
