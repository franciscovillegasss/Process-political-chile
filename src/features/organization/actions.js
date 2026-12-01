import { resolveLeadership } from './relations.js';
import { politicalFriction } from '../world/personality.js';
import { GAME_STATE, pay } from '../../app/state.js';
import { ensureWorld } from '../world/rules.js';
import { createPerson, remember } from '../world/people.js';
import { recordMoney } from '../campaign/ledger.js';
import { reportCampaign } from '../campaign/actions.js';
import { recordCareer } from '../career/rules.js';
import { element, warn, clp } from '../../shared/dom.js';
import { hash } from '../../shared/random.js';
import { electionWeek } from '../elections/offices.js';
import { activeDirector, organizationWeek, recruitmentReason, recruitMember, directorReason, currentMembers, memberLimit, memberPerson, reconcileOrganization, organizationLog } from './rules.js';
import { nominationReason, nominateMember, raceFee, cancelNomination } from './campaigns.js';

function prepare() { ensureWorld(GAME_STATE); reconcileOrganization(GAME_STATE); }
const memberFor = id => GAME_STATE.organization.members.find(row => row.person === id && row.status === 'active' && memberPerson(GAME_STATE, row));

export function recruitPolitician(id) {
  prepare();
  const person = GAME_STATE.world.people[id];
  const reason = recruitmentReason(GAME_STATE, person);
  if (reason) return warn(reason);
  if (!pay({ hours: 8, points: 2 })) return;
  recruitMember(GAME_STATE, person);
  recordCareer(GAME_STATE, 'Red política', `Incorporó a ${person.name} a su organización.`);
  reportCampaign('Nueva incorporación', `${person.name} se suma a tu red. Acompaña su preparación y elige una contienda cuando dirijas la organización.`);
  window.renderPoliticiansDirectory();
}

export function scoutPolitician() {
  prepare();
  const state = GAME_STATE;
  const org = state.organization;
  if (state.localElection?.pendingSummary) return warn('Confirma el recuento antes de incorporar nuevos perfiles.');
  if (currentMembers(state).length >= memberLimit(state)) return warn('Tu red está completa. La dirección electoral amplía la capacidad hasta ocho personas.');
  if (organizationWeek(state) - org.lastScout < 13) return warn('La búsqueda de un perfil joven se realiza cada trece semanas.');
  const pool = `commune/${state.player.commune}`;
  const slot = Math.max(-1, ...Object.values(state.world.people).filter(person => person.pool === pool).map(person => person.slot)) + 1;
  if (slot >= 240 || Object.keys(state.world.people).length >= 7900) return warn('El directorio local alcanzó su capacidad. Puedes incorporar figuras existentes.');
  const strategy = element('network-scout-style').value;
  if (!['territory','media','policy'].includes(strategy)) return warn('Elige un perfil de organización.');
  if (!pay({ hours: 12, funds: 150_000, points: 2, label: 'Búsqueda de un nuevo dirigente' })) return;
  const person = createPerson(pool, slot, state.year);
  person.region = state.player.region; person.office = ''; person.party = state.player.partyId;
  person.born = state.year - 25 - hash(person.id) % 8;
  person.skill = 35 + hash(`${person.id}/skill`) % 20; person.strategy = strategy;
  state.world.people[person.id] = person;
  org.lastScout = organizationWeek(state);
  recruitMember(state, person);
  recordCareer(state, 'Red política', `Descubrió a ${person.name}, nuevo perfil ${strategy === 'territory' ? 'vecinal' : strategy === 'media' ? 'comunicacional' : 'programático'}.`);
  reportCampaign('Nueva generación política', `${person.name}, ${state.year - person.born} años, se incorporó a tu red. Su preparación y lealtad se construyen con el tiempo.`);
}

export function claimPartyDirection() {
  prepare();
  const reason = directorReason(GAME_STATE);
  if (reason) return warn(reason);
  if (!pay({ hours: 12, points: 3 })) return;
  GAME_STATE.organization.affiliation = GAME_STATE.player.partyId;
  GAME_STATE.organization.directorUntil = organizationWeek(GAME_STATE) + 208;
  organizationLog(GAME_STATE, 'Dirección electoral', `${GAME_STATE.player.name} asumió por cuatro años.`);
  recordCareer(GAME_STATE, 'Partido', 'Asumió la dirección electoral de su organización por cuatro años.');
  reportCampaign('Dirección electoral obtenida', 'Ahora puedes acompañar hasta ocho figuras, inscribir candidaturas y distribuir el presupuesto común. El cargo también puede ejercerse sin ocupar un puesto público.');
}

export function fundOrganization() {
  prepare();
  const amount = Number(element('network-transfer').value);
  if (!Number.isSafeInteger(amount) || amount < 50_000 || amount > 10_000_000 || GAME_STATE.organization.balance + amount > 50_000_000) return warn('Aporta entre $50.000 y $10.000.000; el fondo común admite hasta $50.000.000.');
  if (!pay({ funds: amount, label: 'Aporte a la organización política' })) return;
  const org = GAME_STATE.organization;
  org.affiliation ||= GAME_STATE.player.partyId;
  org.balance += amount;
  recordMoney(GAME_STATE, 'party', amount, 'Aporte recibido por la organización');
  reportCampaign('Fondo común actualizado', `${clp(amount)} pasan de tu tesorería al presupuesto de la organización. No se usan ahorros personales, cuenta electoral ni presupuesto público.`);
}

export function mentorPolitician(id) {
  prepare();
  const member = memberFor(id);
  if (!member) return warn('Esta persona ya no integra tu red activa.');
  const now = organizationWeek(GAME_STATE);
  if (now - member.lastMentored < 4) return warn(`Podrás acompañar su preparación en ${4 - (now - member.lastMentored)} semanas.`);
  if (!pay({ hours: 8, points: 1 })) return;
  const person = memberPerson(GAME_STATE, member);
  politicalFriction(person, -15, 'La mentoría atendió el malestar y reconstruyó el vínculo.');
  person.skill = Math.max(person.skill, Math.min(90, person.skill + 3)); person.relation = Math.min(100, person.relation + 6);
  member.loyalty = Math.min(100, member.loyalty + 5); member.lastMentored = now;
  remember(person, GAME_STATE.year, `Preparación política junto a ${GAME_STATE.player.name}`);
  reportCampaign('Mentoría realizada', `${person.name}: preparación +3 hasta 90, lealtad +5 y relación +6. La figura conserva sus propias ambiciones.`);
}

export function nominateProtege(id) {
  prepare();
  const member = memberFor(id);
  const post = GAME_STATE.world.posts.find(row => row.key === element(`network-post-${id}`)?.value);
  const reason = nominationReason(GAME_STATE, member, post);
  if (reason) return warn(reason);
  if (!pay({ hours: 8, points: 2 })) return;
  const fee = raceFee(post.office);
  GAME_STATE.organization.balance -= fee;
  recordMoney(GAME_STATE, 'party', -fee, `Inscripción aliada: ${memberPerson(GAME_STATE, member).name}`);
  const race = nominateMember(GAME_STATE, member, post);
  reportCampaign('Candidatura de la organización', `${race.name} competirá en ${race.territory}. Se descontaron ${clp(fee)} del fondo común. Asigna un presupuesto semanal si quieres financiar su campaña.`);
}

export function configureProtegeCampaign(id) {
  prepare();
  const race = GAME_STATE.organization.races.find(row => row.person === id && row.year === GAME_STATE.year && row.status === 'active');
  if (!race || !activeDirector(GAME_STATE)) return warn('Necesitas una dirección vigente y una candidatura activa.');
  const amount = Number(element(`network-budget-${id}`).value);
  const priority = Number(element(`network-priority-${id}`).value);
  if (!Number.isSafeInteger(amount) || amount < 0 || amount > 2_000_000 || ![1,2,3].includes(priority)) return warn('Asigna entre $0 y $2.000.000 semanales y una prioridad de 1 a 3.');
  race.weeklyBudget = amount; race.priority = priority;
  reportCampaign('Plan de apoyo actualizado', `${race.name}: ${clp(amount)} por semana, prioridad ${priority}. Los gastos se detienen al cerrar su elección, perder la dirección o agotarse el fondo común.`);
}

export function configureOrganizationLimit() {
  prepare();
  if (!activeDirector(GAME_STATE)) return warn('Necesitas dirigir la organización para cambiar sus asignaciones.');
  const amount = Number(element('network-weekly-limit').value);
  if (!Number.isSafeInteger(amount) || amount < 0 || amount > 5_000_000) return warn('El tope común debe estar entre $0 y $5.000.000 por semana.');
  GAME_STATE.organization.weeklyLimit = amount;
  reportCampaign('Tope de la organización', `El apoyo a todas las candidaturas no superará ${clp(amount)} por semana. Se respeta el orden de prioridad.`);
}

export function pushProtegeCampaign(id) {
  prepare();
  const race = GAME_STATE.organization.races.find(row => row.person === id && row.year === GAME_STATE.year && row.status === 'active');
  const now = organizationWeek(GAME_STATE);
  if (!race || GAME_STATE.week >= electionWeek(GAME_STATE.year)) return warn('El acompañamiento se realiza durante una campaña activa.');
  if (now - race.lastPush < 4) return warn('Puedes acompañar esta campaña cada cuatro semanas.');
  if (!pay({ hours: 8 })) return;
  race.lastPush = now; race.support = Math.min(240, race.support + 8);
  reportCampaign('Campaña compartida', `${race.name}: organización +8 por tu presencia en terreno. Este apoyo no garantiza un escaño.`);
}

export function cancelProtegeCampaign(id) {
  prepare();
  const race = GAME_STATE.organization.races.find(row => row.person === id && row.year === GAME_STATE.year && row.status === 'active');
  if (!race || !activeDirector(GAME_STATE) || GAME_STATE.week >= electionWeek(GAME_STATE.year)) return warn('Solo la dirección puede retirar una candidatura antes del escrutinio.');
  cancelNomination(GAME_STATE, race);
  reportCampaign('Candidatura retirada', 'El plan deja de gastar y la figura vuelve a decidir su carrera de forma autónoma. El costo de inscripción no se reembolsa.');
}

export function respondLeadership(choice) {
  prepare();
  if (!['contest','concede'].includes(choice) || !GAME_STATE.organization.challenge) return warn('No hay una disputa de liderazgo pendiente.');
  if (!pay(choice === 'contest' ? { hours: 12, points: 3 } : { hours: 8, points: 5 })) return;
  const detail = resolveLeadership(GAME_STATE, choice);
  recordCareer(GAME_STATE, 'Partido', detail);
  reportCampaign('Decisión interna', detail);
}
