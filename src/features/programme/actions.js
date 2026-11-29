import { GAME_STATE, pay } from '../../app/state.js';
import { element, warn } from '../../shared/dom.js';
import { reportCampaign } from '../campaign/actions.js';
import { recordCareer } from '../career/rules.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { updateCompass } from '../character/compass.js';
import { activeElection } from '../elections/actions.js';
import { ensureProgramme, programmeIds } from './rules.js';

export function editProgramme(id, remove = false) {
  if (GAME_STATE.localElection?.pendingSummary) return warn('Resuelve el recuento antes de modificar el programa.');
  const policy = POLICIES_CATALOG.find(item => item.id === id);
  if (!policy) return;
  ensureProgramme(GAME_STATE.player);
  const ids = programmeIds(GAME_STATE.player);
  if (remove && GAME_STATE.player.corePolicies.includes(id)) return warn('Cambia primero esta prioridad antes de retirarla del programa.');
  if (remove !== ids.includes(id)) return;
  if (!remove && ids.length >= 18) return warn('Tu programa admite hasta dieciocho propuestas. Retira una antes de agregar otra.');
  const now = GAME_STATE.year * 52 + GAME_STATE.week;
  if (now - (GAME_STATE.campaign.lastConvictionChange ?? -100) < 4) return warn('Puedes modificar una convicción cada cuatro semanas.');
  const election = activeElection();
  if (!pay({ hours: 8, points: election ? 3 : 1 })) return;
  GAME_STATE.player.platformPolicies = remove ? ids.filter(value => value !== id) : [...ids, id];
  GAME_STATE.campaign.lastConvictionChange = now;
  if (election) { election.revisions++; election.lastRevision = GAME_STATE.week; }
  recordCareer(GAME_STATE, 'Programa', `${remove ? 'Retiró' : 'Adoptó'} ${policy.name}.`);
  updateCompass('profile', GAME_STATE.player.platformPolicies);
  reportCampaign('Convicciones actualizadas', 'Las prioridades pueden cambiar sin abandonar estas posiciones. Las promesas previas mantienen su evaluación.');
}

export function adoptProgramme() {
  editProgramme(element('programme-add').value);
}
