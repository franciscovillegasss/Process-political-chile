import { advanceOpposition } from '../features/opposition/rules.js';
import { advancePolicyEffects } from '../features/policy-effects/rules.js';
import { advanceElectoralLegacy } from '../features/electorate/legacy.js';
import { advanceOrganization } from '../features/organization/weekly.js';
import { recordMoney } from '../features/campaign/ledger.js';
import { advancePersonalWork } from '../features/campaign/personal-income.js';
import { publishBulletin } from '../features/newsroom/rules.js';
import { openNewsroom } from '../features/newsroom/view.js';
import { PACTS, allocateSeats } from '../features/elections/allocation.js';
import { simulateAdministrations } from '../features/world/administration.js';
import { ensureWorld, simulateWorldElections, renewWorld, chamberShares, syncPlayerOffice } from '../features/world/rules.js';
import { advanceRivals } from '../features/world/people.js';
import { advanceParty } from '../features/party/rules.js';
import { advanceEvents } from '../features/events/rules.js';
import { advanceSociety } from '../features/electorate/society.js';
import { campaignClimate } from '../features/electorate/rules.js';
import { completeCareerGoal, CAREER_GOALS } from '../features/career/succession.js';
import { advancePublicBudget, enactGovernmentProject, EXECUTIVES } from '../features/career/governance-rules.js';
import { showElectionBroadcast } from '../features/elections/broadcast.js';
import { grantCampaignWeek, grantOfficeWeek } from '../features/campaign/funding.js';
import { runAgendaPlan } from './agenda.js';
import { RM_PROFILE } from '../features/elections/rm-profile.js';
import { CHECKPOINT_KEY } from '../features/save/journal.js';
import { deliverMunicipalReport, executeCouncilAgreement } from '../features/career/municipal.js';
import { refreshCampaign, renderAll } from './render.js';
import { GAME_STATE, replaceState } from './state.js';
import { VOLUNTEER_LIMIT, weeklyCampaign } from '../features/campaign/rules.js';
import { renderStaffPanel, staffTotals } from '../features/campaign/staff.js';
import { renderCountry } from '../features/campaign/view.js';
import { retire } from '../features/career/profile.js';
import { renderPoliticiansDirectory } from '../features/career/roster.js';
import { RETIREMENT_AGE, calendarWeek, completeProject, recordCareer, renewRoster } from '../features/career/rules.js';
import { activeElection, resolveElection } from '../features/elections/actions.js';
import { electionWeek, registrationWeek } from '../features/elections/rules.js';
import { renderPublicOpinionTable } from '../features/electorate/opinion.js';
import { decayMessages, publicAgenda } from '../features/electorate/rules.js';
import { showToast } from '../shared/dom.js';
import { switchMainView } from '../ui/navigation.js';

function runWeeks(weeksToAdvance) {
  ensureWorld(GAME_STATE);
  const count = [1, 4].includes(weeksToAdvance) ? weeksToAdvance : 1;
  const previousAgenda = publicAgenda(GAME_STATE);
  let announced = false;
  let broadcast;
  let payrollWarning = false;
  for (let w = 0; w < count; w++) {
    GAME_STATE.week += 1;

    if (GAME_STATE.week > 52) {
      GAME_STATE.week = 1;
      GAME_STATE.year += 1;
      GAME_STATE.player.age += 1;
      renewRoster(GAME_STATE);
      renewWorld(GAME_STATE);
      GAME_STATE.newsFeed.unshift({ date: `Enero ${GAME_STATE.year}`, source: 'Crónica de la simulación',
        title: `Comienza el año político. Agenda pública: ${publicAgenda(GAME_STATE).title}.` });
      GAME_STATE.newsFeed.length = Math.min(36, GAME_STATE.newsFeed.length);
      if (GAME_STATE.player.age >= RETIREMENT_AGE) retire();
      renderPoliticiansDirectory();
      showToast('¡Año Nuevo Constitucional!', `Comienza el año ${GAME_STATE.year}. Tienes ${GAME_STATE.player.age} años cumplidos.`, 'success');
    }

    const player = GAME_STATE.player;
    grantOfficeWeek(GAME_STATE);
    const payroll = staffTotals().salaryWeekly;
    if (payroll > player.funds) {
      player.hiredStaffIds = [];
      payrollWarning = true;
      showToast('Equipo desvinculado', 'El presupuesto no alcanza para pagar la planilla.', 'warning');
    } else {
      player.funds -= payroll;
      if (payroll) recordMoney(GAME_STATE, 'treasury', -payroll, 'Planilla semanal del equipo');
    }
    const bonuses = staffTotals();
    player.hours = player.maxHours = player.baseHours + bonuses.bonusHours;
    advancePersonalWork(GAME_STATE);
    player.nameRecognition = Math.max(8, Math.min(100, player.nameRecognition + bonuses.bonusRecogWeekly - 0.15));
    GAME_STATE.volunteers = Math.min(VOLUNTEER_LIMIT, GAME_STATE.volunteers + bonuses.bonusVolunteersWeekly);
    const previousMacro = { ...GAME_STATE.macroMetrics };
    weeklyCampaign(GAME_STATE);
    simulateAdministrations(GAME_STATE);
    const newEvent = advanceEvents(GAME_STATE);
    if (newEvent) {
      const story = GAME_STATE.events.active;
      publishBulletin(GAME_STATE, { id: `event/${story.opened}`, kind: 'country', headline: story.title,
        body: story.type === 'debate' ? 'La campaña abre un espacio de debate. Las candidaturas tendrán que explicar qué proponen y cómo piensan llevarlo a cabo.' : `La agenda pública incorpora una nueva preocupación en ${story.issue.toLowerCase()}. Organizaciones y autoridades esperan una respuesta.`,
        impact: `Tienes ${story.deadline - story.opened} semanas para responder desde el panel de acontecimientos. Consulta sus opciones, costos y efectos antes de decidir.`, });
      GAME_STATE.newsFeed.unshift({ date: `Semana ${GAME_STATE.week}, ${GAME_STATE.year}`, source: 'País en Directo', title: story.title });
      GAME_STATE.newsFeed.length = Math.min(36, GAME_STATE.newsFeed.length);
    }
    advanceSociety(GAME_STATE);
    advanceParty(GAME_STATE);
    advanceOrganization(GAME_STATE);
    advanceRivals(GAME_STATE.localElection, GAME_STATE.week, campaignClimate(GAME_STATE), GAME_STATE.year);
    for (const detail of advancePublicBudget(GAME_STATE)) recordCareer(GAME_STATE, 'Presupuesto', detail);
    if (!EXECUTIVES.includes(player.officeId) && enactGovernmentProject(GAME_STATE, calendarWeek(GAME_STATE))) {
      recordCareer(GAME_STATE, 'Ejecución', `El Ejecutivo inició ${GAME_STATE.mandate.project.name}.`);
    }
    grantCampaignWeek(activeElection(), GAME_STATE.week, GAME_STATE);
    const committedProject = executeCouncilAgreement(GAME_STATE, calendarWeek(GAME_STATE), recordCareer);
    if (deliverMunicipalReport(GAME_STATE, calendarWeek(GAME_STATE), recordCareer)) showToast('Informe municipal', 'Alcaldía respondió a la solicitud de fiscalización.', 'info');
    if (completeProject(GAME_STATE)) showToast('Proyecto ejecutado', 'Consulta el efecto en Cargo e Historial.', 'success');
    advancePolicyEffects(GAME_STATE);
    advanceOpposition(GAME_STATE);
    advanceElectoralLegacy(GAME_STATE);
    if (Object.keys(previousMacro).some(key => previousMacro[key] !== GAME_STATE.macroMetrics[key])) {
      GAME_STATE.macroTrend = Object.fromEntries(Object.entries(previousMacro).map(([key, value]) =>
        [key, Math.round((GAME_STATE.macroMetrics[key] - value) * 10) / 10]));
    }
    if (GAME_STATE.week % 4 === 0 && GAME_STATE.mandate && !GAME_STATE.mandate.project && player.approval > 52) {
      player.approval = Math.max(52, player.approval - 0.35);
    }
    if (GAME_STATE.localElection?.year === GAME_STATE.year) decayMessages(GAME_STATE.localElection);
    if (GAME_STATE.week % 4 === 0) player.politicalPoints += bonuses.bonusPPMonthly;

    if (GAME_STATE.week % 4 === 0) {
      GAME_STATE.metricsHistory.push({ year: GAME_STATE.year, week: GAME_STATE.week, ...GAME_STATE.macroMetrics });
      GAME_STATE.metricsHistory = GAME_STATE.metricsHistory.slice(-104);
    }
    const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const mIdx = Math.min(11, Math.floor((GAME_STATE.week - 1) / 4.33));
    GAME_STATE.month = months[mIdx];
    const votingWeek = electionWeek(GAME_STATE.year);
    const runoffWeek = GAME_STATE.localElection?.year === GAME_STATE.year ? GAME_STATE.localElection.runoffWeek : 0;
    if (votingWeek && [registrationWeek, votingWeek, runoffWeek].includes(GAME_STATE.week)) {
      if (GAME_STATE.week === votingWeek || GAME_STATE.week === runoffWeek) {
        broadcast = resolveElection();
        simulateWorldElections(GAME_STATE);
        if (broadcast) broadcast.otherResults = GAME_STATE.world.results[0]?.year === GAME_STATE.year ? GAME_STATE.world.results[0].results.slice(0, 5) : [];
        if (!broadcast) publishBulletin(GAME_STATE, { id: `election/${GAME_STATE.year}`, kind: 'election', headline: `Chile renueva sus autoridades · elecciones ${GAME_STATE.year}`,
          body: GAME_STATE.world.results[0]?.results.slice(0, 3).join(' · ') || 'El calendario electoral del escenario completó una nueva votación.',
          impact: 'La composición de las autoridades y sus prioridades puede cambiar tus acuerdos. Consulta Elecciones y el directorio de Políticos.', });
        syncPlayerOffice(GAME_STATE);
        if (GAME_STATE.year % 4 === 1) {
          GAME_STATE.congress.lower = chamberShares(GAME_STATE, 'diputado') ?? GAME_STATE.congress.lower;
          GAME_STATE.congress.upper = chamberShares(GAME_STATE, 'senador') ?? GAME_STATE.congress.upper;
          if (broadcast) {
            for (const [key, total, title] of [['lower', 155, 'Cámara'], ['upper', 50, 'Senado']]) {
              const lists = PACTS.map(bloc => ({ ...bloc, votes: GAME_STATE.congress[key][bloc.id] }));
              allocateSeats(lists, total);
              broadcast.otherResults.push(`${title} · ${lists.map(bloc => `${bloc.name} ${bloc.seats}`).join(' · ')}`);
            }
          }
        }
        grantCampaignWeek(activeElection(), GAME_STATE.week, GAME_STATE);
        if (GAME_STATE.localElection.result) showToast('Escrutinio electoral', 'El resultado está disponible en Elecciones.', 'info');
        else showToast('Segunda vuelta', GAME_STATE.localElection.firstRound, 'info');
        renderPoliticiansDirectory();
      } else showToast('Inscripciones abiertas', 'Elige un cargo en Elecciones para iniciar tu campaña.', 'info');
      switchMainView('view-elections');
      announced = true;
      break;
    }
    if (newEvent && GAME_STATE.delegation.pauseEvents) {
      GAME_STATE.delegation.lastReport = 'Delegación en pausa por un acontecimiento pendiente.';
      showToast('Acontecimiento pendiente', GAME_STATE.events.active.title, 'warning');
      announced = true;
      break;
    }
    if (payrollWarning) break;
    if (committedProject) {
      showToast('Obra en ejecución', 'Alcaldía comprometió el presupuesto autorizado por el concejo.', 'info');
      announced = true;
      break;
    }
    if (runAgendaPlan()) { announced = true; break; }
  }

  if (completeCareerGoal(GAME_STATE)) recordCareer(GAME_STATE, 'Objetivo', `${CAREER_GOALS[GAME_STATE.careerOptions.goal].name} completado · +10 PP.`);
  const agenda = publicAgenda(GAME_STATE);
  if (!announced && !payrollWarning && agenda !== previousAgenda) showToast('Cambió la agenda pública', `${agenda.title}. Revisa el efecto en tus tres ejes.`);
  refreshCampaign();
  renderCountry(GAME_STATE);
  renderPublicOpinionTable();
  renderStaffPanel();
  return broadcast;
}

let advancing = false;

function advanceTurn(weeksToAdvance = 1, event) {
  if (advancing || event?.detail > 1) return;
  if (GAME_STATE.localElection?.pendingSummary) {
    switchMainView('view-elections');
    showToast('Recuento pendiente', 'Confirma el recuento en Elecciones antes de avanzar.', 'warning');
    return;
  }
  advancing = true;
  const previous = structuredClone(GAME_STATE);
  try {
    const broadcast = runWeeks(weeksToAdvance);
    if (broadcast) GAME_STATE.lastBroadcast = broadcast;
    if (GAME_STATE.profile === RM_PROFILE) localStorage.setItem(CHECKPOINT_KEY, JSON.stringify(GAME_STATE));
    if (event?.isTrusted && broadcast) showElectionBroadcast(broadcast);
    else if (event?.isTrusted) openNewsroom(true);
  } catch (error) {
    console.error('No se confirmó el turno', error);
    replaceState(previous);
    renderAll();
    showToast('Turno sin confirmar', 'Se conservó el estado anterior. Revisa el almacenamiento antes de reintentar.', 'error');
  } finally {
    advancing = false;
  }
}

export { advanceTurn };
