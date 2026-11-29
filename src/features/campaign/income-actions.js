import { GAME_STATE, pay } from '../../app/state.js';
import { incomeOpportunity, creditPersonalIncome } from './personal-income.js';
import { reportCampaign } from './actions.js';
import { clp, warn } from '../../shared/dom.js';

export function earnPersonalIncome(kind) {
  const offer = incomeOpportunity(GAME_STATE, kind);
  if (offer.error) return warn(offer.error);
  if (!pay({ hours: offer.hours })) return;
  creditPersonalIncome(GAME_STATE, kind, offer.amount);
  reportCampaign(offer.label, `${clp(offer.amount)} ingresaron a tus ahorros personales. Puedes conservarlos o aportarlos a la tesorería.`);
}

export function setPersonalWork(enabled) {
  GAME_STATE.player.workContract = Boolean(enabled);
  reportCampaign('Trabajo parcial', enabled ? 'Cada nueva semana dedicarás 8 h a un trabajo parcial y recibirás $120.000 personales.' : 'El trabajo parcial quedó desactivado.');
}
