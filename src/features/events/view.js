import { resourceReason } from '../../ui/requirements.js';
import { element, clp } from '../../shared/dom.js';
import { eventOptions } from './rules.js';

export function renderEvents(state) {
  element('news-events').textContent = state.events.history.slice(0, 8).map(event => `${event.title} · ${event.detail}`).join('\n') || 'Los acontecimientos y tus respuestas quedarán registrados aquí.';
  const event = state.events.active;
  element('story-event').classList.toggle('hidden', !event);
  if (!event) return;
  element('story-event-title').textContent = event.title;
  element('story-event-detail').textContent = `${event.issue} · ${Math.max(0, event.deadline - state.year * 52 - state.week)} semanas para responder. Al avanzar sin respuesta habrá consecuencias.`;
  element('story-event-actions').replaceChildren(...eventOptions(state).map(option => {
    const button = document.createElement('button');
    button.className = 'border rounded bg-white px-2 py-1 text-xs disabled:opacity-50';
    button.textContent = `${option.label} · ${option.hours} h${option.points ? ` · ${option.points} PP` : ''}${option.funds ? ` · ${clp(option.funds)}` : ''}${option.publicFunds ? ` · ${clp(option.publicFunds)} públicos` : ''}`;
    button.disabled = state.player.hours < option.hours || state.player.politicalPoints < option.points || state.player.funds < option.funds;
    button.dataset.unavailable = button.disabled ? resourceReason(state.player, option) : '';
    button.onclick = () => window.respondToEvent(option.id);
    return button;
  }));
}
