import { GAME_STATE, pay } from '../../app/state.js';
import { ensureWorld } from '../world/rules.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { element, warn } from '../../shared/dom.js';
import { reportCampaign } from '../campaign/actions.js';
import { recordCareer } from '../career/rules.js';
import { OPPOSITION_ACTIONS, oppositionReason, beginOppositionTask } from './rules.js';

export function startOppositionTask() {
  ensureWorld(GAME_STATE);
  const kind = element('opposition-kind').value;
  const post = GAME_STATE.world.posts.find(row => row.key === element('opposition-target').value);
  const policy = POLICIES_CATALOG.find(row => row.id === element('opposition-policy').value);
  const reason = oppositionReason(GAME_STATE, kind, post, policy);
  if (reason) return warn(reason);
  const config = OPPOSITION_ACTIONS[kind];
  if (!pay({ ...config, label: config.name })) return;
  beginOppositionTask(GAME_STATE, kind, post, policy);
  recordCareer(GAME_STATE, kind === 'specialize' ? 'Especialidad' : 'Oposición', `${config.name}: ${policy.issue}. Entrega prevista en ${config.weeks} semanas.`);
  reportCampaign('Nueva tarea de carrera', `${config.name}. Avanza ${config.weeks} semanas para recibir el resultado. Las tareas tienen costos, plazos y trece semanas entre iniciativas del mismo tipo.`);
}
