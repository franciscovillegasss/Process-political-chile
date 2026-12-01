import { GAME_STATE } from '../../app/state.js';
import { element } from '../../shared/dom.js';
import { resourceReason } from '../../ui/requirements.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { programmeIds } from '../programme/rules.js';
import { OFFICES } from '../elections/offices.js';
import { OPPOSITION_ACTIONS, oppositionReason, expertiseLevel } from './rules.js';
import { civicWeek } from '../electorate/legacy.js';

function fill(id, entries) {
  const select = element(id), previous = select.value;
  select.replaceChildren(...entries.map(([value, label]) => new Option(label, value)));
  if (entries.some(([value]) => value === previous)) select.value = previous;
}

export function renderOpposition() {
  const state = GAME_STATE;
  const posts = (state.world?.posts ?? []).filter(post => ['alcalde','gobernador','presidente'].includes(post.office) &&
    ['Chile',state.player.region,state.player.commune].includes(post.territory) && !post.holders.includes('player'));
  fill('opposition-target', posts.map(post => [post.key, `${OFFICES[post.office].name} · ${post.territory} · ${state.world.people[post.holders[0]]?.name || 'Vacante'}`]));
  fill('opposition-policy', POLICIES_CATALOG.filter(policy => programmeIds(state.player).includes(policy.id)).map(policy => [policy.id, policy.name]));
  const kind = element('opposition-kind').value;
  const config = OPPOSITION_ACTIONS[kind];
  const policy = POLICIES_CATALOG.find(row => row.id === element('opposition-policy').value);
  const post = posts.find(row => row.key === element('opposition-target').value);
  const reason = oppositionReason(state, kind, post, policy) || resourceReason(state.player, config);
  const button = element('opposition-start');
  button.disabled = Boolean(reason); button.dataset.unavailable = reason;
  const note=button.nextElementSibling; if(note?.classList.contains('unavailable-reason')) note.textContent=reason;
  button.textContent = `${config.name} · ${config.hours} h · ${config.points} PP${config.funds ? ' · $100.000' : ''}`;
  element('opposition-cost').textContent = `${config.weeks} semanas de trabajo; trece semanas entre iniciativas del mismo tipo. Las fiscalizaciones describen cobertura y recursos observados; no inventan delitos. Una alternativa requiere un informe reciente del mismo gobierno y área.`;
  const mission = state.opposition.mission;
  element('opposition-mission').textContent = mission ? `${OPPOSITION_ACTIONS[mission.kind].name} · ${mission.issue} · ${mission.territory} · ${Math.max(0,mission.due-civicWeek(state))} semanas restantes. Responsable: ${mission.owner}.`
    : 'Sin tarea en curso. Una derrota permite reconstruir apoyo, fiscalizar y presentar alternativas; las especialidades están disponibles durante toda la carrera.';
  const issues = [...new Set(POLICIES_CATALOG.filter(policy => programmeIds(state.player).includes(policy.id)).map(policy => policy.issue))];
  element('opposition-expertise').textContent = issues.map(issue => `${issue}: ${expertiseLevel(state,issue)}/3`).join(' · ');
  element('opposition-history').replaceChildren(...state.opposition.history.slice(0,12).map(row => {
    const node = document.createElement('li'); node.className = 'campaign-memory text-sm';
    node.textContent = `${row.owner} · ${row.detail}`; return node;
  }));
}
