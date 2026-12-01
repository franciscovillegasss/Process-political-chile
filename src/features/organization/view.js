import { challengeScore } from './relations.js';
import { GAME_STATE } from '../../app/state.js';
import { element, clp } from '../../shared/dom.js';
import { ensureWorld } from '../world/rules.js';
import { OFFICES, electionWeek } from '../elections/offices.js';
import { CHILE_PARTIES } from '../../shared/parties.js';
import { STRATEGY_LABELS } from '../world/people.js';
import { resourceReason } from '../../ui/requirements.js';
import { currentMembers, activeDirector, organizationWeek, memberLimit, memberPerson, directorReason, recruitmentReason, politicalAffinity } from './rules.js';
import { eligiblePosts, nominationReason, raceFee } from './campaigns.js';

const text = (tag, value, className = 'text-sm') => { const node = document.createElement(tag); node.textContent = value; node.className = className; return node; };
function button(label, reason, callback, id) {
  const node = document.createElement('button'); node.type = 'button'; node.className = 'action-secondary';
  node.textContent = label; node.disabled = Boolean(reason); node.dataset.unavailable = reason || ''; node.onclick = callback;
  if (id) node.id = id;
  return node;
}
const partyName = state => state.player.partyId === 'IND' ? 'Red cívica independiente' : state.player.partyName;

export function renderOrganization() {
  const state = GAME_STATE;
  ensureWorld(state);
  const org = state.organization;
  const now = organizationWeek(state);
  const members = currentMembers(state);
  element('network-summary').textContent = `${partyName(state)} · ${members.length} figuras activas · ${org.wins} victorias y ${org.losses} derrotas históricas de tu red.`;
  element('network-direction-status').textContent = activeDirector(state) ? `Dirección vigente por ${org.directorUntil - now} semanas. Capacidad: ocho figuras.` : 'Sin dirección vigente: puedes acompañar figuras y reunir apoyos para asumir la organización.';
  const direction = directorReason(state) || resourceReason(state.player, { hours: 12, points: 3 });
  element('network-claim').disabled = Boolean(direction); element('network-claim').dataset.unavailable = direction;
  element('network-direction-requirement').textContent = state.player.partyId === 'CUSTOM' ? 'Como fundador puedes asumir la dirección al constituir tu partido.'
    : `Referencia para asumir: influencia ${state.player.partyId === 'IND' ? 12 : 20}, confianza 45 y respaldo interno suficiente. Actual: influencia ${state.party.influence.toFixed(0)} y confianza ${state.party.loyalty.toFixed(0)}.`;
  element('network-balance').textContent = `${clp(org.balance)} disponibles · tope común ${clp(org.weeklyLimit)} por semana`;
  if (document.activeElement !== element('network-weekly-limit')) element('network-weekly-limit').value = org.weeklyLimit;
  element('network-budget-report').textContent = org.report || 'Todavía no hay gastos programados. Puedes financiar el fondo y preparar candidaturas.';
  element('network-limit-save').disabled = !activeDirector(state);
  element('network-limit-save').dataset.unavailable = 'Obtén una dirección vigente para distribuir las asignaciones del fondo común.';
  const scoutReason = state.localElection?.pendingSummary ? 'Confirma el recuento antes de incorporar figuras.' : members.length >= memberLimit(state) ? 'Tu red alcanzó su capacidad actual. La dirección electoral permite ampliar hasta ocho.'
    : now - org.lastScout < 13 ? `Puedes buscar otro perfil en ${13 - (now - org.lastScout)} semanas.` : resourceReason(state.player, { hours: 12, funds: 150_000, points: 2 });
  element('network-scout').disabled = Boolean(scoutReason); element('network-scout').dataset.unavailable = scoutReason;
  const challenge = org.challenge;
  element('network-conflict').classList.toggle('hidden', !challenge);
  if (challenge) {
    const person = state.world.people[challenge.person];
    const score = challengeScore(state, person);
    element('network-conflict-detail').textContent = `${person.name}: ${challenge.reason}. Respaldo previsto: tú ${score.player.toFixed(1)}, rival ${score.rival.toFixed(1)}. Decide antes de ${challenge.deadline-now} semanas; si no respondes, se celebra la disputa con estos apoyos.`;
    for (const [id,cost] of [['network-contest',{hours:12,points:3}],['network-concede',{hours:8,points:5}]]) {
      const reason=resourceReason(state.player,cost);element(id).disabled=Boolean(reason);element(id).dataset.unavailable=reason;
    }
  }
  renderRecruitment(state);
  element('network-members').replaceChildren(...members.map(member => memberCard(state, member)));
  if (!members.length) element('network-members').textContent = 'Tu red comienza con una invitación. Busca un perfil joven o incorpora a una figura del directorio.';
  element('network-results').replaceChildren(...org.races.filter(race => race.status !== 'active').slice(0, 12).map(race => {
    const card = document.createElement('article'); card.className = `campaign-memory ${race.status === 'elected' ? 'is-winner' : ''}`;
    card.append(text('h4', `${race.year} · ${race.name}`, 'font-bold'), text('p', race.result || 'Candidatura cerrada por retiro o cambio de organización.'), text('p', `Inversión ${clp(race.spent)}. El resultado procede de la elección simulada de ${race.territory}.`));
    return card;
  }));
  if (!org.races.some(race => race.status !== 'active')) element('network-results').textContent = 'Aquí aparecerán los resultados de las candidaturas que inscribas y sus costos.';
  element('network-history').replaceChildren(...org.log.map(row => text('li', `Semana ${row.week % 52 || 52}, ${Math.floor((row.week - 1) / 52)} · ${row.title}: ${row.detail}`)));
  if (!org.log.length) element('network-history').textContent = 'El historial comienza con tus primeras decisiones de organización.';
}

function renderRecruitment(state) {
  const select = element('network-recruit-person');
  const previous = select.value;
  const people = Object.values(state.world.people).filter(person => person.region === state.player.region && state.year - person.born < 73 &&
    !currentMembers(state).some(member => member.person === person.id))
    .map(person=>({person,blocked:Boolean(recruitmentReason(state,person))}))
    .sort((a,b)=>Number(a.blocked)-Number(b.blocked) || a.person.skill-b.person.skill).slice(0,100).map(row=>row.person);
  select.replaceChildren(...people.map(person => new Option(`${person.name} · ${person.party} · ${state.year - person.born} años · ${person.office ? OFFICES[person.office].name : 'sin cargo'}`, person.id)));
  if (people.some(person => person.id === previous)) select.value = previous;
  const update = () => {
    const person = state.world.people[select.value];
    const reason = recruitmentReason(state, person) || resourceReason(state.player, { hours: 8, points: 2 });
    element('network-recruit').disabled = Boolean(reason); element('network-recruit').dataset.unavailable = reason;
  };
  select.onchange = update; update();
}

function memberCard(state, member) {
  const person = memberPerson(state, member);
  const card = document.createElement('article'); card.className = 'network-member feature-panel space-y-3'; card.dataset.person = person.id;
  const party = person.party === 'CUSTOM' ? state.party.custom.name : CHILE_PARTIES.find(party => party.id === person.party)?.name || person.party;
  card.append(text('h4', person.name, 'font-bold text-lg'), text('p', `${state.year - person.born} años · ${party} · ${person.personality} · ${person.office ? OFFICES[person.office].name : 'sin cargo'}`),
    text('p', `Preparación ${person.skill}/100 · lealtad ${member.loyalty}/100 · relación ${person.relation}/100 · afinidad ${(politicalAffinity(state, person) * 100).toFixed(0)} %`),
    text('p', `${STRATEGY_LABELS[person.strategy]}. La mentoría refuerza preparación y confianza; el abandono y la distancia política desgastan la lealtad.`));
  const remaining = 4 - (organizationWeek(state) - member.lastMentored);
  if (person.dynamics) card.append(text('p', `Malestar ${person.dynamics.grievance}/100 · ${person.dynamics.reason}${member.warning ? ' Señal de tensión registrada; la mentoría puede reconstruir confianza.' : ''}`));
  card.append(button('Preparar y acompañar (8 h · 1 PP)', remaining > 0 ? `Disponible en ${remaining} semanas.` : resourceReason(state.player, { hours: 8, points: 1 }), () => window.mentorPolitician(person.id)));
  const race = state.organization.races.find(row => row.person === person.id && row.generation === person.generation && row.year === state.year && row.status === 'active');
  if (race) {
    card.append(text('h5', `${OFFICES[race.office].name} · ${race.territory} · campaña ${race.year}`, 'font-bold'), text('p', `Apoyo de organización ${race.support}/240 · inversión acumulada ${clp(race.spent)} · asignación ${clp(race.weeklyBudget)} por semana.`));
    const budget = document.createElement('input'); budget.type = 'number'; budget.min = '0'; budget.max = '2000000'; budget.step = '50000'; budget.value = race.weeklyBudget; budget.id = `network-budget-${person.id}`; budget.dataset.budget = 'true'; budget.className = 'border rounded p-2 w-36'; budget.setAttribute('aria-label', `Asignación semanal para ${person.name}`);
    const priority = document.createElement('select'); priority.id = `network-priority-${person.id}`; priority.className = 'border rounded p-2';
    priority.replaceChildren(...[1,2,3].map(n => new Option(`Prioridad ${n}`, n))); priority.value = race.priority;
    card.append(text('p', 'Asigna el aporte semanal y su prioridad dentro del tope común.'), budget, priority,
      button('Guardar plan de apoyo', activeDirector(state) ? '' : 'La dirección debe estar vigente para modificar asignaciones.', () => window.configureProtegeCampaign(person.id)));
    const until = 4 - (organizationWeek(state) - race.lastPush);
    const closed = state.week >= electionWeek(state.year);
    card.append(button('Acompañar campaña (8 h)', closed ? 'El escrutinio ya comenzó.' : until > 0 ? `Disponible en ${until} semanas.` : resourceReason(state.player, { hours: 8 }), () => window.pushProtegeCampaign(person.id)),
      button('Retirar candidatura, sin reembolso', !activeDirector(state) || closed ? 'Necesitas una dirección vigente y una contienda que aún no se haya votado.' : '', () => window.cancelProtegeCampaign(person.id)));
  } else {
    const posts = eligiblePosts(state, member);
    const select = document.createElement('select'); select.id = `network-post-${person.id}`; select.dataset.post = 'true'; select.className = 'border rounded p-2 max-w-full'; select.setAttribute('aria-label', `Cargo para ${person.name}`);
    select.replaceChildren(...posts.map(post => new Option(`${OFFICES[post.office].name} · ${post.territory} · inscripción ${clp(raceFee(post.office))}`, post.key)));
    const nominate = button('Inscribir candidatura (8 h · 2 PP)', '', () => window.nominateProtege(person.id));
    const update = () => { const reason = nominationReason(state, member, posts.find(post => post.key === select.value)) || resourceReason(state.player, { hours: 8, points: 2 }); nominate.disabled = Boolean(reason); nominate.dataset.unavailable = reason; };
    select.onchange = update; update();
    card.append(text('p', posts.length ? 'Cargos compatibles con su edad y trayectoria en este ciclo.' : 'No hay cargos compatibles en este ciclo. Puedes seguir preparando su carrera.'), select, nominate);
  }
  return card;
}
