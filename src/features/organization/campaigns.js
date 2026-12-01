import { cycleOffices, electionWeek, registrationWeek, OFFICES } from '../elections/offices.js';
import { profileAllows } from '../elections/rm-profile.js';
import { eligiblePerson } from '../world/candidates.js';
import { activeDirector, memberPerson, organizationWeek, organizationLog } from './rules.js';

export const raceFee = office => ['concejal','alcalde'].includes(office) ? 150_000 : office === 'presidente' ? 600_000 : 300_000;
export const ownPostKey = (state, office) => `${office}/${office === 'presidente' ? 'Chile' : ['concejal','alcalde'].includes(office) ? state.player.commune : office === 'diputado' ? `${state.player.region}/${state.player.district}` : state.player.region}`;

export function nominationReason(state, member, post) {
  if (state.localElection?.pendingSummary) return 'Confirma el recuento antes de inscribir más candidaturas.';
  if (!activeDirector(state)) return 'Obtén la dirección electoral para decidir candidaturas y asignar el presupuesto común.';
  const person = member && memberPerson(state, member);
  if (!person || member.status !== 'active') return 'Esta persona ya no integra tu red activa.';
  if (!post || !profileAllows(state.profile, post.region, post.office)) return 'Selecciona un cargo disponible en el escenario.';
  const end = electionWeek(state.year);
  if (!end || state.week < registrationWeek || state.week >= end) return 'Las candidaturas se inscriben desde la semana 8 hasta antes de la votación del ciclo.';
  if (!cycleOffices(state.year, post.region).some(([office]) => office === post.office) || !eligiblePerson(state, post, person)) return 'El cargo no está disponible para su edad, territorio o trayectoria en este ciclo.';
  if (state.organization.races.some(race => race.year === state.year && race.person === person.id && race.status !== 'cancelled')) return 'Esta persona ya tiene una contienda en este año.';
  if (state.organization.races.some(race => race.year === state.year && race.post === post.key && race.status === 'active')) return 'Tu red ya presenta una candidatura en este cargo y territorio. Distribuye tu esfuerzo en otra contienda.';
  const own = state.localElection;
  if (own?.year === state.year && own.office && ownPostKey(state, own.office) === post.key) return 'Tu propia candidatura ocupa esta contienda. Elige otra para tu protegido.';
  if (person.contestedYear === state.year) return 'Su candidatura ya quedó fijada en otra contienda del mundo político.';
  if (state.organization.balance < raceFee(post.office)) return `La organización necesita $${raceFee(post.office).toLocaleString('es-CL')} para esta inscripción.`;
  return '';
}

export function eligiblePosts(state, member) {
  const person = memberPerson(state, member);
  if (!person) return [];
  return state.world.posts.filter(post => profileAllows(state.profile, post.region, post.office) &&
    cycleOffices(state.year, post.region).some(([office]) => office === post.office) && eligiblePerson(state, post, person));
}

export function nominateMember(state, member, post, weeklyBudget = 0) {
  const person = memberPerson(state, member);
  state.organization.sequence++;
  const race = { id: `${state.year}/${person.id}/${person.generation}/${post.key}/${state.organization.sequence}`, person: person.id, generation: person.generation,
    name: person.name, party: person.party, year: state.year, post: post.key, office: post.office, territory: post.territory,
    status: 'active', support: 0, spent: raceFee(post.office), weeklyBudget, priority: 2, lastPush: -100, result: '', rank: 0, candidates: 0 };
  state.organization.races.unshift(race);
  state.organization.races = [...state.organization.races.filter(row => row.status === 'active'), ...state.organization.races.filter(row => row.status !== 'active')].slice(0, 40);
  person.contestedYear = state.year; person.contestOffice = post.office; person.contestPost = post.key;
  member.loyalty = Math.min(100, member.loyalty + 3);
  organizationLog(state, 'Candidatura de tu red', `${person.name} competirá por ${OFFICES[post.office].name} en ${post.territory}.`);
  return race;
}

export function cancelNomination(state, race) {
  const person = state.world.people[race.person];
  race.status = 'cancelled'; race.result = 'Candidatura retirada de la planificación. La inscripción no se reembolsa.';
  if (person?.generation === race.generation && person.contestPost === race.post && person.contestedYear === race.year) {
    delete person.contestedYear; delete person.contestOffice; delete person.contestPost;
  }
  organizationLog(state, 'Candidatura retirada', race.name);
}

export function campaignBoost(state, person, post) {
  const race = state.organization?.races.find(row => row.status === 'active' && row.year === state.year && row.person === person.id && row.generation === person.generation && row.post === post.key);
  return race ? Math.min(35, race.support / 3) : 0;
}

export function finishNetworkElection(state, post, winners, scored) {
  if (!state.organization) return;
  for (const race of state.organization.races.filter(row => row.status === 'active' && row.year === state.year && row.post === post.key)) {
    const member = state.organization.members.find(row => row.person === race.person && row.generation === race.generation && row.status === 'active');
    const person = state.world.people[race.person];
    if (!member || person?.generation !== race.generation) { race.status = 'cancelled'; continue; }
    if (!scored.some(row => row.person.id === race.person)) { race.status = 'cancelled'; race.result = 'No integró la papeleta final de la contienda.'; organizationLog(state, 'Plan cerrado', `${race.name}: ${race.result}`); continue; }
    const won = winners.includes(race.person);
    race.status = won ? 'elected' : 'lost';
    race.rank = 1 + scored.filter(row => row.votes > (scored.find(candidate => candidate.person.id === race.person)?.votes ?? 0)).length;
    race.candidates = scored.length;
    race.result = `${won ? 'Candidatura electa' : 'Candidatura no electa'} · ${OFFICES[post.office].name} · ${post.territory}. ${race.spent.toLocaleString('es-CL')} pesos invertidos por tu organización.`;
    state.organization[won ? 'wins' : 'losses']++;
    if (won) {
      state.party.influence = Math.min(100, state.party.influence + 5);
      person.relation = Math.min(100, person.relation + 12);
      member.loyalty = Math.max(0, Math.min(100, member.loyalty + (person.personality === 'Competitivo' ? -5 : 6)));
    } else member.loyalty = Math.max(0, member.loyalty - 3);
    organizationLog(state, won ? 'Una victoria de tu red' : 'Una derrota para aprender', `${person.name}: ${race.result}`);
    state.career.unshift({ date: `Semana ${state.week}, ${state.year}`, name: state.player.name, office: state.player.officeId || '', type: 'Red política', title: `${person.name}: ${race.result}` });
    state.newsFeed.unshift({ date: `Semana ${state.week}, ${state.year}`, source: 'Dirección electoral', title: `${person.name}: ${race.result}` });
    state.newsFeed.length = Math.min(36, state.newsFeed.length);
  }
}
