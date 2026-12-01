import { GAME_STATE } from '../../app/state.js';
import { element, clp } from '../../shared/dom.js';
import { resourceReason } from '../../ui/requirements.js';
import { AMENDMENTS, legislativeActors, personDealReason } from './negotiation.js';
import { personalityRules } from '../world/personality.js';
import { expertiseLevel } from '../opposition/rules.js';
import { outcomePreview } from '../policy-effects/rules.js';

export function renderPersonalNegotiation() {
  const state = GAME_STATE, project = state.mandate?.project;
  const section = element('personal-negotiation');
  section.classList.toggle('hidden', !project?.government);
  if (!project?.government) return;
  const actors = legislativeActors(state, project);
  const select = element('gov-person'), previous = select.value;
  select.replaceChildren(...actors.map(person => new Option(`${person.name} · ${person.party} · ${person.personality}`,person.id)));
  if (actors.some(person=>person.id===previous)) select.value=previous;
  const changes = element('gov-amendment'), old=changes.value;
  changes.replaceChildren(...Object.entries(AMENDMENTS).map(([id,change])=>new Option(`${change.name} · ${clp(change.cost)} · +${change.weeks} sem.`,id)));
  if (Object.hasOwn(AMENDMENTS,old)) changes.value=old;
  const person = actors.find(person=>person.id===select.value);
  const amendment = AMENDMENTS[changes.value];
  const hours = expertiseLevel(state,project.issue)>=2 ? 6 : 8;
  const reason = personDealReason(state,project,person,changes.value) || resourceReason(state.player,{hours});
  const button = element('gov-negotiate-person');button.disabled=Boolean(reason);button.dataset.unavailable=reason;
  const note=button.nextElementSibling; if(note?.classList.contains('unavailable-reason')) note.textContent=reason;
  button.textContent=`Acordar esta modificación (${hours} h)`;
  element('gov-person-demand').textContent = person ? `${personalityRules(person).detail} Relación ${person.relation}; malestar ${person.dynamics?.grievance ?? 0}/100. ${person.dynamics?.reason ?? 'Sin conflicto registrado.'}` : 'No hay referentes disponibles en esta cámara.';
  element('gov-amendment-preview').textContent = `${amendment.detail} El dirigente compromete una parte de su bancada, no controla todos sus votos. Una modificación en la cámara revisora devuelve el texto a origen.`;
  element('gov-person-deals').textContent = (project.personDeals ?? []).map(deal=>`${deal.name} · ${deal.chamber==='senado'?'Senado':'Origen/Cámara'} · ${AMENDMENTS[deal.amendment].name}`).join(' · ') || 'Sin acuerdos personales. Puedes combinar esta vía con los acuerdos generales por bancada.';
  element('policy-outcome-preview').textContent = outcomePreview(project).detail;
}
