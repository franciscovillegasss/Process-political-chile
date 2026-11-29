import { element } from '../../shared/dom.js';
import { foundationReason } from './foundation.js';

export function renderFoundation(state) {
  const custom = state.party.custom;
  element('foundation-create').classList.toggle('hidden', Boolean(custom));
  element('foundation-progress').classList.toggle('hidden', !custom);
  element('foundation-status').textContent = custom
    ? `${custom.name} (${custom.acronym}) · ${custom.registered ? 'Constituido' : 'En formación'} · ${custom.members} adherentes (meta 150) · ${custom.committees}/3 redes · reconocimiento ${state.player.nameRecognition.toFixed(1)}/25. ${custom.registered ? 'Desventaja organizativa: ' + Math.max(0, 25 - custom.members / 24).toFixed(1) + ' %. Se elimina con 600 adherentes.' : 'Mientras se organiza, compites como independiente.'}`
    : 'Comienza desde cero como independiente o separa tu movimiento de un partido. Requiere tiempo, recursos generales y PP. Es una trayectoria difícil.';
  for (const action of ['start', 'recruit', 'committee', 'register']) {
    const button = element(`foundation-${action}`);
    const reason = foundationReason(state, action);
    button.disabled = Boolean(reason);
    button.dataset.unavailable = reason;
  }
}
