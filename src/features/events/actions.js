import { GAME_STATE, pay } from '../../app/state.js';
import { availablePublicBudget } from '../career/governance-rules.js';
import { recordCareer } from '../career/rules.js';
import { campaignClimate } from '../electorate/rules.js';
import { reportCampaign } from '../campaign/actions.js';
import { eventOptions, finishEvent, advanceEvents } from './rules.js';
import { warn } from '../../shared/dom.js';

export function respondToEvent(id) {
  if (!GAME_STATE.events.active) return;
  const event = GAME_STATE.events.active;
  if (event.type === 'debate' && (!GAME_STATE.localElection || GAME_STATE.localElection.result || event.election !== `${GAME_STATE.year}/${GAME_STATE.localElection.office}`)) {
    advanceEvents(GAME_STATE);
    reportCampaign('Debate cerrado', 'La contienda de este debate ya terminó.');
    return;
  }
  const option = eventOptions(GAME_STATE).find(option => option.id === id);
  if (!option) return;
  if (option.publicFunds && availablePublicBudget(GAME_STATE) < option.publicFunds) return warn('No hay saldo público libre para esta respuesta.');
  if (!pay(option)) return;
  if (option.publicFunds) GAME_STATE.mandate.budget -= option.publicFunds;
  const detail = finishEvent(GAME_STATE, option, campaignClimate(GAME_STATE));
  recordCareer(GAME_STATE, 'Acontecimiento', detail);
  reportCampaign('Respuesta registrada', detail);
}
