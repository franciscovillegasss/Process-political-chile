import { GAME_STATE } from './state.js';
import { buildPoliticalCapital, executeCampaignAction, launchAdCampaign } from '../features/campaign/actions.js';
import { activeElection } from '../features/elections/actions.js';
import { electionWeek, registrationWeek } from '../features/elections/rules.js';
import { element } from '../shared/dom.js';

export const AGENDA_PLANS = ['none', 'territory', 'campaign', 'balanced'];

export function setAgendaPlan(value) {
  if (!AGENDA_PLANS.includes(value)) return;
  GAME_STATE.agendaPlan = value;
  renderAgenda();
}

export function renderAgenda() {
  const { year, week, agendaPlan, mandate, localElection } = GAME_STATE;
  const first = electionWeek(year);
  const runoff = localElection?.year === year && !localElection.result ? localElection.runoffWeek : 0;
  const next = [
    [registrationWeek, 'Inscripción electoral'],
    [first, 'Escrutinio'],
    [runoff, 'Segunda vuelta'],
  ].filter(([date]) => first && date > week).sort((a, b) => a[0] - b[0])[0];
  const project = mandate?.project;
  const notes = [
    next ? `${next[1]} · semana ${next[0]}` : 'Sin hito electoral pendiente este año',
    project?.status === 'authorized' ? 'Alcaldía compromete fondos en el siguiente turno' : '',
    mandate?.auditDue ? `Informe de Alcaldía en ${Math.max(0, mandate.auditDue - year * 52 - week)} semanas` : '',
    project?.due ? `Entrega de ${project.name} en ${Math.max(0, project.due - year * 52 - week)} semanas` : '',
  ].filter(Boolean);
  element('agenda-next').textContent = notes.join(' · ');
  element('agenda-plan').value = agendaPlan;
  element('agenda-spending').value = GAME_STATE.delegation.spendingLimit;
  element('agenda-reserve').value = GAME_STATE.delegation.reserve;
  element('agenda-pause-events').checked = GAME_STATE.delegation.pauseEvents;
  element('agenda-report').textContent = GAME_STATE.delegation.lastReport;
}

export function configureAgenda() {
  const spending = Number(element('agenda-spending').value);
  const reserve = Number(element('agenda-reserve').value);
  if (![spending, reserve].every(value => Number.isSafeInteger(value) && value >= 0 && value <= 100_000_000)) return;
  Object.assign(GAME_STATE.delegation, { spendingLimit: spending, reserve, pauseEvents: element('agenda-pause-events').checked });
  GAME_STATE.delegation.lastReport = 'Límites de delegación actualizados.';
  renderAgenda();
}

export function runAgendaPlan() {
  const { player, delegation, agendaPlan } = GAME_STATE;
  if (agendaPlan === 'none' || player.hours < 12) return;
  if (delegation.pauseEvents && GAME_STATE.events.active) {
    delegation.lastReport = 'Delegación en pausa por un acontecimiento pendiente.';
    return;
  }
  if (agendaPlan === 'territory' && GAME_STATE.year * 52 + GAME_STATE.week - GAME_STATE.campaign.lastCommunity >= 4) {
    buildPoliticalCapital();
    delegation.lastReport = 'Se realizó trabajo territorial (12 h).';
  }
  const election = activeElection();
  if (['campaign', 'balanced'].includes(agendaPlan) && election) {
    executeCampaignAction('puerta_a_puerta');
    delegation.lastReport = 'Puerta a puerta delegado (12 h).';
    const generalCost = Math.max(0, 480_000 - (election.campaignFunds ?? 0) - (player.campaignReserve ?? 0));
    if (agendaPlan === 'balanced' && delegation.spendingLimit >= 480_000 && player.funds - generalCost >= delegation.reserve && player.hours >= 4) {
      launchAdCampaign('radio');
      delegation.lastReport += ' Pauta radial dentro del límite semanal ($480.000).';
    }
  }
}
