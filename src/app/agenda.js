import { scheduleTasks, scheduleAffordability, campaignStage, SCHEDULE_ACTIVITIES } from '../features/campaign/schedule-rules.js';
import { LOCAL_ACTIONS } from '../features/elections/field.js';
import { ADS } from '../features/campaign/rules.js';
import { validAdBudget } from '../features/campaign/advertising.js';
import { campaignClimate } from '../features/electorate/rules.js';
import { POLICIES_CATALOG } from '../features/character/programs.js';
import { warn } from '../shared/dom.js';
import { GAME_STATE } from './state.js';
import { buildPoliticalCapital, executeCampaignAction, launchAdCampaign, fundraiseAction, performActivity } from '../features/campaign/actions.js';
import { activeElection } from '../features/elections/actions.js';
import { electionWeek, registrationWeek } from '../features/elections/rules.js';
import { element } from '../shared/dom.js';

export const AGENDA_PLANS = ['none', 'territory', 'campaign', 'balanced', 'custom'];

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
  renderCampaignSchedule();
}

export function configureAgenda() {
  const spending = Number(element('agenda-spending').value);
  const reserve = Number(element('agenda-reserve').value);
  if (![spending, reserve].every(value => Number.isSafeInteger(value) && value >= 0 && value <= 100_000_000)) return warn('El tope y la reserva deben ser montos enteros entre $0 y $100.000.000.');
  Object.assign(GAME_STATE.delegation, { spendingLimit: spending, reserve, pauseEvents: element('agenda-pause-events').checked });
  GAME_STATE.delegation.lastReport = 'Límites de delegación actualizados.';
  renderAgenda();
}

export function runAgendaPlan() {
  const { player, delegation, agendaPlan } = GAME_STATE;
  if (agendaPlan === 'none') return false;
  if (agendaPlan === 'custom') return runCustomSchedule();
  if (player.hours < 12) return false;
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
      launchAdCampaign('radio', 480_000);
      delegation.lastReport += ' Pauta radial dentro del límite semanal ($480.000).';
    }
  }
}

function renderCampaignSchedule() {
  const state = GAME_STATE;
  const plan = state.delegation;
  const stage = campaignStage(state);
  element('campaign-stage').textContent = stage.title;
  element('campaign-stage-goal').textContent = stage.goal;
  const end = state.localElection?.runoffWeek || electionWeek(state.year) || 44;
  element('campaign-road').value = Math.max(0, Math.min(100, (state.week - 8) / (end - 8) * 100));
  element('campaign-road-label').textContent = activeElection() ? `${Math.max(0, end - state.week)} semanas hasta la votación. Puedes avanzar de cuatro en cuatro; la agenda conserva sus límites y pausas.` : 'Prepara tu perfil y organización. La agenda electoral se activa cuando tengas una candidatura.';
  for (const [id, value] of Object.entries({ 'schedule-mode': plan.mode, 'schedule-ad': plan.ad, 'schedule-activity': plan.activity,
    'schedule-ad-budget': plan.adBudget, 'schedule-every': plan.every, 'schedule-total-budget': plan.spendingLimit, 'schedule-treasury-floor': plan.reserve })) {
    if (document.activeElement !== element(id)) element(id).value = value;
  }
  const policies = element('schedule-policy');
  policies.replaceChildren(new Option('Eje más relevante de la agenda', 'auto'), ...state.player.corePolicies.map(id => new Option(POLICIES_CATALOG.find(p => p.id === id).name, id)));
  policies.value = state.player.corePolicies.includes(plan.adPolicy) ? plan.adPolicy : 'auto';
  element('schedule-stop-funds').checked = plan.stopOnFunds;
  element('schedule-status').textContent = `${state.agendaPlan === 'custom' ? 'Programación activa' : 'Programación personalizada pausada'}. ${plan.lastReport}`;
}

export function configureCampaignSchedule() {
  const spending = Number(element('schedule-total-budget').value);
  const reserve = Number(element('schedule-treasury-floor').value);
  const amount = Number(element('schedule-ad-budget').value);
  const every = Number(element('schedule-every').value);
  const mode = element('schedule-mode').value;
  const ad = element('schedule-ad').value;
  const activity = element('schedule-activity').value;
  const adPolicy = element('schedule-policy').value;
  if (![spending, reserve].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 100_000_000) || !validAdBudget(amount) ||
      !['fixed','stages'].includes(mode) || !['none',...Object.keys(ADS)].includes(ad) || !SCHEDULE_ACTIVITIES.includes(activity) ||
      !Number.isInteger(every) || every < 1 || every > 4 || !['auto',...GAME_STATE.player.corePolicies].includes(adPolicy)) return warn('Revisa el presupuesto, la actividad y el anuncio elegidos.');
  Object.assign(GAME_STATE.delegation, { spendingLimit: spending, reserve, adBudget: amount, every, mode, ad, activity, adPolicy,
    stopOnFunds: element('schedule-stop-funds').checked, lastReport: 'Agenda guardada. Se ejecuta al avanzar una semana o al pulsar Ejecutar esta semana.' });
  GAME_STATE.agendaPlan = 'custom';
  renderAgenda();
}

function runCustomSchedule() {
  const state = GAME_STATE;
  const plan = state.delegation;
  const now = state.year * 52 + state.week;
  const election = activeElection();
  if (!election) { plan.lastReport = 'Agenda en espera: necesitas una candidatura activa.'; return false; }
  if (plan.lastRun === now) { plan.lastReport = 'La agenda ya se revisó esta semana. Vuelve al avanzar el turno.'; return false; }
  if (plan.pauseEvents && state.events.active) { plan.lastReport = 'Programación en pausa por un acontecimiento pendiente.'; return false; }
  plan.lastRun = now;
  const task = scheduleTasks(state);
  const report = [];
  let spent = 0;
  let stopped = false;
  const run = (label, costs, callback) => {
    const reason = scheduleAffordability(state, election, costs, spent);
    if (reason) { report.push(`${label}: omitido, ${reason}.`); if (reason.includes('fondos')) stopped = plan.stopOnFunds; return; }
    const before = state.finance.sequence;
    const hours = state.player.hours;
    callback();
    if (state.player.hours !== hours || state.finance.sequence !== before) { spent += costs.funds ?? 0; report.push(`${label}: realizado.`); }
    else report.push(`${label}: ya realizado o todavía no disponible.`);
  };
  if ((state.week - 8) % plan.every === 0 && task.activity !== 'none') {
    if (Object.hasOwn(LOCAL_ACTIONS, task.activity)) run(task.activity === 'mitin' ? 'Mitin político' : 'Actividad territorial', LOCAL_ACTIONS[task.activity], () => executeCampaignAction(task.activity));
    if (task.activity === 'fundraising' && state.campaign.fundraising < 2) run('Recaudación', { hours: 12 }, fundraiseAction);
    if (task.activity === 'community' && now - state.campaign.lastCommunity >= 4) run('Trabajo territorial', { hours: 12 }, buildPoliticalCapital);
    if (task.activity === 'recognition') run('Entrevista', { hours: 8 }, () => performActivity('entrevista'));
    if (task.activity === 'motivation') run('Asamblea', { hours: 10, funds: 100_000 }, () => performActivity('asamblea'));
  }
  if (!stopped && task.ad !== 'none' && !state.campaign[task.ad]) {
    const chosen = campaignClimate(state).policyResults.slice().sort((a, b) => b.urgency * b.fit - a.urgency * a.fit);
    const policy = state.player.corePolicies.includes(plan.adPolicy) ? plan.adPolicy : chosen[0]?.policy.id;
    run(ADS[task.ad].name, { hours: ADS[task.ad].hours, funds: plan.adBudget }, () => launchAdCampaign(task.ad, plan.adBudget, policy));
  }
  plan.lastReport = `Semana ${state.week}: ${report.join(' ') || 'Sin tareas programadas para esta semana.'} Gasto: $${spent.toLocaleString('es-CL')}.`;
  return stopped;
}

export function runAgendaNow() {
  if (GAME_STATE.agendaPlan === 'none') return warn('Guarda y activa una agenda antes de ejecutarla.');
  runAgendaPlan();
  window.renderAll();
}
