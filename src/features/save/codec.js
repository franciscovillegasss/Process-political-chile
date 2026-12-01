import { validatePolicyEffects, validateElectoralLegacy } from '../policy-effects/save.js';
import { validateOpposition } from '../opposition/save.js';
import { validateOrganization } from '../organization/save.js';
import { recordCampaignHistory, recoverCampaignHistory, validateCampaignHistory } from '../career/campaign-history.js';
import { validateFinance } from '../campaign/ledger.js';
import { validateSchedule } from '../campaign/schedule-rules.js';
import { validAdBudget } from '../campaign/advertising.js';
import { validateNewsroom } from '../newsroom/rules.js';
import { restoreElection } from './election.js';
import { restore } from './structure.js';
import { validateWorld } from '../world/save.js';
import { validateEvents } from '../events/save.js';
import { validateParty } from '../party/save.js';
import { beginPromises } from '../career/promises.js';
import { validateGovernance } from './governance.js';
import { CLASSIC_PROFILE, RM_PROFILE, profileAllows, profileSeats } from '../elections/rm-profile.js';
import { COUNCIL_BLOCS, MUNICIPAL_PROJECTS, councilDecision, municipalTerms } from '../career/municipal.js';
import { firstRoundSnapshot } from '../elections/runoff.js';
import { campaignClimate } from '../electorate/rules.js';
import { initialState } from '../../app/state.js';
import { CONTACTS, VOLUNTEER_LIMIT } from '../campaign/rules.js';
import { newRoster, openMandate } from '../career/rules.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { OFFICES, electionField, electionWeek } from '../elections/rules.js';
import { CHILE_GEO } from '../../shared/geography.js';
import { CHILE_PARTIES } from '../../shared/parties.js';
import { STAFF_CATALOG } from '../campaign/staff-catalog.js';

export function decodeSave(raw) {
  const value = JSON.parse(raw);
  if (value?.schemaVersion !== undefined && ![0, 1].includes(value.schemaVersion)) throw new Error('Versión de partida incompatible');
  const defaults = initialState();
  if (!value?.player || typeof value.player.name !== 'string' || !Number.isInteger(value.year) || !Number.isInteger(value.week) ||
      value.week < 1 || value.week > 52) throw new Error('Partida inválida');
  const next = restore(defaults, value);
  next.schemaVersion = 1;
  const { player } = next;
  if (value.player.baseHours === undefined) { player.hours += 40; player.maxHours += 40; player.baseHours = 100; }
  if (value.campaignHistory === undefined) recoverCampaignHistory(next);
  if (![CLASSIC_PROFILE, RM_PROFILE].includes(next.profile) || !profileAllows(next.profile, player.region, player.officeId) ||
      !['none','territory','campaign','balanced','custom'].includes(next.agendaPlan)) throw new Error('Perfil de escenario inválido');
  const bounded = (number, min, max) => Number.isFinite(number) && number >= min && number <= max;
  if (!bounded(next.year, 1900, 9999) || !bounded(player.age, 18, 110) ||
      !bounded(player.funds, 0, Number.MAX_SAFE_INTEGER) || !bounded(player.personalFunds, 0, Number.MAX_SAFE_INTEGER) ||
      !bounded(player.politicalPoints, 0, Number.MAX_SAFE_INTEGER) || !bounded(player.hours, 0, player.maxHours) ||
      !bounded(player.maxHours, 60, 160) || !bounded(player.approval, 0, 100) || !bounded(player.nameRecognition, 0, 100) ||
      !(CHILE_PARTIES.some(party => party.id === player.partyId) || (player.partyId === 'CUSTOM' && next.party.custom?.registered)) || player.corePolicies.length !== 3 ||
      new Set(player.corePolicies).size !== 3 || !player.corePolicies.every(id => POLICIES_CATALOG.some(policy => policy.id === id)) ||
      !Object.values(player.attributes).every(score => bounded(score, 0, 100)) ||
      !player.hiredStaffIds.every(id => STAFF_CATALOG.some(staff => staff.id === id))) throw new Error('Perfil inválido');
  if (player.commune === 'Santiago Centro') player.commune = 'Santiago';
  if (!CHILE_GEO[player.region]?.districts[player.district]?.communes.includes(player.commune)) throw new Error('Domicilio inválido');
  if (!value.roster) next.roster = newRoster(next.year);
  if (next.roster.length !== 12 || !next.roster.every(person => typeof person?.name === 'string' &&
      CHILE_PARTIES.some(party => party.id === person.party) && Number.isInteger(person.born) &&
      bounded(person.generation, 1, 1000) && bounded(person.victories, 0, 10000) &&
      (person.office === '' || Object.hasOwn(OFFICES, person.office)))) throw new Error('Directorio inválido');
  if (![...next.career, ...next.newsFeed, ...next.legislativeHistory].every(entry => entry && typeof entry === 'object' && !Array.isArray(entry))) {
    throw new Error('Historial inválido');
  }
  restoreElection(next);
  const race = next.localElection;
  if (value.campaignHistory === undefined && race?.year === next.year && race.office && !race.result) {
    const entry = recordCampaignHistory(next, race);
    if (race.pendingSummary) { entry.status = 'pending'; entry.summary = race.pendingSummary; }
    else if (race.runoffWeek) { entry.status = 'runoff'; entry.summary = race.firstRound; }
  }
  if (value.localElection?.turnoutEnabled === undefined && race?.electorate && !race.result && !race.pendingSummary && !race.runoffWeek) race.turnoutEnabled = true;
  if (!next.player.officeId) {
    const legacyTitle = /^(Concejal|Alcalde|Diputado|Gobernador|Senador|Presidente)\b/.exec(next.player.currentOffice);
    next.player.officeId = legacyTitle?.[1].toLowerCase() || '';
  }
  if (next.player.officeId && (!profileAllows(next.profile, player.region, next.player.officeId) || !Object.hasOwn(OFFICES, next.player.officeId))) throw new Error('Cargo inválido');
  if (!value.campaign?.endorsements) {
    for (const contact of CONTACTS) {
      const aligned = POLICIES_CATALOG.some(policy => next.player.corePolicies.includes(policy.id) && contact.issues.includes(policy.issue));
      next.campaign.endorsements[contact.id] = next.campaign.contacts[contact.id] >= (aligned ? 1 : 2);
    }
  }
  next.volunteers = Math.max(0, Math.min(VOLUNTEER_LIMIT, next.volunteers));
  next.campaign.trained = Math.max(0, Math.min(next.volunteers, next.campaign.trained));
  if (!value.mandate && next.player.officeId) openMandate(next);
  if (!next.governmentResults.every(entry => entry && ['presidente', 'alcalde'].includes(entry.office) &&
      (entry.office === 'presidente' ? entry.territory === 'Chile' : typeof entry.territory === 'string') &&
      Number.isInteger(entry.year) && bounded(entry.year, 1900, next.year) &&
      typeof entry.name === 'string' && typeof entry.party === 'string')) throw new Error('Directorio de autoridades inválido');
  const knownIssue = issue => POLICIES_CATALOG.some(policy => policy.issue === issue);
  if (next.mandate) {
    const mandate = next.mandate;
    if (!next.player.officeId || !bounded(mandate.budget, 0, 12_000_000) || !bounded(mandate.hearings, 0, 2) ||
      !Number.isSafeInteger(mandate.completed) || mandate.completed < 0 || (mandate.project &&
        (typeof mandate.project.name !== 'string' || !knownIssue(mandate.project.issue) ||
          typeof mandate.project.relevant !== 'boolean' || !Number.isInteger(mandate.project.due) || mandate.project.due < 0))) throw new Error('Mandato inválido');
  }
  if (next.mandate?.deskWeek !== undefined && (!Number.isSafeInteger(next.mandate.deskWeek) ||
      next.mandate.deskWeek < 0 || next.mandate.deskWeek > next.year * 52 + next.week)) throw new Error('Despacho inválido');
  const project = next.mandate?.project;
  if (project?.municipalId) {
    const config = MUNICIPAL_PROJECTS.find(item => item.id === project.municipalId);
    if (next.profile !== RM_PROFILE || !['alcalde', 'concejal'].includes(player.officeId) || !config ||
        project.name !== config.name || project.issue !== config.issue ||
        !['proposal', 'authorized', 'executing'].includes(project.status) ||
        (project.status === 'executing') !== Boolean(project.due) || !Array.isArray(project.concessions) ||
        new Set(project.concessions).size !== project.concessions.length ||
        !project.concessions.every(id => COUNCIL_BLOCS.some(bloc => bloc.id === id))) throw new Error('Expediente municipal inválido');
    if (project.voteComposition !== undefined && (!Array.isArray(project.voteComposition) || project.voteComposition.length !== 3 ||
        !project.voteComposition.every(count => Number.isInteger(count) && count >= 0) || project.voteComposition.reduce((sum, count) => sum + count, 0) !== profileSeats(next.profile, player, 'concejal'))) throw new Error('Composición municipal inválida');
    if (project.status !== 'proposal') {
      const seats = profileSeats(next.profile, player, 'concejal');
      const budget = next.mandate.budget + (project.status === 'executing' ? municipalTerms(project).cost : 0);
      if (project.lastVote !== project.concessions.length || !seats || !councilDecision(project, seats, budget, project.voteComposition).approved) {
        throw new Error('Acuerdo del concejo inválido');
      }
    }
  } else if (project && !project.government && next.profile === RM_PROFILE) throw new Error('Instrumento incompatible con el perfil RM');
  if (next.mandate?.auditDue !== undefined &&
      (!Number.isSafeInteger(next.mandate.auditDue) || next.mandate.auditDue < 0 ||
        next.profile !== RM_PROFILE || !['alcalde','concejal'].includes(player.officeId))) throw new Error('Fiscalización inválida');
  if (next.localManagement !== null && !['pending', 'agenda', 'audit'].includes(next.localManagement)) throw new Error('Gestión inválida');
  const communes = new Set(Object.values(CHILE_GEO).flatMap(region =>
    Object.values(region.districts).flatMap(district => district.communes)));
  if (new Set(next.territories.map(record => record?.commune)).size !== next.territories.length ||
      !next.territories.every(record => communes.has(record?.commune) && bounded(record.participation, 0, 30) &&
        Number.isInteger(record.participationYear) && bounded(record.participationYear, 1900, next.year) &&
        Array.isArray(record.projects) && record.projects.every(project => knownIssue(project?.issue) &&
          typeof project.name === 'string' && Number.isInteger(project.year) && bounded(project.year, 1900, next.year) &&
          Number.isInteger(project.week) && bounded(project.week, 1, 52) &&
          (project.year !== next.year || project.week <= next.week)) &&
        Array.isArray(record.contacts) && record.contacts.every(contact => CONTACTS.some(item => item.id === contact?.id) &&
          Number.isInteger(contact.year) && bounded(contact.year, 1900, next.year)))) {
    throw new Error('Memoria territorial inválida');
  }
  const election = next.localElection;
  if (election?.runoffWeek && !election.runoffSnapshot && !election.result) {
    const first = electionField({ ...election, runoffWeek: 0 }, player, electionWeek(election.year), campaignClimate(next), next.roster);
    election.runoffSnapshot = firstRoundSnapshot(first.votes, first.rivals);
    election.firstRound += ' La base de votos se estimó a partir de este guardado anterior.';
  }
  if (next.mandate && value.promises === undefined && next.promises.length === 0) beginPromises(next);
  if (player.platformPolicies.length && (player.platformPolicies.length > 18 || new Set(player.platformPolicies).size !== player.platformPolicies.length ||
      !player.platformPolicies.every(id => POLICIES_CATALOG.some(policy => policy.id === id)) || !player.corePolicies.every(id => player.platformPolicies.includes(id)))) throw new Error('Programa amplio inválido');
  if (!['territorial', 'technical', 'organizer'].includes(next.careerOptions.successorStyle) ||
      !['local', 'reforms', 'executive', 'allies', 'oversight', 'specialist', 'leadership'].includes(next.careerOptions.goal) ||
      !next.careerOptions.achieved.every(key => typeof key === 'string') || next.metricsHistory.length > 104 ||
      !next.metricsHistory.every(row => Number.isInteger(row?.year) && row.year <= next.year && Number.isInteger(row.week) && row.week >= 1 && row.week <= 52 &&
        ['inflation', 'gdpGrowth', 'unemployment', 'victimizationRate'].every(key => Number.isFinite(row[key])))) throw new Error('Trayectoria o métricas inválidas');
  if (![next.delegation.spendingLimit, next.delegation.reserve].every(value => Number.isSafeInteger(value) && value >= 0 && value <= 100_000_000) ||
      typeof next.delegation.pauseEvents !== 'boolean' || typeof next.delegation.lastReport !== 'string') throw new Error('Delegación inválida');
  const broadcast = next.lastBroadcast;
  if (broadcast !== null && (typeof broadcast.title !== 'string' || typeof broadcast.summary !== 'string' ||
      !Array.isArray(broadcast.candidates) || broadcast.candidates.length < 1 || broadcast.candidates.length > 13 ||
      !broadcast.candidates.every(candidate => typeof candidate?.name === 'string' && Number.isSafeInteger(candidate.votes) && candidate.votes >= 0) ||
      (broadcast.units !== undefined && (!Array.isArray(broadcast.units) || broadcast.units.length < 1 || broadcast.units.length > 20 || !broadcast.units.every(unit => typeof unit === 'string'))) ||
      (broadcast.otherResults !== undefined && (!Array.isArray(broadcast.otherResults) || !broadcast.otherResults.every(result => typeof result === 'string'))))) throw new Error('Transmisión inválida');
  const now = next.year * 52 + next.week;
  if (!Number.isSafeInteger(player.campaignReserve) || player.campaignReserve < 0 || player.campaignReserve > 50_000_000 || !Number.isSafeInteger(player.lastOfficeGrant) || player.lastOfficeGrant < -1 || player.lastOfficeGrant > now) throw new Error('Reserva electoral inválida');
  if (typeof next.electoralRules.compulsory !== 'boolean' || !Number.isSafeInteger(next.electoralRules.revision) || next.electoralRules.revision < 0 || !Number.isSafeInteger(next.electoralRules.changedAt) || next.electoralRules.changedAt < 0 || next.electoralRules.changedAt > now) throw new Error('Régimen electoral inválido');
  if (!Object.values(next.campaign.activityUses).every(stamp => Number.isSafeInteger(stamp) && stamp >= -1 && stamp <= now) || !Number.isSafeInteger(next.campaign.lastTraining) || next.campaign.lastTraining > now) throw new Error('Registro de actividades inválido');
  if (!Number.isInteger(player.baseHours) || player.baseHours < 60 || player.baseHours > 120 || typeof player.workContract !== 'boolean' || !Number.isSafeInteger(player.personalEarned) || player.personalEarned < 0 || ![player.lastProfessional, player.lastTalk, player.lastContractWeek].every(n => Number.isSafeInteger(n) && n >= -100 && n <= now)) throw new Error('Trabajo personal inválido');
  if (!Object.values(next.campaign.adBudgets).every(validAdBudget) || !Object.values(next.campaign.adSpend).every(n => Number.isSafeInteger(n) && n >= 0 && n <= 20_000_000)) throw new Error('Presupuesto publicitario inválido');
  validateSchedule(next);
  validateFinance(next);
  validateCampaignHistory(next);
  validateNewsroom(next);
  validateWorld(next);
  validateOrganization(next);
  validateEvents(next);
  validateParty(next);
  validateGovernance(next);
  validatePolicyEffects(next);
  validateElectoralLegacy(next);
  validateOpposition(next);
  return next;
}
