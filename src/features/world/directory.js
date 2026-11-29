import { CHILE_GEO } from '../../shared/geography.js';
import { ensureWorld } from './rules.js';

export function governmentDirectory(state, commune) {
  const world = ensureWorld(state);
  const person = id => id === 'player' ? { ...state.player, party: state.player.partyId } : world.people[id];
  const describe = (title, id) => ({ title, id, name: person(id)?.name ?? 'Vacante', party: person(id)?.party ?? 'IND' });
  const president = world.posts.find(post => post.office === 'presidente');
  let cabinet = Object.values(world.people).filter(candidate => candidate.pool === 'national/Chile' &&
    candidate.id !== president.holders[0] && candidate.party === person(president.holders[0])?.party);
  if (cabinet.length < 3) cabinet = Object.values(world.people).filter(candidate => candidate.pool === 'national/Chile' && candidate.id !== president.holders[0]);
  const national = [describe('Presidencia', president.holders[0]),
    ...['Ministerio del Interior', 'Ministerio de Hacienda', 'Secretaría General de la Presidencia']
      .map((title, index) => describe(title, cabinet[index]?.id))];
  const local = world.posts.filter(post => post.territory === commune && ['alcalde', 'concejal'].includes(post.office))
    .flatMap(post => post.holders.map((id, index) => describe(post.office === 'alcalde' ? 'Alcaldía' : `Concejo · escaño ${index + 1}`, id)));
  return { national, local };
}

export function directoryPeople(state, commune) {
  const world = ensureWorld(state);
  const region = Object.entries(CHILE_GEO).find(([, data]) => Object.values(data.districts).some(district => district.communes.includes(commune)))?.[0] ?? state.player.region;
  return Object.values(world.people).filter(person => person.pool === `commune/${commune}` ||
    person.pool === `region/${region}` || person.office === 'presidente');
}
