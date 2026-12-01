import { GAME_STATE } from '../../app/state.js';
import { element, clp } from '../../shared/dom.js';
import { successorPreview, CAREER_GOALS, goalProgress } from './succession.js';

export function chooseCareerOption(key, value) {
  if (key === 'successorStyle' && ['territorial', 'technical', 'organizer'].includes(value)) GAME_STATE.careerOptions.successorStyle = value;
  if (key === 'goal' && Object.hasOwn(CAREER_GOALS, value)) GAME_STATE.careerOptions.goal = value;
  renderSuccession(GAME_STATE);
}

export function renderSuccession(state) {
  element('successor-style').value = state.careerOptions.successorStyle;
  element('career-goal').value = state.careerOptions.goal;
  const heir = successorPreview(state);
  element('successor-preview').textContent = `${heir.name} · conserva ${(heir.relations * 100).toFixed(0)} % de los vínculos políticos · reconocimiento ${heir.recognition} % · ${heir.volunteers} voluntarios · ${clp(heir.funds)} · reserva electoral ${clp(heir.campaignReserve)} · influencia ${heir.influence}/100 · oratoria ${heir.attributes.oratory}, carisma ${heir.attributes.charisma}, negociación ${heir.attributes.negotiation}, gestión ${heir.attributes.management}. La lealtad de tu red se transmite en esa proporción; la nueva generación debe obtener otra vez la dirección electoral.`;
  const goal = CAREER_GOALS[state.careerOptions.goal];
  element('career-goal-progress').textContent = `${goal.name} · ${goalProgress(state)}/${goal.target}. Cumplirlo otorga 10 PP una vez por personaje. La carrera continúa después.`;
}
