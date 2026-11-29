import { activeElection } from '../elections/actions.js';
import { GAME_STATE, pay } from '../../app/state.js';
import { reportCampaign } from '../campaign/actions.js';
import { warn } from '../../shared/dom.js';
import { remember } from './people.js';
import { ensureWorld, canBackPerson } from './rules.js';

export function meetPolitician(id) {
  const person = ensureWorld(GAME_STATE).people[id];
  const now = GAME_STATE.year * 52 + GAME_STATE.week;
  if (!person || now - person.lastMeeting < 4) return warn('Puedes reunirte con esta persona cada cuatro semanas.');
  if (!pay({ hours: 8 })) return;
  person.lastMeeting = now;
  person.relation = Math.min(100, person.relation + (person.personality === 'Pragmático' ? 10 : 7));
  remember(person, GAME_STATE.year, `Se reunió con ${GAME_STATE.player.name}`);
  reportCampaign('Relación política', `${person.name} · relación ${person.relation}/100. La relación ayuda a negociar y construir alianzas.`);
  window.renderPoliticiansDirectory();
}

export function backPolitician(id) {
  const person = ensureWorld(GAME_STATE).people[id];
  if (person && !canBackPerson(GAME_STATE, person)) return warn('Esta persona no tiene una contienda disponible en este ciclo.');
  if (!person || GAME_STATE.party.backed.some(row => row.id === id && row.year === GAME_STATE.year)) return warn('Esta persona ya recibió tu respaldo este año.');
  GAME_STATE.party.backed = GAME_STATE.party.backed.filter(row => row.year >= GAME_STATE.year - 1);
  if (GAME_STATE.party.backed.length >= 100) return warn('La organización ya sostiene cien respaldos durante este período.');
  if (!pay({ hours: 8, funds: 150_000 })) return;
  const rival = activeElection()?.rivals?.find(rival => rival.id === id);
  if (rival) rival.support = Math.min(1200, rival.support + 60);
  GAME_STATE.party.backed.push({ id, year: GAME_STATE.year, rewarded: false });
  GAME_STATE.party.backed = GAME_STATE.party.backed.filter(row => row.year >= GAME_STATE.year - 1);
  person.relation = Math.min(100, person.relation + 8);
  remember(person, GAME_STATE.year, `Recibió el respaldo de ${GAME_STATE.player.name}`);
  reportCampaign('Candidatura respaldada', `${person.name} recibió tu apoyo. Si gana obtendrás influencia partidaria.`);
  window.renderPoliticiansDirectory();
}
