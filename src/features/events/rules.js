import { hash, clamp } from '../../shared/random.js';
import { improveService } from '../career/public-services.js';
import { electionWeek } from '../elections/offices.js';

export const INCIDENT_CHANCE = 0.03;
export const INCIDENT_GAP = 12;
export const eventRoll = (state, week = state.week) => hash(`${state.events.seed}/${state.year}/${week}/${state.player.commune}`) % 10000 / 10000;

const INCIDENTS = [
  { title: 'Inundaciones y conectividad interrumpida', issue: 'Medioambiente' },
  { title: 'Aumento de las listas de espera', issue: 'Salud' },
  { title: 'Cierre de empresas y demanda de empleo', issue: 'Trabajo y transporte' },
  { title: 'Cuestionamientos a una contratación pública', issue: 'Instituciones y derechos' },
  { title: 'Conflicto por servicios y espacios públicos', issue: 'Vivienda y ciudad' },
];

export function eventOptions(state, event = state.events.active) {
  if (event?.type === 'debate') return [
    { id: 'programme', label: 'Defender las propuestas', hours: 10, points: 0, funds: 0 },
    { id: 'contrast', label: 'Contrastar con el rival', hours: 10, points: 0, funds: 0 },
    { id: 'agreement', label: 'Buscar acuerdos', hours: 12, points: 2, funds: 0 },
  ];
  const executive = ['alcalde', 'gobernador', 'presidente'].includes(state.player.officeId);
  return [
    { id: 'listen', label: 'Escuchar y organizar información', hours: 8, points: 0, funds: 0 },
    { id: 'community', label: 'Organizar una respuesta comunitaria', hours: 12, points: 0, funds: 200_000 },
    executive ? { id: 'public', label: 'Financiar respuesta de servicios', hours: 12, points: 0, funds: 0, publicFunds: 1_000_000 }
      : { id: 'oversight', label: 'Pedir rendición y negociar medidas', hours: 12, points: 2, funds: 0 },
  ];
}

export function finishEvent(state, option, climate) {
  const event = state.events.active;
  if (!event) return '';
  let detail;
  if (event.type === 'debate') {
    const election = state.localElection;
    const quality = (state.player.attributes.oratory + state.player.attributes.negotiation) / 200;
    const opponent = election.rivals?.reduce((best, rival) => !best || rival.support > best.support ? rival : best, null);
    const performance = option.id === 'contrast' ? quality - (opponent?.skill ?? 60) / 110
      : option.id === 'agreement' ? 0.35 + state.player.attributes.negotiation / 250 : quality * climate.fit;
    const support = Math.round(option.id === 'contrast' ? performance * 140 : performance * 100);
    election.support = Math.max(0, election.support + support);
    state.player.nameRecognition = Math.min(100, state.player.nameRecognition + 1.2);
    if (option.id === 'contrast') state.party.loyalty = clamp(state.party.loyalty - 3, 0, 100);
    if (option.id === 'agreement' && opponent) {
      const person = state.world?.people[opponent.id];
      if (person) person.relation = Math.min(100, person.relation + 6);
    }
    detail = `Debate · ${support >= 0 ? '+' : ''}${support} puntos de campaña según preparación, afinidad y rival. Reconocimiento +1,2 pp.`;
  } else {
    const coverage = option.id === 'public' ? 3 : option.id === 'community' ? 1 : 0;
    if (coverage) improveService(state, event.issue, coverage);
    state.socialTension = Math.max(0, state.socialTension - (coverage ? 2 : 1));
    if (option.id === 'oversight') state.party.influence = Math.min(100, state.party.influence + 3);
    state.player.approval = Math.min(100, state.player.approval + (coverage ? 1 : 0));
    detail = `${option.label} · ${event.issue}. ${coverage ? `Cobertura +${coverage} puntos y aprobación +1 pp.` : 'Tensión social −1 punto.'}`;
  }
  state.events.history.unshift({ ...event, resolved: state.year * 52 + state.week, choice: option.id, detail });
  state.events.history.length = Math.min(24, state.events.history.length);
  state.events.active = null;
  return detail;
}

export function advanceEvents(state) {
  const now = state.year * 52 + state.week;
  if (!state.events.seed) state.events.seed = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
  const active = state.events.active;
  if (active && (now >= active.deadline || (active.type === 'debate' &&
      (!state.localElection || state.localElection.result || active.election !== `${state.year}/${state.localElection.office}`)))) {
    const detail = active.type === 'debate' ? 'La campaña continuó sin tu participación en el debate.' : 'La demanda quedó sin respuesta y aumentó la tensión social.';
    state.socialTension = Math.min(100, state.socialTension + (active.type === 'debate' ? 0 : 2));
    state.events.history.unshift({ ...active, resolved: now, choice: 'expired', detail });
    state.events.history.length = Math.min(24, state.events.history.length);
    state.events.active = null;
  }
  if (state.events.lastChecked === now) return false;
  state.events.lastChecked = now;
  if (state.events.active || now - state.events.lastCreated < INCIDENT_GAP) return false;
  const election = state.localElection;
  const campaign = election?.year === state.year && election.office && !election.result && !election.pendingSummary;
  const debate = campaign && [20, (election.runoffWeek || electionWeek(state.year)) - 2].includes(state.week);
  if (!debate && eventRoll(state) >= INCIDENT_CHANCE) return false;
  const incident = INCIDENTS[hash(`${state.events.seed}/${state.year}/${state.week}/${state.player.commune}/incident`) % INCIDENTS.length];
  state.events.active = { ...incident, type: debate ? 'debate' : 'incident', title: debate ? 'Debate de candidaturas' : incident.title,
    opened: now, deadline: now + (debate ? 2 : 4), election: debate ? `${state.year}/${election.office}` : '' };
  state.events.lastCreated = now;
  return true;
}
