import { recordCivicSignal } from '../electorate/legacy.js';
import { recordCampaignHistory } from '../career/campaign-history.js';
import { quoteAd, validAdBudget } from './advertising.js';
import { recordMoney } from './ledger.js';
import { ACTIVITIES, activityReason, applyActivity } from './activities.js';
import { priorityRevision, applyPriority, programmeIds } from '../programme/rules.js';
import { POLL_TYPES, samplePoll } from './polling.js';
import { campaignPayment } from './funding.js';
import { localContactDiscount, recordLocalContact, recordMobilization } from '../territory/rules.js';
import { refreshCampaign } from '../../app/render.js';
import { GAME_STATE, pay } from '../../app/state.js';
import { ADS, CONTACTS, VOLUNTEER_LIMIT, focusBonus, volunteerImpact } from './rules.js';
import { staffTotals } from './staff.js';
import { calendarWeek, fundraisingYield } from '../career/rules.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { updateCompass } from '../character/compass.js';
import { activeElection, requireElection } from '../elections/actions.js';
import { LOCAL_ACTIONS, electionField } from '../elections/rules.js';
import { campaignClimate, messageImpact } from '../electorate/rules.js';
import { clp, element, showToast, warn } from '../../shared/dom.js';

function reportCampaign(title, detail) {
  const { campaign, week } = GAME_STATE;
  if (GAME_STATE.localElection?.year === GAME_STATE.year && GAME_STATE.localElection.office && !GAME_STATE.localElection.result) recordCampaignHistory(GAME_STATE, GAME_STATE.localElection);
  campaign.activity.unshift({ week, title, detail });
  campaign.activity.length = Math.min(campaign.activity.length, 20);
  showToast(title, detail, 'success');
  refreshCampaign();
}

const executeCampaignAction = function(key) {
  if (!Object.hasOwn(LOCAL_ACTIONS, key)) return;
  const election = requireElection();
  const action = LOCAL_ACTIONS[key];
  if (!election || !campaignPayment(election, { ...action, label: action.name || key }, pay, GAME_STATE.player, GAME_STATE)) return;
  const { player, campaign } = GAME_STATE;
  const policies = POLICIES_CATALOG.filter(policy => player.corePolicies.includes(policy.id));
  const issueMatch = policies.some(policy => action.issues.includes(policy.issue));
  const repeats = campaign.actionUses[key]++;
  const support = Math.round(action.support * (0.5 + player.attributes[action.attribute] / 100) *
    (issueMatch ? 1.15 : 1) * (key === 'puerta_a_puerta' ? 1 + focusBonus(GAME_STATE) / 100 : 1) / (1 + repeats * 0.38));
  election.support += support;
  if (key === 'mitin') {
    election.motivation = Math.min(100, (election.motivation ?? 40) + 6);
    player.nameRecognition = Math.min(100, player.nameRecognition + 0.6);
  }
  reportCampaign('Actividad de campaña', `+${support} puntos de campaña.${repeats ? ' La repetición de este formato reduce su efecto.' : ''}${issueMatch ? ' Incluye afinidad programática.' : ''}`);
};

const fundraiseAction = function() {
  const { campaign, player } = GAME_STATE;
  if (campaign.fundraising >= 2) return warn('Puedes organizar hasta dos cenas por semana.');
  if (!pay({ hours: 12 })) return;
  const raised = fundraisingYield(GAME_STATE, staffTotals().fundraisingBonus);
  campaign.fundraising++;
  campaign.donorFatigue = Math.min(8, campaign.donorFatigue + 1);
  player.funds += raised;
  recordMoney(GAME_STATE, 'treasury', raised, 'Cena de recaudación');
  reportCampaign('Recaudación', `+${clp(raised)} en fondos de campaña.`);
};

const launchAdCampaign = function(key, requestedAmount, requestedPolicy) {
  if (!Object.hasOwn(ADS, key)) return;
  const election = requireElection();
  const { campaign, player } = GAME_STATE;
  if (!election) return;
  if (campaign[key]) return warn('Esta pauta ya está contratada. Se renueva la próxima semana.');
  const policyId = requestedPolicy || element('marketing-policy-choice').value;
  const item = key === 'policy' ? campaignClimate(GAME_STATE).policyResults.find(item => item.policy.id === policyId) : null;
  if (key === 'policy' && !item) return warn('Elige uno de tus tres ejes para financiar su difusión.');
  const funds = requestedAmount ?? Number(element(`ad-budget-${key}`).value);
  const quote = quoteAd(key, funds, election.office, staffTotals(), item ? { urgency: item.urgency, impact: messageImpact(item, player.attributes.oratory) } : null);
  if (quote.error) return warn(quote.error);
  if (!campaignPayment(election, { ...quote, label: item ? `Difusión: ${item.policy.name}` : ADS[key].name }, pay, player, GAME_STATE)) return;
  campaign[key] = 1;
  campaign.adSpend[key] = funds;
  const recognition = Math.min(100 - player.nameRecognition, quote.recognition);
  player.nameRecognition += recognition;
  if (item) {
    election.messages[item.policy.id] = Math.min(4, item.emphasis + quote.emphasis);
    recordCivicSignal(GAME_STATE, election.office === 'presidente' ? 'Chile' : ['diputado','senador','gobernador','core'].includes(election.office) ? player.region : player.commune, item.policy, Math.min(2, quote.emphasis));
  }
  election.support += quote.support;
  reportCampaign(item ? `Difusión: ${item.policy.name}` : ADS[key].name, `${clp(funds)} invertidos · +${recognition.toFixed(2)} pp de reconocimiento y +${quote.support} puntos de campaña. El alcance considera el cargo y tiene rendimientos decrecientes.`);
};

export function setAdBudget(key, value) {
  const amount = Number(value);
  if (!Object.hasOwn(ADS, key) || !validAdBudget(amount)) return warn('El presupuesto debe ser un número entero entre $10.000 y $20.000.000.');
  GAME_STATE.campaign.adBudgets[key] = amount;
  refreshCampaign();
}

const meetContact = function(id) {
  const election = requireElection();
  const contact = CONTACTS.find(item => item.id === id);
  if (!election || !contact) return;
  const { campaign, player } = GAME_STATE;
  const aligned = POLICIES_CATALOG.some(policy => player.corePolicies.includes(policy.id) && contact.issues.includes(policy.issue));
  const needed = Math.max(1, (aligned ? 1 : 2) - localContactDiscount(GAME_STATE, id));
  if (campaign.endorsements[id]) return warn('Este contacto ya confirmó su respaldo.');
  if (!pay({ hours: 8 })) return;
  campaign.contacts[id]++;
  if (campaign.contacts[id] >= needed) {
    campaign.endorsements[id] = true;
    recordLocalContact(GAME_STATE, id);
    election.support += contact.support;
    reportCampaign('Respaldo confirmado', `${contact.name} · +${contact.support} puntos de campaña.`);
  } else reportCampaign('Contacto realizado', `${contact.name} · falta una reunión para conseguir su respaldo.`);
};

const commissionPoll = function() {
  const election = requireElection();
  const { campaign, player, year, week } = GAME_STATE;
  const type = element('poll-type').value;
  if (!Object.hasOwn(POLL_TYPES, type)) return;
  if (!election) return;
  if (campaign.polls.some(poll => poll?.year === year && poll.week === week)) return warn('Ya encargaste un sondeo esta semana. Vuelve la próxima.');
  if (!campaignPayment(election, { hours: 0, funds: POLL_TYPES[type].funds }, pay, GAME_STATE.player, GAME_STATE)) return;
  const field = electionField(election, player, week, campaignClimate(GAME_STATE), GAME_STATE.roster);
  const poll = samplePoll(field, type, staffTotals().pollAccuracy);
  campaign.polls.unshift({ year, week, office: field.office.name, ...poll });
  campaign.polls.length = Math.min(campaign.polls.length, 12);
  reportCampaign('Sondeo disponible', `Tu intención de voto estimada es ${poll.share.toFixed(1)} % (±${poll.margin.toLocaleString('es-CL')} pp). Consulta Encuestas.`);
};

const promotePolicy = function(id) {
  const election = requireElection();
  if (!election) return;
  const { campaign, player } = GAME_STATE;
  const item = campaignClimate(GAME_STATE).policyResults.find(entry => entry.policy.id === id);
  if (!item) return warn('Elige uno de tus ejes actuales.');
  if (campaign.policyWeek) return warn('Ya promoviste un eje esta semana. Vuelve la próxima.');
  if (!pay({ hours: 10 })) return;
  campaign.policyWeek = 1;
  recordCivicSignal(GAME_STATE, election.office === 'presidente' ? 'Chile' : ['diputado','senador','gobernador','core'].includes(election.office) ? player.region : player.commune, item.policy);
  const support = messageImpact(item, player.attributes.oratory);
  election.messages[id] = Math.min(4, item.emphasis + 1.6);
  election.support += support;
  reportCampaign('Eje promovido', `${item.policy.name} · +${support} puntos de campaña. El énfasis irá perdiendo fuerza si dejas de comunicarlo.`);
};

const revisePolicy = function() {
  const previous = element('revision-current').value;
  const replacement = element('revision-new').value;
  const revision = priorityRevision(GAME_STATE, previous, replacement);
  if (revision.error) return warn(revision.error);
  if (revision.changesConviction && programmeIds(GAME_STATE.player).length >= 18) return warn('Retira una propuesta del programa antes de adoptar otra.');
  if (!pay(revision)) return;
  applyPriority(GAME_STATE, previous, replacement, revision.changesConviction);
  updateCompass('profile', programmeIds(GAME_STATE.player));
  reportCampaign('Prioridades actualizadas', revision.changesConviction
    ? 'Adoptaste una posición nueva. Durante la campaña esto consume PP y afecta la confianza.'
    : 'Reordenaste tu campaña dentro del programa. Mantienes tus convicciones y las promesas del mandato.');
};

const manageVolunteers = function(action) {
  const { campaign, volunteers } = GAME_STATE;
  if (action === 'recruit') {
    const recruits = Math.max(0, Math.min(30, VOLUNTEER_LIMIT - volunteers));
    if (!recruits) return warn('Llegaste al límite de 500 voluntarios.');
    if (!campaignPayment(activeElection(), { hours: 8, funds: 100_000 }, pay, GAME_STATE.player, GAME_STATE)) return;
    GAME_STATE.volunteers += recruits;
    reportCampaign('Reclutamiento', `+${recruits} voluntarios se sumaron a la brigada.`);
  } else if (action === 'train') {
    const trainees = Math.max(0, Math.min(25, volunteers - campaign.trained));
    if (!trainees) return warn('Recluta voluntarios nuevos para capacitarlos.');
    if (!pay({ hours: 8 })) return;
    campaign.trained += trainees;
    reportCampaign('Capacitación', `${trainees} voluntarios capacitados para movilización electoral.`);
  } else if (action === 'deploy') {
    const election = requireElection();
    if (!election) return;
    if (!volunteers) return warn('Primero recluta voluntarios.');
    if (campaign.mobilized) return warn('Tu brigada ya se movilizó. Se habilita la próxima semana.');
    if (!pay({ hours: 6 })) return;
    campaign.mobilized = volunteers;
    recordMobilization(GAME_STATE, campaign.mobilized);
    const support = volunteerImpact(campaign.mobilized, campaign.trained);
    election.support += support;
    election.motivation = Math.min(100, (election.motivation ?? 40) + Math.min(10, volunteers / 30));
    reportCampaign('Brigada movilizada', `${campaign.mobilized} voluntarios · +${support} puntos de campaña. Disponibles nuevamente la próxima semana.`);
  }
};

const buildPoliticalCapital = function() {
  const { campaign, player } = GAME_STATE;
  if (calendarWeek(GAME_STATE) - campaign.lastCommunity < 4) return warn('El trabajo territorial da PP una vez cada cuatro semanas.');
  if (!pay({ hours: 12 })) return;
  campaign.lastCommunity = calendarWeek(GAME_STATE);
  const points = player.politicalPoints < 10 ? 5 : 3;
  player.politicalPoints += points;
  reportCampaign('Trabajo territorial', `+${points} PP al organizar una actividad comunitaria.`);
};

const restPolitician = function() {
  const { campaign, player } = GAME_STATE;
  if (campaign.rested || player.hours >= player.maxHours) return warn('Puedes recuperar horas una vez por semana, después de una actividad.');
  campaign.rested = true;
  const recovered = Math.min(6, player.maxHours - player.hours);
  player.hours += recovered;
  reportCampaign('Descanso', `+${recovered} horas recuperadas esta semana.`);
};

const personalContribution = function() {
  const { player } = GAME_STATE;
  const amount = Math.min(500_000, player.personalFunds);
  if (!amount) return warn('Agotaste tus ahorros personales.');
  player.personalFunds -= amount;
  player.funds += amount;
  recordMoney(GAME_STATE, 'personal', -amount, 'Aporte propio a tesorería');
  recordMoney(GAME_STATE, 'treasury', amount, 'Aporte desde ahorros personales');
  reportCampaign('Aporte propio', `${clp(amount)} transferidos desde tus ahorros personales.`);
};

export { reportCampaign, executeCampaignAction, fundraiseAction, launchAdCampaign, meetContact, commissionPoll, promotePolicy, revisePolicy, manageVolunteers, buildPoliticalCapital, restPolitician, personalContribution };

export function performActivity(key) {
  const election = activeElection();
  const reason = activityReason(GAME_STATE, key, election);
  if (reason) return warn(reason);
  if (!campaignPayment(election, ACTIVITIES[key], pay, GAME_STATE.player, GAME_STATE)) return;
  const detail = applyActivity(GAME_STATE, key, election);
  reportCampaign(ACTIVITIES[key].name, detail);
}
