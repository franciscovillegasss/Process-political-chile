import { OPPOSITION_ACTIONS } from './rules.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { knownServiceTerritories } from '../career/public-services.js';

export function validateOpposition(state) {
  const data=state.opposition, now=state.year*52+state.week;
  const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  const territories=knownServiceTerritories();
  function taskValid(row) {
    const config=OPPOSITION_ACTIONS[row?.kind];
    const person=state.world?.people[row?.person];
    return config && typeof row.owner==='string' && typeof row.official==='string' && typeof row.post==='string' &&
      (!row.post || state.world?.posts.some(post=>post.key===row.post)) &&
      (row.person==='' ? row.generation===0 : person && integer(row.generation,1,person.generation)) &&
      territories.has(row.territory) && territories.has(row.region) && POLICIES_CATALOG.some(policy=>policy.id===row.policyId && policy.issue===row.issue) &&
      integer(row.opened,0,now) && row.due===row.opened+config.weeks && integer(row.budget,0,12000000) &&
      Number.isFinite(row.coverage) && row.coverage>=0 && row.coverage<=60 && Number.isFinite(row.need) && row.need>=0 && row.need<=1;
  }
  if (!integer(data.lastTick,-1,now) || (data.mission && !taskValid(data.mission)) ||
      !data.lastActions || typeof data.lastActions!=='object' || Array.isArray(data.lastActions) || !Object.entries(data.lastActions).every(([key,value])=>Object.hasOwn(OPPOSITION_ACTIONS,key)&&integer(value,-100,now)) ||
      data.history.length>64 || !data.history.every(row=>taskValid(row) && ['completed','cancelled'].includes(row.status) && integer(row.finished,row.due,now) && typeof row.detail==='string') ||
      data.specialties.length>576 || new Set(data.specialties.map(row=>`${row?.name}/${row?.issue}`)).size!==data.specialties.length ||
      !data.specialties.every(row=>typeof row?.name==='string' && POLICIES_CATALOG.some(policy=>policy.issue===row.issue) && integer(row.level,1,3))) throw new Error('Trayectoria de oposición inválida');
}
