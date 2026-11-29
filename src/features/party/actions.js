import { partyFactions } from './foundation.js';
import { GAME_STATE, pay } from '../../app/state.js';
import { element, warn } from '../../shared/dom.js';
import { reportCampaign } from '../campaign/actions.js';
import { recordCareer } from '../career/rules.js';
import { OFFICES, electionWeek, registrationWeek } from '../elections/offices.js';
import { GOVERNMENT_BLOCS } from '../career/governance-rules.js';
import { CHILE_PARTIES } from '../../shared/parties.js';
import { hash } from '../../shared/random.js';
import { primaryScore } from './rules.js';

export function partyMeeting() {
  const now = GAME_STATE.year * 52 + GAME_STATE.week;
  if (now - GAME_STATE.party.lastMeeting < 4) return warn('El trabajo interno se organiza cada cuatro semanas.');
  if (!pay({ hours: 8 })) return;
  GAME_STATE.party.lastMeeting = now;
  GAME_STATE.party.influence = Math.min(100, GAME_STATE.party.influence + 4);
  GAME_STATE.party.loyalty = Math.min(100, GAME_STATE.party.loyalty + 3);
  reportCampaign('Organización política', 'Influencia +4 y confianza de la organización +3. Como independiente construyes una red cívica.');
}

export function seekNomination() {
  const { player, party, year, week } = GAME_STATE;
  const office = element('election-office').value;
  if (player.partyId === 'CUSTOM') return warn('Tu partido se sostiene con su propia organización. No recibe aportes de primaria.');
  if (player.partyId === 'IND') return warn('La candidatura independiente utiliza su propia organización.');
  if (!OFFICES[office] || week < registrationWeek || !electionWeek(year) || week >= electionWeek(year)) return warn('Solicita el respaldo durante la inscripción del ciclo electoral.');
  if (party.primaries.some(row => row.year === year && row.office === office && row.party === player.partyId)) return warn('Esta primaria de respaldo ya se resolvió.');
  if (!pay({ hours: 12, points: 3 })) return;
  const score = primaryScore(GAME_STATE);
  const rivalScore = 50 + hash(`${year}/${office}/${player.partyId}`) % 13;
  const won = score >= rivalScore;
  party.primaries.unshift({ year, office, party: player.partyId, score, rivalScore, won });
  party.primaries.length = Math.min(12, party.primaries.length);
  if (won) {
    party.endorsementYear = year;
    party.endorsementOffice = office;
    if (GAME_STATE.localElection?.year === year && GAME_STATE.localElection.office === office && !GAME_STATE.localElection.result) {
      GAME_STATE.localElection.weeklyPartyGrant = 150_000;
    }
  }
  recordCareer(GAME_STATE, 'Partido', `${won ? 'Obtuvo' : 'No obtuvo'} el respaldo interno para ${OFFICES[office].name}. ${score} frente a ${rivalScore}.`);
  reportCampaign('Primaria de respaldo', won ? 'La organización aportará $150.000 electorales adicionales por semana a esta candidatura.'
    : 'La candidatura puede continuar con sus propios recursos. Mejora tu influencia y relación con la organización para futuras contiendas.');
}

export function negotiateCoalition() {
  const bloc = GOVERNMENT_BLOCS.find(bloc => bloc.id === element('coalition-bloc').value);
  const issue = element('coalition-issue').value;
  if (!bloc || !issue) return;
  const party = GAME_STATE.party;
  party.coalitions = party.coalitions.filter(deal => deal.until > GAME_STATE.year * 52 + GAME_STATE.week);
  if (party.influence < 15) return warn('Necesitas quince puntos de influencia para negociar un acuerdo de largo plazo.');
  if (party.coalitions.some(deal => deal.bloc === bloc.id && deal.issue === issue)) return warn('Este acuerdo ya está vigente.');
  if (!pay({ hours: 12, points: 5 })) return;
  party.coalitions.push({ bloc: bloc.id, issue, until: (GAME_STATE.year + 4) * 52 + GAME_STATE.week });
  recordCareer(GAME_STATE, 'Coalición', `${bloc.name} apoyará ${issue}, sujeto a ${bloc.concession.toLowerCase()}.`);
  reportCampaign('Acuerdo de coalición', 'Los nuevos proyectos de este tema incorporarán la concesión correspondiente, con sus costos y plazos.');
}

export function changeFaction() {
  if (GAME_STATE.localElection?.pendingSummary) return warn('Resuelve el recuento antes de reorganizar la facción.');
  const faction = element('party-faction').value;
  const valid = partyFactions(GAME_STATE);
  if (!valid.includes(faction) || faction === GAME_STATE.player.faction) return warn('Elige una facción diferente dentro de tu organización.');
  const now = GAME_STATE.year * 52 + GAME_STATE.week;
  if (now - GAME_STATE.party.lastFaction < 13) return warn('Revisa tu facción después de trece semanas.');
  if (!pay({ hours: 8, points: 2 })) return;
  GAME_STATE.player.faction = faction;
  GAME_STATE.party.lastFaction = now;
  GAME_STATE.party.loyalty = Math.max(20, GAME_STATE.party.loyalty - 8);
  recordCareer(GAME_STATE, 'Partido', `Pasó a la facción ${faction}.`);
  reportCampaign('Facción actualizada', 'La reorganización modifica tu encaje partidario y requiere reconstruir confianza.');
}
