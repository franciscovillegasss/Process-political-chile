import { PERSONALITIES } from './personality.js';
import { validParty } from '../organization/rules.js';
import { CHILE_GEO } from '../../shared/geography.js';
import { OFFICES } from '../elections/offices.js';
import { STRATEGIES } from './people.js';

export function validateWorld(state) {
  const world = state.world;
  if (!world) return;
  const number = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
  if (!world.people || typeof world.people !== 'object' || Array.isArray(world.people) || Object.keys(world.people).length > 8000 ||
      !Array.isArray(world.posts) || world.posts.length > 300 || !Array.isArray(world.results) || world.results.length > 8 ||
      (world.lastAdministration !== undefined && !number(world.lastAdministration, 0, state.year * 52 + state.week)) || typeof world.lastElection !== 'string' || !number(world.lastRenewal, 1800, state.year)) throw new Error('Mundo político inválido');
  for (const [id, person] of Object.entries(world.people)) {
    if (person?.dynamics !== undefined && (!person.dynamics || !number(person.dynamics.grievance,0,100) || typeof person.dynamics.reason !== 'string' ||
        !number(person.dynamics.lastChallenge,-100,state.year*52+state.week) || !number(person.dynamics.brokenSeen,0,100000))) throw new Error('Personalidad política inválida');
    if (person?.id !== id || typeof person.pool !== 'string' || !number(person.slot, 0, 255) || id !== `${person.pool}/${person.slot}` ||
        (person.contestPost !== undefined && (typeof person.contestPost !== 'string' || !world.posts.some(post => post.key === person.contestPost))) || (person.approval !== undefined && (!Number.isFinite(person.approval) || person.approval < 0 || person.approval > 100)) || (person.lastPolicy !== undefined && typeof person.lastPolicy !== 'string') || (person.contestedYear !== undefined && (!number(person.contestedYear, 1800, state.year) || !Object.hasOwn(OFFICES, person.contestOffice))) || typeof person.name !== 'string' || !validParty(state, person.party) ||
        !Object.hasOwn(CHILE_GEO, person.region) || !number(person.born, state.year - 150, state.year - 18) ||
        !number(person.generation, 1, 5000) || !number(person.skill, 0, 100) || !number(person.relation, -100, 100) ||
        !Number.isSafeInteger(person.lastMeeting) || person.lastMeeting > state.year * 52 + state.week ||
        !number(person.victories, 0, 100000) || !STRATEGIES.includes(person.strategy) ||
        !PERSONALITIES.includes(person.personality) ||
        (person.office !== '' && !Object.hasOwn(OFFICES, person.office)) ||
        !Array.isArray(person.history) || person.history.length > 6 || !person.history.every(text => typeof text === 'string')) throw new Error('Figura política inválida');
  }
  const held = new Set();
  for (const post of world.posts) {
    if (!Object.hasOwn(OFFICES, post?.office) || post.key !== `${post.office}/${post.territory}` ||
        !Object.hasOwn(CHILE_GEO, post.region) || typeof post.pool !== 'string' ||
        (post.budget !== undefined && !number(post.budget, 0, 12_000_000)) || (post.budgetYear !== undefined && !number(post.budgetYear, 1800, state.year)) || !number(post.year, 1800, state.year) || !number(post.seats, 1, 50) || !Array.isArray(post.holders) || post.holders.length !== post.seats) throw new Error('Cargo del mundo inválido');
    for (const id of post.holders) {
      if (held.has(id) || (id !== 'player' && !Object.hasOwn(world.people, id))) throw new Error('Titular político duplicado o ausente');
      held.add(id);
      if (id !== 'player' && world.people[id].office !== post.office) throw new Error('Trayectoria de cargo inconsistente');
    }
  }
  if (new Set(world.posts.map(post => post.key)).size !== world.posts.length ||
      !world.results.every(result => number(result?.year, 1800, state.year) && Array.isArray(result.results) &&
        result.results.every(text => typeof text === 'string'))) throw new Error('Resultados del mundo inválidos');
}
