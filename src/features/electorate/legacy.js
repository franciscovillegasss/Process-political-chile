import { partyPosition } from './positions.js';

export const civicWeek = state => state.year * 52 + state.week;
const clamp = (n, limit) => Math.max(-limit, Math.min(limit, n));

function territoryRecord(state, territory) {
  let row = state.electoralLegacy.territories.find(row => row.territory === territory);
  if (!row) {
    row = { territory, economy: 0, authority: 0, trust: 0, groups: [0,0,0], credits: [],
      signalEconomy: 0, signalAuthority: 0, signalWeight: 0, signalWeeks: [], evidence: [] };
    state.electoralLegacy.territories.push(row);
  }
  return row;
}

function evidence(row, state, detail) {
  row.evidence.unshift({ week: civicWeek(state), detail });
  row.evidence.length = Math.min(8, row.evidence.length);
}

// A funded message is evidence, not an immediate conversion of the electorate.
export function recordCivicSignal(state, territory, position, strength = 1) {
  if (!state.electoralLegacy || !position || !Number.isFinite(strength) || strength <= 0) return;
  const row = territoryRecord(state, territory);
  const weight = Math.min(strength, Math.max(0, 16 - row.signalWeight));
  row.signalEconomy += position.economy * weight;
  row.signalAuthority += position.authority * weight;
  row.signalWeight += weight;
  const now = civicWeek(state);
  if (weight && !row.signalWeeks.includes(now)) { row.signalWeeks.push(now); row.signalWeeks = row.signalWeeks.slice(-13); }
}

export function recordPolicyLegacy(state, investment, groups, scale = 1) {
  const row = territoryRecord(state, investment.territory);
  const stance = investment.position;
  row.economy = clamp(row.economy + stance.economy * 0.015 * scale, 0.35);
  row.authority = clamp(row.authority + stance.authority * 0.015 * scale, 0.35);
  row.trust = clamp(row.trust + 0.5 * scale, 12);
  row.groups = row.groups.map((n, index) => clamp(n + groups[index] * scale, 12));
  let credit = row.credits.find(credit => credit.party === investment.party);
  if (!credit) { credit = { party: investment.party, score: 0 }; row.credits.push(credit); }
  credit.score = Math.min(20, credit.score + scale);
  evidence(row, state, `${investment.name} · ${investment.owner}: resultados en ${investment.territory}.`);
}

export function recordFiscalTradeoff(state, investment) {
  const row = territoryRecord(state, investment.territory);
  const pressure = investment.cost / 6000000;
  // The public appropriation is real; these small group responses model its opportunity cost.
  const burden = investment.position.economy < 0 ? [0.1,0.25,0.6] : [0.5,0.25,0.1];
  row.groups = row.groups.map((value,index)=>clamp(value-burden[index]*pressure,12));
  evidence(row,state,`${investment.owner} financió ${investment.name}: $${investment.cost.toLocaleString('es-CL')} públicos comprometidos, con costo de oportunidad para otras prioridades.`);
}

export function advanceElectoralLegacy(state) {
  const now = civicWeek(state);
  if (state.electoralLegacy.lastTick === now) return;
  state.electoralLegacy.lastTick = now;
  if (now % 13 !== 0) return;
  for (const row of state.electoralLegacy.territories) {
    // Generational renewal slowly attenuates old preferences; news never overwrites them.
    row.economy *= 0.995; row.authority *= 0.995; row.trust *= 0.99;
    row.groups = row.groups.map(n => n * 0.995);
    for (const credit of row.credits) credit.score *= 0.99;
    if (row.signalWeight && row.signalWeeks.length >= 3) {
      const intensity = Math.min(1, row.signalWeight / 8);
      row.economy = clamp(row.economy + row.signalEconomy / row.signalWeight * 0.008 * intensity, 0.35);
      row.authority = clamp(row.authority + row.signalAuthority / row.signalWeight * 0.008 * intensity, 0.35);
      evidence(row, state, 'Campañas sostenidas durante varias semanas dejaron una variación gradual de preferencias.');
    }
    row.signalWeight = row.signalEconomy = row.signalAuthority = 0;
    row.signalWeeks = [];
  }
}

export function electoralMemory(state, territory = state.player.commune, region = state.player.region, party = state.player.partyId) {
  const scopes = new Set([territory, region, 'Chile']);
  const rows = (state.electoralLegacy?.territories ?? []).filter(row => scopes.has(row.territory));
  const sum = key => rows.reduce((n, row) => n + row[key], 0);
  const credit = rows.reduce((n, row) => n + (row.credits.find(credit => credit.party === party)?.score ?? 0), 0);
  return { economy: clamp(sum('economy'), 0.45), authority: clamp(sum('authority'), 0.45), trust: clamp(sum('trust'), 15),
    groups: [0,1,2].map(index => clamp(rows.reduce((n, row) => n + row.groups[index], 0), 15)),
    multiplier: 1 + Math.min(0.06, credit * 0.003),
    evidence: rows.flatMap(row => row.evidence.map(entry => ({ ...entry, territory: row.territory }))).sort((a,b) => b.week - a.week).slice(0, 10) };
}

export function campaignMemory(state, party = state.player.partyId) {
  const race = state.localElection?.year === state.year && !state.localElection.result ? state.localElection : null;
  const office = race?.office;
  const territory = office === 'presidente' ? 'Chile' : ['senador','diputado','gobernador','core'].includes(office) ? state.player.region : state.player.commune;
  return electoralMemory(state,territory,office === 'presidente' ? 'Chile' : state.player.region,party);
}

export const personPosition = (state, person) => partyPosition(person.party, state.party.custom);
