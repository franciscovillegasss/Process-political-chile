import { electoralMemory, personPosition } from '../electorate/legacy.js';
import { worldCandidates as candidates, reservedRace } from './candidates.js';
import { campaignBoost, finishNetworkElection } from '../organization/campaigns.js';
import { retireMember } from '../organization/rules.js';
import { CHILE_GEO } from '../../shared/geography.js';
import { hash } from '../../shared/random.js';
import { OFFICES, cycleOffices, electionWeek } from '../elections/offices.js';
import { PACTS, allocateSeats } from '../elections/allocation.js';
import { RM_COMMUNES, RM_PROFILE } from '../elections/rm-profile.js';
import { createPerson, remember, rivalSnapshot } from './people.js';

export const partyBloc = party => ({ FA: 'ofic', PS: 'ofic', PC: 'ofic', PPD: 'ofic', RN: 'cv', UDI: 'cv', EVOPOLI: 'cv',
  PREP: 'rep', PSC: 'rep', PNL: 'rep', DC: 'cent', DEM: 'cent', AMARILLOS: 'cent', PDG: 'cent', IND: 'cent' })[party] || 'cent';

function addPost(state, office, territory, pool, region, seats = 1) {
  const key = `${office}/${territory}`;
  const world = state.world;
  if (!Object.values(world.people).some(person => person.pool === pool)) {
    const count = pool.startsWith('region/') ? 52 : 16;
    for (let slot = 0; slot < count; slot++) {
      const person = createPerson(pool, slot, state.year);
      person.region = region;
      world.people[person.id] = person;
    }
  }
  const year = state.year - ((state.year - OFFICES[office].cycle) % 4 + 4) % 4;
  const post = { key, office, territory, pool, region, seats, year, holders: [] };
  world.posts.push(post);
  const people = Object.values(world.people).filter(person => person.pool === pool && !person.office)
    .sort((a, b) => hash(`${key}/${a.id}`) - hash(`${key}/${b.id}`));
  post.holders = people.slice(0, seats).map(person => {
    person.office = office;
    remember(person, year, `Asumió ${OFFICES[office].name} · ${territory}`);
    return person.id;
  });
}

export function ensureWorld(state) {
  if (state.world) { syncPlayerOffice(state); return state.world; }
  state.world = { people: {}, posts: [], results: [], lastElection: '', lastRenewal: state.year };
  addPost(state, 'presidente', 'Chile', 'national/Chile', 'rm');
  for (const [regionId, region] of Object.entries(CHILE_GEO)) {
    if (state.profile === RM_PROFILE && regionId !== 'rm') continue;
    addPost(state, 'gobernador', regionId, `region/${regionId}`, regionId);
    addPost(state, 'core', regionId, `region/${regionId}`, regionId, regionId === 'rm' ? 34 : 12);
    addPost(state, 'senador', regionId, `region/${regionId}`, regionId, 5);
    for (const [district, entry] of Object.entries(region.districts)) {
      addPost(state, 'diputado', `${regionId}/${district}`, `district/${regionId}/${district}`, regionId, entry.seats);
      for (const commune of entry.communes) {
        addPost(state, 'alcalde', commune, `commune/${commune}`, regionId);
        addPost(state, 'concejal', commune, `commune/${commune}`, regionId, RM_COMMUNES[commune]?.councilSeats ?? 6);
      }
    }
  }
  for (const result of state.governmentResults ?? []) {
    const post = state.world.posts.find(item => item.office === result.office && item.territory === result.territory);
    const person = post && state.world.people[post.holders[0]];
    if (person) Object.assign(person, { name: result.name, party: result.party });
  }
  syncPlayerOffice(state);
  return state.world;
}

export function playerPost(state, office = state.player.officeId) {
  const { player } = state;
  const territory = office === 'presidente' ? 'Chile' : ['alcalde', 'concejal'].includes(office) ? player.commune
    : office === 'diputado' ? `${player.region}/${player.district}` : player.region;
  return state.world?.posts.find(post => post.office === office && post.territory === territory);
}

function appointVacancy(state, post) {
  let person = Object.values(state.world.people).find(person => person.pool === post.pool && !person.office && !reservedRace(state, person));
  if (!person) {
    const slot = Math.max(...Object.values(state.world.people).filter(person => person.pool === post.pool).map(person => person.slot)) + 1;
    person = createPerson(post.pool, slot, state.year);
    person.region = post.region;
    state.world.people[person.id] = person;
  }
  person.office = post.office;
  post.holders.push(person.id);
  remember(person, state.year, `Cubrió una vacante de ${OFFICES[post.office].name}`);
}

export function syncPlayerOffice(state) {
  if (!state.world) return;
  const target = playerPost(state);
  for (const post of state.world.posts) {
    if (!post.holders.includes('player') || post === target) continue;
    post.holders = post.holders.filter(id => id !== 'player');
    appointVacancy(state, post);
  }
  if (target && !target.holders.includes('player')) {
    const outgoing = state.world.people[target.holders[0]];
    if (outgoing) outgoing.office = '';
    target.holders[0] = 'player';
  }
}


export function electionRivals(state, office) {
  ensureWorld(state);
  const post = playerPost(state, office);
  if (!post) return null;
  let people = candidates(state, post);
  for (const bloc of PACTS) {
    while (people.filter(person => partyBloc(person.party) === bloc.id).length < 3) {
      const slot = Math.max(...Object.values(state.world.people).filter(person => person.pool === post.pool).map(person => person.slot)) + 1;
      const person = createPerson(post.pool, slot, state.year);
      person.region = post.region;
      state.world.people[person.id] = person;
      people = candidates(state, post);
    }
  }
  return PACTS.flatMap((bloc, index) => people.filter(person => partyBloc(person.party) === bloc.id).slice(0, 3)
    .map((person, rank) => {
      person.contestedYear = state.year;
      person.contestOffice = office;
      person.contestPost = post.key;
      return rivalSnapshot(person, index * 3 + rank);
    }));
}

export function actorScore(state, post, person) {
  const incumbent = post.holders.includes(person.id) ? 10 : 0;
  const backed = (state.party?.backed ?? []).some(row => row.id === person.id && row.year === state.year) ? 28 : 0;
  const memory = electoralMemory(state, post.office==='presidente' ? 'Chile' : ['concejal','alcalde'].includes(post.office) ? post.territory : post.region, post.office==='presidente' ? 'Chile' : post.region, person.party);
  const mood = (state.society?.weights ?? [34,40,26]).map((value,index)=>value+memory.groups[index]);
  const position = personPosition(state,person);
  const durableFit = Math.max(-4.5, Math.min(4.5, (memory.economy*position.economy + memory.authority*position.authority)*5));
  const partisan = [mood[0], mood[1] * 0.7, mood[2], mood[1] * 0.6][['ofic', 'cv', 'rep', 'cent'].indexOf(partyBloc(person.party))];
  return Math.max(1, (state.electoralRules?.compulsory ? 1 : person.strategy === 'territory' ? 1.12 : person.strategy === 'media' ? 0.94 : 1) * (person.skill + ((person.approval ?? 50) - 50) * 0.3 + incumbent + backed + campaignBoost(state, person, post) + partisan + durableFit + person.victories * 3 + hash(`${state.year}/${post.key}/${person.id}`) % 35) * memory.multiplier);
}

function assignWinners(state, post, winners) {
  for (const id of post.holders) {
    const person = state.world.people[id];
    if (person?.office === post.office) person.office = '';
  }
  for (const id of winners) {
    for (const previous of state.world.posts) {
      if (previous === post || !previous.holders.includes(id)) continue;
      previous.holders = previous.holders.filter(holder => holder !== id);
      appointVacancy(state, previous);
    }
    const person = state.world.people[id];
    if (person) {
      person.office = post.office;
      person.victories++;
      remember(person, state.year, `Ganó ${OFFICES[post.office].name} · ${post.territory}`);
    }
  }
    for (const backed of state.party?.backed ?? []) {
      if (backed.year === state.year && winners.includes(backed.id) && !backed.rewarded) {
        backed.rewarded = true;
        state.party.successfulAllies++;
        state.party.influence = Math.min(100, state.party.influence + 8);
      }
    }
  post.holders = winners;
  post.year = state.year;
}

export function simulateWorldElections(state) {
  ensureWorld(state);
  const week = electionWeek(state.year);
  const stamp = `${state.year}/${week}`;
  if (state.week !== week || state.world.lastElection === stamp) return;
  state.world.lastElection = stamp;
  const own = state.localElection?.year === state.year ? playerPost(state, state.localElection.office) : null;
  const results = [];
  for (const post of state.world.posts) {
    if (post === own || !cycleOffices(state.year, post.region).some(([id]) => id === post.office)) continue;
    let people = candidates(state, post);
    while (people.length < post.seats) {
      const slot = Math.max(...Object.values(state.world.people).filter(person => person.pool === post.pool).map(person => person.slot)) + 1;
      const person = createPerson(post.pool, slot, state.year);
      person.region = post.region;
      state.world.people[person.id] = person;
      people = candidates(state, post);
    }
    const quota = post.seats === 1 ? 1 : Math.ceil(post.seats / 4) + 1;
    const ballot = PACTS.flatMap(bloc => people.filter(person => partyBloc(person.party) === bloc.id).slice(0, quota));
    if (ballot.length < post.seats) ballot.push(...people.filter(person => !ballot.includes(person)).slice(0, post.seats - ballot.length));
    for (const person of ballot) { person.contestedYear = state.year; person.contestOffice = post.office; person.contestPost = post.key; }
    const scored = ballot.map(person => ({ person, votes: actorScore(state, post, person) }));
    let winners;
    if (post.seats === 1) winners = scored.sort((a, b) => b.votes - a.votes).slice(0, 1).map(row => row.person.id);
    else {
      const lists = PACTS.map(bloc => ({ ...bloc, candidates: scored.filter(row => partyBloc(row.person.party) === bloc.id) }));
      for (const list of lists) {
        list.capacity = list.candidates.length;
        list.votes = list.candidates.reduce((sum, row) => sum + row.votes, 0);
      }
      allocateSeats(lists, post.seats);
      winners = lists.flatMap(list => list.candidates.sort((a, b) => b.votes - a.votes).slice(0, list.seats).map(row => row.person.id));
    }
    assignWinners(state, post, winners);
    finishNetworkElection(state, post, winners, scored);
    if (post.seats === 1) results.push(`${OFFICES[post.office].name} · ${post.territory}: ${state.world.people[winners[0]].name}`);

  }
  state.world.results.unshift({ year: state.year, results });
  state.world.results.length = Math.min(8, state.world.results.length);
}

export function recordPlayerElection(state, election, result, field) {
  if (!state.world || result.pending || result.runoff !== undefined) return;
  const post = playerPost(state, election.office);
  if (!post) return;
  const actors = election.rivals ? [...election.rivals] : field.rivals.map(rival => {
    const person = candidates(state, post).find(person => person.name === rival.name) ?? candidates(state, post).find(person => person.party === rival.party);
    if (person) person.name = rival.name;
    return { id: person?.id, slot: rival.slot };
  });
  const rivalIds = field.rivals.map(rival => actors.find(row => row.slot === rival.slot)?.id).filter(id => state.world.people[id]);
  const elected = result.elected?.map(id => id === 'player' ? id : actors.find(rival => `rival-${rival.slot}` === id)?.id).filter(id => id === 'player' || state.world.people[id]);
  const winners = elected?.length ? [...elected] : result.won ? ['player', ...rivalIds.slice(0, post.seats - 1)] : rivalIds.slice(0, post.seats);
  while (winners.length < post.seats) {
    const next = candidates(state, post).find(person => !winners.includes(person.id));
    if (!next) break;
    winners.push(next.id);
  }
  assignWinners(state, post, winners);
  for (const rival of election.rivals ?? []) {
    const person = state.world.people[rival.id];
    if (!person) continue;
    person.strategy = result.won ? (rival.strategy === 'media' ? 'territory' : 'policy') : rival.strategy;
    remember(person, state.year, result.won ? `Perdió frente a ${state.player.name}; prepara otra estrategia` : `Compitió frente a ${state.player.name}`);
  }
}

export function renewWorld(state) {
  if (!state.world || state.world.lastRenewal >= state.year) return;
  state.world.lastRenewal = state.year;
  for (const [id, person] of Object.entries(state.world.people)) {
    if (state.year - person.born < 78) continue;
    retireMember(state, id, person.generation, 'Retiro y relevo generacional.');
    const replacement = createPerson(person.pool, person.slot, state.year, person.generation + 1);
    replacement.office = person.office;
    replacement.party = person.party;
    replacement.region = person.region;
    remember(replacement, state.year, `Relevo de ${person.name}`);
    state.world.people[id] = replacement;
  }
}

export function chamberShares(state, office, territory) {
  if (!state.world) return null;
  const shares = Object.fromEntries(PACTS.map(bloc => [bloc.id, 0]));
  for (const post of state.world.posts.filter(post => post.office === office && (!territory || post.territory === territory || post.region === territory))) {
    for (const id of post.holders) {
      const party = id === 'player' ? state.player.partyId : state.world.people[id]?.party;
      shares[partyBloc(party)]++;
    }
  }
  const total = Object.values(shares).reduce((sum, value) => sum + value, 0);
  return total ? Object.fromEntries(Object.entries(shares).map(([bloc, count]) => [bloc, count / total * 100])) : null;
}


export function municipalComposition(state) {
  const shares = chamberShares(state, 'concejal', state.player.commune);
  const post = playerPost(state, 'concejal');
  if (!shares || !post) return undefined;
  const left = Math.round(post.seats * shares.ofic / 100);
  const right = Math.round(post.seats * shares.rep / 100);
  return [left, post.seats - left - right, right];
}


export function canBackPerson(state, person) {
  const week = electionWeek(state.year);
  if (!week || state.week >= week) return false;
  const level = { concejal: 0, alcalde: 1, core: 1, diputado: 2, gobernador: 2, senador: 3, presidente: 4 };
  return cycleOffices(state.year, person.region).some(([office]) => state.year - person.born >= OFFICES[office].age &&
    (!person.office || person.office === office || level[person.office] < level[office]) &&
    (person.contestedYear !== state.year || person.contestOffice === office));
}
