import { partyBloc } from '../world/rules.js';
import { partyPosition } from '../electorate/positions.js';
import { personalityRules, politicalFriction } from '../world/personality.js';
import { POLICIES_CATALOG } from '../character/programs.js';

export const AMENDMENTS = {
  gradual: { name: 'Implementación gradual', cost: -200000, weeks: 6, fidelity: 0.75, detail: 'Compromete el 75 % del alcance original; reduce el desembolso y demora seis semanas más.' },
  regional: { name: 'Prioridad a infraestructura regional', cost: 500000, weeks: 3, fidelity: 0.8, detail: 'Dirige el 35 % de la cobertura a las regiones representadas en el acuerdo; el alcance original queda al 80 %.' },
  oversight: { name: 'Evaluación pública de costos', cost: 100000, weeks: 3, fidelity: 1, detail: 'Conserva el alcance y añade evaluación y tres semanas.' },
  expand: { name: 'Ampliar beneficiarios', cost: 600000, weeks: 2, fidelity: 1, detail: 'Amplía la atención con mayor gasto y dos semanas adicionales.' },
  coherence: { name: 'Garantía programática', cost: 0, weeks: 1, fidelity: 0.95, detail: 'Ajusta garantías del texto, manteniendo el 95 % de su alcance.' },
};

export function negotiationChamber(project) {
  const firstSenate = project.office === 'senador';
  return (project.status === 'review' ? !firstSenate : firstSenate) && ['senador','diputado','presidente'].includes(project.office) ? 'senado' : 'diputados';
}

export function legislativePeople(state, project, chamber = negotiationChamber(project)) {
  const office = ['diputado','senador','presidente'].includes(project.office) ? chamber === 'senado' ? 'senador' : 'diputado'
    : ['core','gobernador'].includes(project.office) ? 'core' : 'concejal';
  const posts = (state.world?.posts ?? []).filter(post => post.office === office &&
    (['diputado','senador'].includes(office) || (office === 'core' ? post.region === state.player.region : post.territory === state.player.commune)));
  return posts.flatMap(post => post.holders.map(id => state.world.people[id])).filter(Boolean);
}

export function legislativeActors(state, project) {
  const people = legislativePeople(state,project);
  return ['ofic','cv','rep','cent'].map(bloc => people.filter(person => partyBloc(person.party) === bloc)
    .sort((a,b) => b.skill + b.victories * 3 - a.skill - a.victories * 3)[0]).filter(Boolean);
}

export function personDealReason(state, project, person, amendment) {
  if (!project?.government || !['proposal','review'].includes(project.status)) return 'Necesitas un expediente en debate.';
  if (!person || !legislativeActors(state, project).includes(person)) return 'Selecciona un dirigente de la cámara y territorio de este expediente.';
  if (!AMENDMENTS[amendment]) return 'Selecciona una modificación concreta.';
  const chamber = negotiationChamber(project);
  const bloc = partyBloc(person.party);
  if ((project.personDeals ?? []).some(deal => deal.chamber === chamber && deal.bloc === bloc)) return 'Esta bancada ya tiene un acuerdo personal en esta cámara.';
  const trait = personalityRules(person);
  if (!trait.conditions.includes(amendment)) return trait.detail;
  const policy = POLICIES_CATALOG.find(policy => policy.id === project.policyId);
  const stance = partyPosition(person.party, state.party.custom);
  const distance = Math.abs(stance.economy - policy.economy) + Math.abs(stance.authority - policy.authority);
  if (person.personality === 'Doctrinario' && distance > 2.2) return 'La propuesta contradice sus convicciones. Necesitas otro interlocutor o presentar otro proyecto.';
  if ((person.dynamics?.grievance ?? 0) >= 70 && person.relation < 30) return `La relación está deteriorada: ${person.dynamics.reason}. Reconstruye el vínculo antes de pedir apoyo.`;
  return '';
}

export function acceptPersonDeal(state, project, person, amendment) {
  const changesText = !(project.personDeals ?? []).some(deal=>deal.amendment===amendment);
  const deal = { person: person.id, generation: person.generation, name: person.name, party: person.party,
    bloc: partyBloc(person.party), chamber: negotiationChamber(project), amendment, week: state.year * 52 + state.week };
  (project.personDeals ??= []).push(deal);
  person.relation = Math.min(100, person.relation + 4);
  politicalFriction(person, -5, `Acuerdo cumplido en el texto: ${AMENDMENTS[amendment].name}.`);
  // A changed bill must pass its chamber of origin again.
  if (project.status === 'review' && changesText) { project.status = 'proposal'; project.approvals = []; }
  project.lastVote = '';
  return deal;
}

export function personalTerms(project) {
  const changes = [...new Set((project.personDeals ?? []).map(deal => deal.amendment))].map(id => AMENDMENTS[id]);
  return { cost: changes.reduce((sum, change) => sum + change.cost, 0), weeks: changes.reduce((sum, change) => sum + change.weeks, 0),
    fidelity: changes.reduce((value, change) => Math.min(value, change.fidelity), 1),
    reachBonus: changes.some(change=>change===AMENDMENTS.expand) ? 1.5 : 0 };
}

export function personalVotes(state, project, bloc, seats, chamber) {
  const deal = (project.personDeals ?? []).find(deal => deal.bloc === bloc && deal.chamber === chamber);
  const person = deal && state.world?.people[deal.person];
  if (!person || person.generation !== deal.generation || !legislativePeople(state, project, chamber).includes(person)) return 0;
  const loyalty = (person.dynamics?.grievance ?? 0) >= 70 ? 0.2 : personalityRules(person).share;
  return Math.min(seats, Math.ceil(seats * loyalty));
}
