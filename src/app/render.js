import { renderOpposition } from '../features/opposition/view.js';
import { renderPolicyEffects } from '../features/policy-effects/view.js';
import { renderOrganization } from '../features/organization/view.js';
import { renderNewsroom } from '../features/newsroom/view.js';
import { OFFICE_ALLOWANCES } from '../features/campaign/funding.js';
import { renderAvailability } from '../ui/availability.js';
import { programmeIds, ensureProgramme } from '../features/programme/rules.js';
import { renderEvents } from '../features/events/view.js';
import { renderParty } from '../features/party/view.js';
import { renderSuccession } from '../features/career/succession-view.js';
import { renderAgenda } from './agenda.js';
import { GAME_STATE } from './state.js';
import { renderStaffPanel, staffTotals } from '../features/campaign/staff.js';
import { renderContiguousMap, renderMapFocus } from '../features/campaign/territory.js';
import { renderCampaign, renderCountry } from '../features/campaign/view.js';
import { renderNewsFeed } from '../features/career/news.js';
import { renderCareer, renderProfileAttributes } from '../features/career/profile.js';
import { renderPoliticiansDirectory } from '../features/career/roster.js';
import { fundraisingYield } from '../features/career/rules.js';
import { updateCompass } from '../features/character/compass.js';
import { renderCongressHemiciclo, renderLegislativeHistory } from '../features/congress/chambers.js';
import { activeElection } from '../features/elections/actions.js';
import { renderDHondtD3Visualization, renderElectoralPactsCatalog } from '../features/elections/pacts.js';
import { electionWeek } from '../features/elections/rules.js';
import { renderLocalElection } from '../features/elections/view.js';
import { renderPublicOpinionTable } from '../features/electorate/opinion.js';
import { clp, element } from '../shared/dom.js';

function refreshCampaign() {
  renderNewsroom();
  ensureProgramme(GAME_STATE.player);
  renderEvents(GAME_STATE);
  renderParty(GAME_STATE);
  renderOrganization();
  renderOpposition();
  renderPolicyEffects();
  renderSuccession(GAME_STATE);
  renderPlayerStats();
  renderLocalElection();
  renderCampaign(GAME_STATE, activeElection());
  renderCareer();
  renderAvailability(GAME_STATE);
}

function renderPlayerStats() {
  renderAgenda();
  document.getElementById('stat-player-name').textContent = `${GAME_STATE.player.name || 'Sin Nombre'} (${GAME_STATE.player.age} años)`;
  document.getElementById('stat-player-party').textContent = GAME_STATE.player.partyId === 'CUSTOM' ? GAME_STATE.party.custom.acronym : GAME_STATE.player.partyId;
  document.getElementById('stat-player-office').textContent = GAME_STATE.player.currentOffice;
  document.getElementById('stat-pp').textContent = `${GAME_STATE.player.politicalPoints} PP`;
  document.getElementById('clock-date-disp').textContent = `Semana ${GAME_STATE.week} / 52, ${GAME_STATE.month} ${GAME_STATE.year}`;
  document.getElementById('card-funds-disp').textContent = `$${GAME_STATE.player.funds.toLocaleString('es-CL')}`;
  document.getElementById('card-hours-disp').textContent = `${GAME_STATE.player.hours} / ${GAME_STATE.player.maxHours} hrs`;
  document.getElementById('card-recognition-disp').textContent = `${GAME_STATE.player.nameRecognition.toFixed(1)}%`;

  const finFunds = document.getElementById('finance-total-funds');
  if (finFunds) finFunds.textContent = `$${GAME_STATE.player.funds.toLocaleString('es-CL')}`;

  const badgeEl = document.getElementById('clock-election-badge');
  if (badgeEl) {
    const { year, week } = GAME_STATE;
    const vote = electionWeek(year);
    badgeEl.textContent = !vote ? 'Año sin elección regular'
      : week >= vote ? `Resultados electorales ${year}` : `Elecciones · semana ${vote}, ${year}`;
  }

  const domDisp = document.getElementById('profile-domicile-disp');
  if (domDisp) {
    domDisp.textContent = `Domicilio Electoral: ${GAME_STATE.player.commune || 'Sin definir'} (${GAME_STATE.player.district || 'Sin distrito'})`;
  }

  const player = GAME_STATE.player;
  renderMapFocus();
  element('donor-outlook').textContent = `Próxima cena: ${clp(fundraisingYield(GAME_STATE, staffTotals().fundraisingBonus))} · fatiga ${GAME_STATE.campaign.donorFatigue}/8`;
  element('personal-funds').textContent = `Ahorros: ${clp(player.personalFunds)}`;
  element('stat-approval').textContent = element('office-approval-disp').textContent = `${player.approval.toFixed(1)}%`;
  if (element('office-income')) element('office-income').textContent = `Asignación política: ${clp(OFFICE_ALLOWANCES[player.officeId] ?? 0)} por semana · reserva de campaña ${clp(player.campaignReserve ?? 0)}. Se abona al avanzar el turno.`;
  element('office-title-disp').textContent = player.currentOffice;
  element('office-status-subtitle').textContent = player.officeEndYear ? `Próxima renovación: ${player.officeEndYear}` : '';
}

const renderAll = function() {
  renderNewsroom();
  ensureProgramme(GAME_STATE.player);
  renderEvents(GAME_STATE);
  renderParty(GAME_STATE);
  renderOrganization();
  renderOpposition();
  renderPolicyEffects();
  renderSuccession(GAME_STATE);
  renderPlayerStats();
  renderStaffPanel();
  renderContiguousMap();
  renderPublicOpinionTable();
  renderNewsFeed();
  renderCongressHemiciclo();
  renderLegislativeHistory();
  renderPoliticiansDirectory();
  renderElectoralPactsCatalog();
  renderDHondtD3Visualization();
  renderProfileAttributes();
  updateCompass('profile', programmeIds(GAME_STATE.player));
  renderLocalElection();
  renderCampaign(GAME_STATE, activeElection());
  renderCareer();
  renderAvailability(GAME_STATE);
  renderCountry(GAME_STATE);
};

export { refreshCampaign, renderPlayerStats, renderAll };
