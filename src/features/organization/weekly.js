import { advanceRelationships } from './relations.js';
import { recordCivicSignal, personPosition } from '../electorate/legacy.js';
import { electionWeek } from '../elections/offices.js';
import { CAMPAIGN_REACH } from '../campaign/advertising.js';
import { recordMoney } from '../campaign/ledger.js';
import { activeDirector, organizationWeek, memberPerson, politicalAffinity, retireMember, reconcileOrganization } from './rules.js';

export function advanceOrganization(state) {
  reconcileOrganization(state);
  const org = state.organization;
  const now = organizationWeek(state);
  if (org.lastTick === now) return;
  org.lastTick = now;
  advanceRelationships(state);
  const reports = [];
  if (now % 13 === 0) {
    let loyalOfficials = 0;
    for (const member of org.members.filter(row => row.status === 'active')) {
      const person = memberPerson(state, member);
      if (!person) continue;
      const neglected = now - member.lastMentored > 26 ? 2 : 0;
      const ideological = politicalAffinity(state, person) >= 0.65 ? 1 : -3;
      const ambitious = person.personality === 'Competitivo' && !person.office && !org.races.some(race => race.person === person.id && race.year === state.year && race.status === 'active') ? 2 : 0;
      member.loyalty = Math.max(0, Math.min(100, member.loyalty + ideological - neglected - ambitious));
      if (member.loyalty < 20) { retireMember(state, person.id, person.generation, 'Se alejó por falta de confianza y proyectos compartidos. Puede competir de forma autónoma.'); continue; }
      if (person.office && member.loyalty >= 60) loyalOfficials++;
    }
    if (loyalOfficials) state.party.influence = Math.min(100, state.party.influence + Math.min(3, Math.ceil(loyalOfficials / 2)));
  }
  let spent = 0;
  for (const race of org.races.filter(row => row.status === 'active').sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id))) {
    const member = org.members.find(row => row.person === race.person && row.generation === race.generation && row.status === 'active');
    if (!member || !memberPerson(state, member)) { race.status = 'cancelled'; continue; }
    if (race.year < state.year) { race.status = 'cancelled'; race.result = 'La planificación antigua quedó cerrada al cambiar el año.'; continue; }
    if (race.year !== state.year || state.week >= electionWeek(state.year) || !race.weeklyBudget) continue;
    if (!activeDirector(state)) { reports.push(`${race.name}: asignación en pausa, falta dirección vigente.`); continue; }
    if (race.weeklyBudget > org.balance || spent + race.weeklyBudget > org.weeklyLimit) { reports.push(`${race.name}: presupuesto insuficiente o tope semanal alcanzado.`); continue; }
    org.balance -= race.weeklyBudget;
    spent += race.weeklyBudget;
    race.spent += race.weeklyBudget;
    const gain = Math.max(1, Math.round(12 * Math.log1p(race.weeklyBudget / (100_000 * (CAMPAIGN_REACH[race.office] ?? 1)))));
    race.support = Math.min(240, race.support + gain);
    const person = state.world.people[race.person];
    recordCivicSignal(state, race.office === 'presidente' ? 'Chile' : ['concejal','alcalde'].includes(race.office) ? race.territory : person.region, personPosition(state, person), Math.min(1, gain/10));
    recordMoney(state, 'party', -race.weeklyBudget, `Campaña aliada: ${race.name}`);
    reports.push(`${race.name}: $${race.weeklyBudget.toLocaleString('es-CL')} · organización +${gain}.`);
  }
  org.report = reports.join('\n') || 'Sin gastos programados esta semana. Las figuras conservan su campaña autónoma.';
}
