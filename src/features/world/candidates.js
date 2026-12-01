import { OFFICES } from '../elections/offices.js';

export const OFFICE_LEVEL = { concejal: 0, alcalde: 1, core: 1, diputado: 2, gobernador: 2, senador: 3, presidente: 4 };
export function eligiblePerson(state, post, person) {
  return state.year - person.born >= OFFICES[post.office].age &&
    (!person.office || person.office === post.office || OFFICE_LEVEL[person.office] < OFFICE_LEVEL[post.office]) &&
    (person.contestedYear !== state.year || person.contestOffice === post.office && (!person.contestPost || person.contestPost === post.key)) &&
    (person.pool === post.pool || (person.victories > 0 && person.office && OFFICE_LEVEL[person.office] < OFFICE_LEVEL[post.office] &&
      (post.office === 'presidente' || person.region === post.region)));
}

export function reservedRace(state, person, post) {
  return state.organization?.races.find(race => race.status === 'active' && race.year === state.year &&
    race.person === person.id && race.generation === person.generation && (!post || race.post === post.key));
}

export function worldCandidates(state, post) {
  return Object.values(state.world.people).filter(person => eligiblePerson(state, post, person))
    .sort((a, b) => Number(Boolean(reservedRace(state, b, post))) - Number(Boolean(reservedRace(state, a, post))) ||
      (b.victories * 5 + b.skill) - (a.victories * 5 + a.skill));
}
