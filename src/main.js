import { startOppositionTask } from './features/opposition/actions.js';
import { renderOpposition } from './features/opposition/view.js';
import { renderPersonalNegotiation } from './features/career/negotiation-view.js';
import { negotiateWithPerson } from './features/career/governance.js';
import { respondLeadership } from './features/organization/actions.js';
import { openOpposition } from './ui/navigation.js';
import { recruitPolitician, scoutPolitician, claimPartyDirection, fundOrganization, mentorPolitician, nominateProtege, configureProtegeCampaign, configureOrganizationLimit, pushProtegeCampaign, cancelProtegeCampaign } from './features/organization/actions.js';
import { openOrganization } from './ui/navigation.js';
import { earnPersonalIncome, setPersonalWork } from './features/campaign/income-actions.js';
import { openCampaignSchedule } from './ui/navigation.js';
import { openNewsroom, closeNewsroom, openNewsContext, setNewsroomAutomatic } from './features/newsroom/view.js';
import './features/newsroom/styles.css';
import { GAME_STATE } from './app/state.js';
import { watchAvailability, explainElectionCalendar } from './ui/availability.js';
import { organizeParty } from './features/party/foundation-actions.js';
import { chooseCareerOption } from './features/career/succession-view.js';
import { partyMeeting, seekNomination, negotiateCoalition, changeFaction } from './features/party/actions.js';
import { respondToEvent } from './features/events/actions.js';
import { meetPolitician, backPolitician } from './features/world/actions.js';
import { adoptProgramme, editProgramme } from './features/programme/actions.js';
import { startGovernmentProject, negotiateGovernment, voteGovernment, implementGovernment, withdrawGovernment, financePublicService } from './features/career/governance.js';
import { replayBroadcast } from './features/elections/broadcast.js';
import { setAgendaPlan, configureAgenda, configureCampaignSchedule, runAgendaNow } from './app/agenda.js';
import { renderAll } from './app/render.js';
import { advanceTurn } from './app/turn.js';
import { buildPoliticalCapital, commissionPoll, executeCampaignAction, fundraiseAction, launchAdCampaign, manageVolunteers, meetContact, personalContribution, performActivity, setAdBudget, promotePolicy, restPolitician, revisePolicy } from './features/campaign/actions.js';
import { filterStaffRole, fireStaff, hireStaff, renderStaffPanel } from './features/campaign/staff.js';
import { renderContiguousMap } from './features/campaign/territory.js';
import { holdHearing, manageLocalOffice, proposeProject, voteProject, withdrawMunicipal } from './features/career/mandate.js';
import { renderNewsFeed } from './features/career/news.js';
import { changeDomicile, initDomicile, renderCareer, renderProfileAttributes, retirePolitician } from './features/career/profile.js';
import { renderPoliticiansDirectory } from './features/career/roster.js';
import { adjustAttribute, p1HandleAgeChange, p1RandomName, p1RenderFactions, p1RenderParties, p1UpdateProfessions } from './features/character/identity.js';
import { backToPage1Identity, finishFullCharacterCreation, goToPage2Territory, openNewGameWizard } from './features/character/wizard.js';
import { initPrograms, p2RenderPoliciesCatalog, p2TogglePolicy } from './features/character/platform.js';
import { p2HandleCommuneChange, p2HandleDistrictChange, p2HandleRegionChange, p2HandleYearChange, p2InitTerritoryCascades } from './features/character/territory.js';
import { renderCongressHemiciclo, renderLegislativeHistory, setCongressChamber } from './features/congress/chambers.js';
import { registerCandidate, resolvePendingElection } from './features/elections/actions.js';
import { renderDHondtD3Visualization, renderElectoralPactsCatalog, resetDHondtSliders, togglePactMembership, updateDHondtSimulation } from './features/elections/pacts.js';
import { renderPublicOpinionTable } from './features/electorate/opinion.js';
import { exportGameJson, importGameJson, loadGameQuick, recoverGame, resetGameConfirm, saveGameQuick } from './features/save/storage.js';
import { CHILE_PARTIES } from './shared/parties.js';
import { dismissNotice, showToast } from './shared/dom.js';
import { openCampaignPolls, switchMainView, switchSubpanel, toggleSessionMenu } from './ui/navigation.js';

import './ui/styles.css';
import './ui/shell.css';

Object.assign(window, {
  startOppositionTask, renderOpposition, openOpposition, renderPersonalNegotiation, negotiateWithPerson, respondLeadership,
  recruitPolitician, scoutPolitician, claimPartyDirection, fundOrganization, mentorPolitician, nominateProtege, configureProtegeCampaign, configureOrganizationLimit, pushProtegeCampaign, cancelProtegeCampaign, openOrganization,
  recruitSelectedPolitician: () => recruitPolitician(document.getElementById('network-recruit-person').value),
  workOnOrganization: partyMeeting,
  earnPersonalIncome, setPersonalWork, openCampaignSchedule, configureCampaignSchedule, runAgendaNow, setAdBudget,
  openNewsroom, closeNewsroom, openNewsContext, setNewsroomAutomatic,
  organizeParty, performActivity,
  explainElectionCalendar: () => explainElectionCalendar(GAME_STATE),
  chooseCareerOption,
  partyMeeting, seekNomination, negotiateCoalition, changeFaction, respondToEvent,
  meetPolitician, backPolitician,
  adoptProgramme, editProgramme,
  startGovernmentProject, negotiateGovernment, voteGovernment, implementGovernment, withdrawGovernment, financePublicService,
  registerCandidate,
  resolvePendingElection,
  replayBroadcast,
  executeCampaignAction,
  fundraiseAction,
  launchAdCampaign,
  meetContact,
  commissionPoll,
  promotePolicy,
  revisePolicy,
  manageVolunteers,
  manageLocalOffice,
  buildPoliticalCapital,
  restPolitician,
  personalContribution,
  proposeProject,
  holdHearing,
  voteProject,
  withdrawMunicipal,
  retirePolitician,
  changeDomicile,
  adjustAttribute,
  p1HandleAgeChange,
  p1UpdateProfessions,
  p1RandomName,
  p1RenderParties,
  p1RenderFactions,
  goToPage2Territory,
  backToPage1Identity,
  p2HandleYearChange,
  p2InitTerritoryCascades,
  p2HandleRegionChange,
  p2HandleDistrictChange,
  p2HandleCommuneChange,
  p2RenderPoliciesCatalog,
  p2TogglePolicy,
  finishFullCharacterCreation,
  resetDHondtSliders,
  updateDHondtSimulation,
  renderDHondtD3Visualization,
  filterStaffRole,
  hireStaff,
  fireStaff,
  renderStaffPanel,
  advanceTurn,
  renderAll,
  renderCareer,
  renderProfileAttributes,
  renderContiguousMap,
  renderPublicOpinionTable,
  renderNewsFeed,
  setCongressChamber,
  renderCongressHemiciclo,
  renderLegislativeHistory,
  renderPoliticiansDirectory,
  renderElectoralPactsCatalog,
  togglePactMembership,
  switchMainView,
  openCampaignPolls,
  switchSubpanel,
  toggleSessionMenu,
  openNewGameWizard,
  saveGameQuick,
  loadGameQuick,
  exportGameJson,
  importGameJson,
  resetGameConfirm,
  recoverGame,
  setAgendaPlan,
  configureAgenda,
  dismissNotice,
  showToast
});

window.addEventListener('DOMContentLoaded', () => {
  initPrograms();
  initDomicile();
  p1RenderParties();
  p1RenderFactions(CHILE_PARTIES.find(p => p.id === 'IND'));
  p1UpdateProfessions(25);

  loadGameQuick(true);
  renderAll();
  watchAvailability(() => GAME_STATE);
});
