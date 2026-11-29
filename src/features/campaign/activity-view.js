import { ACTIVITIES, activityReason } from './activities.js';
import { restrictedBalance } from './funding.js';
import { resourceReason } from '../../ui/requirements.js';
import { card } from '../../ui/cards.js';
import { element, clp } from '../../shared/dom.js';
export function renderActivities(state, election) {
  element('purpose-activities').replaceChildren(...Object.entries(ACTIVITIES).map(([key, action]) => {
    const reason = activityReason(state, key, election) || resourceReason(state.player, action, restrictedBalance(election, state.player));
    return card(`${action.name} · ${action.goal}`, `${action.detail}\n${action.hours} h${action.funds ? ' · ' + clp(action.funds) : ''}`, {
      label: 'Realizar actividad', disabled: Boolean(reason), reason, run: () => window.performActivity(key),
    });
  }));
  element('participation-status').textContent = `Voto ${state.electoralRules.compulsory ? 'obligatorio' : 'voluntario'} en el escenario. ${election?.turnoutEnabled ? 'Motivación de tus votantes: ' + (election.motivation ?? 40).toFixed(1) + '/100. Se desgasta 0,75 por semana. ' : election ? 'Esta candidatura mantiene el conteo anterior; la motivación estará disponible en la próxima inscripción. ' : ''}El reconocimiento no garantiza apoyo y el apoyo no garantiza participación. La motivación pesa más con voto voluntario.`;
}
