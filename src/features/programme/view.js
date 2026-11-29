import { POLICIES_CATALOG } from '../character/programs.js';
import { ensureProgramme, programmeIds } from './rules.js';
import { element } from '../../shared/dom.js';

export function renderProgramme(state) {
  ensureProgramme(state.player);
  const ids = programmeIds(state.player);
  const list = element('programme-list');
  list.replaceChildren(...ids.map(id => {
    const policy = POLICIES_CATALOG.find(item => item.id === id);
    const row = document.createElement('li');
    row.className = 'flex justify-between gap-2 border-b py-1';
    const label = document.createElement('span');
    label.textContent = `${policy.issue} · ${policy.name}${state.player.corePolicies.includes(id) ? ' · prioridad actual' : ''}`;
    const button = document.createElement('button');
    button.className = 'border rounded px-2 disabled:opacity-50';
    button.textContent = 'Retirar';
    button.disabled = state.player.corePolicies.includes(id);
    button.dataset.unavailable = button.disabled ? 'Es una de tus tres prioridades. Sustitúyela antes de retirarla del programa.' : '';
    button.onclick = () => window.editProgramme(id, true);
    row.append(label, button);
    return row;
  }));
  const select = element('programme-add');
  const previous = select.value;
  select.replaceChildren(...POLICIES_CATALOG.filter(policy => !ids.includes(policy.id))
    .map(policy => new Option(`${policy.issue} · ${policy.name}`, policy.id)));
  if ([...select.options].some(option => option.value === previous)) select.value = previous;
}
