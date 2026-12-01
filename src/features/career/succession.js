import { programmeIds } from '../programme/rules.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { clamp } from '../../shared/random.js';

export const SUCCESSORS = {
  territorial: { name: 'Dirigente territorial', relations: 0.6, recognition: 0.55, volunteers: 0.75, money: 0.2, influence: 0.35,
    attributes: { oratory: 55, charisma: 72, negotiation: 60, management: 48 }, issues: ['Vivienda y ciudad', 'Salud', 'Seguridad'] },
  technical: { name: 'Perfil técnico', relations: 0.3, recognition: 0.3, volunteers: 0.35, money: 0.3, influence: 0.3,
    attributes: { oratory: 60, charisma: 45, negotiation: 52, management: 78 }, issues: ['Economía', 'Educación', 'Trabajo y transporte'] },
  organizer: { name: 'Organizador político', relations: 0.7, recognition: 0.4, volunteers: 0.5, money: 0.25, influence: 0.65,
    attributes: { oratory: 65, charisma: 55, negotiation: 76, management: 52 }, issues: ['Instituciones y derechos', 'Trabajo y transporte', 'Pensiones'] },
};

export function successorPreview(state, style = state.careerOptions.successorStyle) {
  const config = SUCCESSORS[style] ?? SUCCESSORS.territorial;
  const ids = programmeIds(state.player);
  const policies = POLICIES_CATALOG.filter(policy => ids.includes(policy.id)).sort((a, b) =>
    (config.issues.includes(b.issue) ? 1 : 0) - (config.issues.includes(a.issue) ? 1 : 0));
  return { style, name: config.name, relations: config.relations, recognition: Math.max(8, Math.round(state.player.nameRecognition * config.recognition)),
    volunteers: clamp(Math.floor(state.volunteers * config.volunteers), 30, 500),
    funds: Math.round(3_000_000 + state.player.funds * config.money),
    campaignReserve: Math.round((state.player.campaignReserve ?? 0) * config.money),
    influence: Math.round(state.party.influence * config.influence), attributes: { ...config.attributes },
    policies: policies.slice(0, 3).map(policy => policy.id) };
}

export const CAREER_GOALS = {
  local: { name: 'Legado municipal', target: 3 },
  reforms: { name: 'Cumplir compromisos', target: 3 },
  executive: { name: 'Llegar a la Presidencia', target: 1 },
  allies: { name: 'Construir un equipo electo', target: 3 },
  oversight: { name: 'Oposición con propuestas', target: 3 },
  specialist: { name: 'Especialista de trayectoria', target: 3 },
  leadership: { name: 'Construir poder colectivo', target: 3 },
};

export function goalProgress(state) {
  const name = state.player.name;
  const own = state.career.filter(entry => entry.name === name);
  const values = {
    local: own.filter(entry => entry.type === 'Gestión' && entry.title.includes('ejecutado') && (['alcalde', 'concejal'].includes(entry.office) || entry.title.startsWith('Plan comunal'))).length,
    reforms: (state.promises ?? []).filter(promise => promise.name === name && promise.status === 'fulfilled').length,
    executive: Number(state.player.officeId === 'presidente' || own.some(entry => entry.type === 'Elección' && entry.title.startsWith('Candidatura electa · Presidencia'))),
    allies: state.party.successfulAllies,
    oversight: Math.min(2,state.opposition.history.filter(row=>row.owner===name && row.status==='completed' && row.kind==='audit').length) + Math.min(1,state.opposition.history.filter(row=>row.owner===name && row.status==='completed' && row.kind==='alternative').length),
    specialist: Math.max(0,...state.opposition.specialties.filter(row=>row.name===name).map(row=>row.level)),
    leadership: own.filter(row=>row.type==='Red política' && row.title.includes('Candidatura electa')).length,
  };
  return values[state.careerOptions.goal];
}

export function completeCareerGoal(state) {
  const key = `${state.player.name}/${state.careerOptions.goal}`;
  if (state.careerOptions.achieved.includes(key) || goalProgress(state) < CAREER_GOALS[state.careerOptions.goal].target) return false;
  state.careerOptions.achieved.push(key);
  state.player.politicalPoints += 10;
  return true;
}
