import { OFFICES } from '../elections/offices.js';
import { ownPostKey } from './campaigns.js';
import { validParty, organizationWeek } from './rules.js';

export function validateOrganization(state) {
  const org = state.organization;
  const now = organizationWeek(state);
  const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
  if ((org.affiliation && !validParty(state, org.affiliation)) || !integer(org.sequence, 0, 1000000) ||
      !integer(org.lockedUntil, 0, now + 52) || !integer(org.directorUntil, 0, now + 208) || !integer(org.balance, 0, 50000000) || !integer(org.weeklyLimit, 0, 5000000) ||
      !integer(org.lastTick, -1, now) || !integer(org.lastScout, -100, now) || !integer(org.wins, 0, 100000) || !integer(org.losses, 0, 100000) ||
      typeof org.report !== 'string' || org.members.length > 8 || org.races.length > 40 || org.log.length > 32 ||
      (!org.affiliation && (org.members.length || org.balance || org.directorUntil)) ||
      (org.affiliation && org.affiliation !== state.player.partyId)) throw new Error('Organización electoral inválida');
  if (new Set(org.members.map(member => member?.person)).size !== org.members.length || !org.members.every(member => {
    const person = state.world?.people[member?.person];
    return person && integer(member.generation, 1, person.generation) && ['active','retired'].includes(member.status) &&
      (member.status !== 'active' || member.generation === person.generation) &&
      (member.warning === undefined || integer(member.warning,0,now)) && integer(member.joined, 0, now) && integer(member.loyalty, 0, 100) && integer(member.lastMentored, -100, now) && integer(member.lastPush, -100, now);
  })) throw new Error('Red de protegidos inválida');
  const challenge = org.challenge;
  if (challenge && (!integer(challenge.opened,0,now) || challenge.deadline !== challenge.opened + 4 || typeof challenge.reason !== 'string' ||
      state.world?.people[challenge.person]?.generation !== challenge.generation || !org.members.some(member=>member.status==='active' && member.person===challenge.person && member.generation===challenge.generation))) throw new Error('Disputa interna inválida');
  const activePeople = new Set();
  const activePosts = new Set();
  if (new Set(org.races.map(race => race?.id)).size !== org.races.length || !org.races.every(race => {
    const person = state.world?.people[race?.person];
    const post = state.world?.posts.find(post => post.key === race?.post);
    const base = person && post && typeof race.id === 'string' && integer(race.generation, 1, person.generation) &&
      typeof race.name === 'string' && validParty(state, race.party) && integer(race.year, 1900, state.year) &&
      Object.hasOwn(OFFICES, race.office) && post.office === race.office && post.territory === race.territory &&
      ['active','elected','lost','cancelled'].includes(race.status) && integer(race.support, 0, 240) && integer(race.spent, 0, Number.MAX_SAFE_INTEGER) &&
      integer(race.weeklyBudget, 0, 2000000) && integer(race.priority, 1, 3) && integer(race.lastPush, -100, now) &&
      typeof race.result === 'string' && integer(race.rank, 0, 8000) && integer(race.candidates, 0, 8000);
    if (!base) return false;
    if (race.status !== 'active') return true;
    if (activePeople.has(race.person) || activePosts.has(race.post) || race.year !== state.year ||
        race.generation !== person.generation || person.contestedYear !== state.year || person.contestPost !== race.post || person.contestOffice !== race.office ||
        !org.members.some(member => member.person === race.person && member.generation === race.generation && member.status === 'active') ||
        (state.localElection?.year === state.year && state.localElection.office && ownPostKey(state, state.localElection.office) === race.post)) return false;
    activePeople.add(race.person); activePosts.add(race.post); return true;
  })) throw new Error('Candidatura de protegido inválida');
  if (!org.log.every(row => integer(row?.week, 0, now) && typeof row.title === 'string' && typeof row.detail === 'string')) throw new Error('Historial de organización inválido');
}
