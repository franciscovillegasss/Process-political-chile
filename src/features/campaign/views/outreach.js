import { CONTACTS } from '../rules.js';
import { localContactDiscount } from '../../territory/rules.js';
import { card } from '../../../ui/cards.js';
const element = id => document.getElementById(id);

export function renderOutreach(state, election, field, chosenTopics) {
  const { campaign } = state;
  element('opponents-list-container').replaceChildren(...(field
    ? field.rivals.map(rival => {
      const strength = rival.votes / field.rivals[0].votes;
      const standing = strength >= 0.85 ? 'Competitivo' : strength >= 0.6 ? 'Presencia media' : 'Presencia baja';
      return card(rival.name, `${rival.list} · ${standing}\n${election.rivals?.find(actor => actor.slot === rival.slot)?.lastAction ?? 'Campaña en preparación'}`);
    })
    : [card('Sin contienda activa', 'Inscribe tu candidatura en Elecciones para ver a quienes compiten por el mismo cargo.')]));

  element('contacts-list-container').replaceChildren(...CONTACTS.map(contact => {
    const visits = campaign.contacts[contact.id];
    const aligned = contact.issues.some(issue => chosenTopics.has(issue));
    const needed = Math.max(1, (aligned ? 1 : 2) - localContactDiscount(state, contact.id));
    const endorsed = campaign.endorsements[contact.id];
    return card(contact.name, `${contact.issues.join(' · ')}
${endorsed ? 'Respaldo confirmado' : `Reuniones: ${Math.min(needed, visits)}/${needed}`}`, {
      label: 'Reunirse (8 h)',
      disabled: !election || endorsed,
      reason: !election ? 'Inscribe una candidatura en Elecciones para solicitar respaldos.' : 'Este contacto ya confirmó su respaldo.',
      run: () => window.meetContact(contact.id),
    });
  }));
  element('contacts-help').textContent = election
    ? 'Los contactos afines o conocidos de campañas anteriores requieren una reunión. Los demás requieren dos.'
    : 'Inscribe una candidatura para pedir reuniones y conseguir respaldos.';

}
