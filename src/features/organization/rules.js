import { CHILE_PARTIES } from '../../shared/parties.js';
import { partyPosition } from '../electorate/positions.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { programmeIds } from '../programme/rules.js';
import { remember } from '../world/people.js';
import { recordMoney } from '../campaign/ledger.js';

export const organizationWeek = state => state.year * 52 + state.week;
export const activeDirector = state => state.organization.affiliation === state.player.partyId && state.organization.directorUntil > organizationWeek(state);
export const memberLimit = state => activeDirector(state) ? 8 : 3;
export const memberPerson = (state, member) => {
  const person = state.world?.people[member.person];
  return person?.generation === member.generation ? person : null;
};
export const currentMembers = state => state.organization.members.filter(member => member.status === 'active' && memberPerson(state, member));
export const validParty = (state, id) => id === 'CUSTOM' ? Boolean(state.party.custom?.registered) : CHILE_PARTIES.some(party => party.id === id);

export function organizationLog(state, title, detail) {
  state.organization.log.unshift({ week: organizationWeek(state), title, detail });
  state.organization.log.length = Math.min(32, state.organization.log.length);
}

export function politicalAffinity(state, person) {
  const policies = POLICIES_CATALOG.filter(policy => programmeIds(state.player).includes(policy.id));
  const position = partyPosition(person.party, state.party.custom);
  const average = axis => policies.reduce((sum, policy) => sum + policy[axis], 0) / Math.max(1, policies.length);
  return Math.max(0, 1 - (Math.abs(average('economy') - position.economy) + Math.abs(average('authority') - position.authority)) / 8);
}

export function recruitmentReason(state, person) {
  if (state.localElection?.pendingSummary) return 'Confirma el recuento antes de reorganizar tu red.';
  if (!person) return 'Selecciona una figura del directorio.';
  if (state.year - person.born >= 73) return 'Esta figura está próxima al retiro. Busca un perfil de otra generación.';
  if (currentMembers(state).some(member => member.person === person.id)) return 'Esta persona ya integra tu red.';
  if (currentMembers(state).length >= memberLimit(state)) return activeDirector(state) ? 'Tu dirección puede acompañar hasta ocho personas.' : 'Puedes acompañar tres personas. Obtén la dirección electoral para ampliar la red a ocho.';
  if (['presidente','senador','gobernador'].includes(person.office) && person.relation < 40) return 'Esta figura consolidada requiere relación 40 antes de incorporarse a tu red.';
  if (person.office && !activeDirector(state) && person.relation < 20) return 'Para acompañar a una autoridad necesitas relación 20 o dirigir la organización.';
  if (state.player.partyId !== 'IND' && person.party !== state.player.partyId && person.office) return 'Esta autoridad pertenece a otro partido. Los cambios de afiliación se ofrecen a perfiles sin cargo.';
  if (person.contestedYear === state.year && person.party !== state.player.partyId && state.player.partyId !== 'IND') return 'Su afiliación ya está fijada en una candidatura de este año.';
  if (politicalAffinity(state, person) < 0.55) return 'La afinidad programática es insuficiente para construir esta alianza.';
  return '';
}

export function recruitMember(state, person) {
  if (!state.organization.affiliation) state.organization.affiliation = state.player.partyId;
  state.organization.members = state.organization.members.filter(member => member.status === 'active');
  if (state.player.partyId !== 'IND' && person.party !== state.player.partyId) person.party = state.player.partyId;
  person.relation = Math.min(100, person.relation + 8);
  const member = { person: person.id, generation: person.generation, status: 'active', joined: organizationWeek(state),
    loyalty: Math.min(85, Math.round(50 + person.relation / 5 + state.party.loyalty / 10)), lastMentored: -100, lastPush: -100 };
  state.organization.members.push(member);
  remember(person, state.year, `Se incorporó a la red de ${state.player.name}`);
  organizationLog(state, 'Nueva incorporación', `${person.name} se sumó a tu organización.`);
  return member;
}

export function directorReason(state) {
  if (state.localElection?.pendingSummary) return 'Confirma el recuento antes de disputar la dirección.';
  if (state.organization.lockedUntil > organizationWeek(state)) return `La disputa interna cerró tu acceso a la dirección por ${state.organization.lockedUntil - organizationWeek(state)} semanas.`;
  if (activeDirector(state)) return 'Ya diriges la organización. El mandato electoral dura cuatro años.';
  if (state.player.partyId === 'CUSTOM' && state.party.custom?.registered) return '';
  const required = state.player.partyId === 'IND' ? 12 : 20;
  if (state.party.influence < required) return `Necesitas ${required} de influencia; tienes ${state.party.influence.toFixed(0)}. Organiza trabajo interno o ayuda a candidaturas aliadas.`;
  if (state.party.loyalty < 45) return 'Necesitas confianza interna 45 para obtener la dirección.';
  if (state.party.influence * 0.9 + state.party.loyalty * 0.45 < 40) return 'Refuerza tu influencia y confianza interna para reunir el apoyo necesario.';
  return '';
}

export function retireMember(state, id, generation, reason) {
  const member = state.organization?.members.find(row => row.person === id && row.generation === generation && row.status === 'active');
  if (!member) return;
  member.status = 'retired';
  if (state.organization.challenge?.person === id && state.organization.challenge.generation === generation) state.organization.challenge = null;
  for (const race of state.organization.races) if (race.person === id && race.generation === generation && race.status === 'active') race.status = 'cancelled';
  const person = memberPerson(state, member);
  const name = person?.name || state.organization.races.find(row => row.person === id && row.generation === generation)?.name || 'Una figura de tu red';
  organizationLog(state, 'Fin de una etapa', `${name}: ${reason}`);
}

export function reconcileOrganization(state) {
  const org = state.organization;
  if (org.affiliation && org.affiliation !== state.player.partyId) {
    if (org.balance) recordMoney(state, 'party', -org.balance, 'Recursos que permanecen en la organización anterior');
    for (const race of org.races) if (race.status === 'active') race.status = 'cancelled';
    org.balance = 0; org.directorUntil = 0; org.members = []; org.challenge = null; org.lockedUntil = 0;
    organizationLog(state, 'Cambio de afiliación', 'La dirección, los recursos y la red anteriores no se transfieren al nuevo partido.');
    org.affiliation = state.player.partyId;
  }
  for (const member of org.members) if (member.status === 'active' && !memberPerson(state, member)) retireMember(state, member.person, member.generation, 'Cambio de generación en el directorio.');
}
