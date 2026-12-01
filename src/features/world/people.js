import { PERSONALITIES } from './personality.js';
import { hash, clamp } from '../../shared/random.js';
import { syntheticParty } from '../elections/ballot.js';

const FIRST = ['Amanda', 'Luis', 'Natalia', 'Marcelo', 'Andrea', 'Gabriel', 'Inés', 'Tomás', 'Patricia', 'Daniel', 'Camila', 'Javier'];
const LAST = ['Rojas', 'Muñoz', 'Torres', 'Vera', 'Fuentes', 'Araya', 'Morales', 'Sepúlveda', 'Soto', 'Silva', 'Contreras', 'Álvarez', 'Leiva', 'Pizarro', 'Tapia', 'Salinas'];
export const STRATEGIES = ['territory', 'media', 'policy'];
export const STRATEGY_LABELS = { territory: 'Organización territorial', media: 'Reconocimiento y medios', policy: 'Programa y agenda' };

export function createPerson(pool, slot, year, generation = 1) {
  const seed = hash(`${pool}/${slot}/${generation}`);
  return { id: `${pool}/${slot}`, pool, slot, generation,
    name: `${FIRST[seed % FIRST.length]} ${LAST[(seed >>> 5) % LAST.length]} ${LAST[(seed >>> 11) % LAST.length]}`,
    party: slot % 16 === 12 ? 'PPD' : slot % 16 === 15 ? 'PDG' : syntheticParty(Math.floor(slot / 3) % 4, slot % 3), born: year - 35 - seed % 25,
    skill: 40 + seed % 41, strategy: STRATEGIES[seed % 3], personality: seed % 7 === 0 ? 'Doctrinario' : PERSONALITIES[seed % 3],
    approval: 50, lastPolicy: '', relation: 0, lastMeeting: -100, victories: 0, office: '', history: [] };
}

export function remember(person, year, text) {
  person.history.unshift(`${year} · ${text}`);
  person.history.length = Math.min(4, person.history.length);
}

export function rivalSnapshot(person, slot) {
  return { id: person.id, slot, name: person.name, party: person.party, generation: person.generation,
    skill: person.skill, victories: person.victories, strategy: person.strategy, personality: person.personality, support: 0, budget: 1_200_000, spent: 0,
    issue: '', lastWeek: 0, lastAction: 'Preparando campaña' };
}

export function advanceRivals(election, week, climate, year) {
  if (!election?.rivals || election.result || election.pendingSummary || election.year !== year ||
      week >= (election.runoffWeek || (year % 4 === 0 ? 44 : 46))) return;
  for (const rival of election.rivals) {
    if (rival.lastWeek >= week) continue;
    rival.lastWeek = week;
    rival.budget += 90_000;
    const issue = climate.agenda.topics[0];
    const pressure = election.support / Math.max(1, 80 + (week - 8) * 30);
    if (pressure > 1.7 && rival.strategy === 'media') rival.strategy = 'territory';
    if (climate.agenda.title.includes('Reformas') && rival.strategy === 'territory') rival.strategy = 'policy';
    const cost = rival.strategy === 'media' ? 180_000 : rival.strategy === 'policy' ? 100_000 : 40_000;
    const spent = Math.min(rival.budget, cost);
    rival.budget -= spent;
    rival.spent += spent;
    rival.issue = issue;
    rival.support += Math.round((5 + rival.skill / 12) * spent / cost);
    rival.support = clamp(rival.support, 0, 1200);
    rival.lastAction = `${STRATEGY_LABELS[rival.strategy]} · ${issue}`;
  }
}
