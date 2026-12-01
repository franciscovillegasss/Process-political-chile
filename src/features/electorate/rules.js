import { campaignMemory } from './legacy.js';
import { publicAgenda, policyUrgency } from './agenda.js';
import { partyPosition, PARTY_POSITIONS } from './positions.js';
import { programmeIds } from '../programme/rules.js';
export { publicAgenda, policyUrgency } from './agenda.js';
import { localProfile, territoryWeight } from '../territory/rules.js';
import { CHILE_PARTIES } from '../../shared/parties.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { promiseReputation } from '../career/promises.js';

const GROUPS = [
  { name: 'Reformista', economy: -1.35, authority: -0.65 },
  { name: 'Moderado', economy: 0, authority: 0 },
  { name: 'Orden y mercado', economy: 1.25, authority: 1.1 },
];

const RIVAL_PARTIES = ['PS', 'RN', 'PREP', 'DC'];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => (Math.abs(a.economy - b.economy) + Math.abs(a.authority - b.authority)) / 8;

function voterGroups(state) {
  const agenda = publicAgenda(state);
  const memory = campaignMemory(state);
  const raw = (state.society?.weights ?? agenda.weights).map((weight, index) => Math.max(5, weight + memory.groups[index]));
  const sum = raw.reduce((a,b) => a+b, 0);
  return GROUPS.map((group, index) => ({
    ...group,
    economy: clamp(group.economy + agenda.economy * 0.65 + memory.economy, -2, 2),
    authority: clamp(group.authority + agenda.authority * 0.65 + memory.authority, -2, 2),
    weight: raw[index] / sum,
  }));
}

function voterFit(groups, stance) {
  return groups.reduce((total, group) => total + group.weight * (1 - distance(group, stance)), 0);
}

export function campaignClimate(state) {
  const agenda = publicAgenda(state);
  const groups = voterGroups(state);
  const party = partyPosition(state.player.partyId, state.party?.custom);
  const factions = CHILE_PARTIES.find(entry => entry.id === state.player.partyId)?.factions ?? [];
  const faction = factions.indexOf(state.player.faction);
  if (state.player.partyId !== 'IND' && faction >= 0) {
    const style = faction === 0 ? 0.93 : 1.07;
    party.economy = clamp(party.economy * style, -2, 2);
    party.authority = clamp(party.authority * style, -2, 2);
  }
  const independent = state.player.partyId !== 'CUSTOM' && !Object.hasOwn(PARTY_POSITIONS, state.player.partyId);
  const policies = state.player.corePolicies.map(id => POLICIES_CATALOG.find(policy => policy.id === id)).filter(Boolean);
  const election = state.localElection?.year === state.year && !state.localElection.result ? state.localElection : null;
  const messages = election?.messages ?? {};
  const territory = localProfile(state);
  const localWeight = territoryWeight(election?.office);
  const broad = POLICIES_CATALOG.filter(policy => programmeIds(state.player).includes(policy.id));
  const stance = axis => broad.length ? broad.reduce((sum, policy) => sum + policy[axis], 0) / broad.length : party[axis];
  const position = [stance('economy') * 0.75 + party.economy * 0.25, stance('authority') * 0.75 + party.authority * 0.25];
  const localBoost = 1 + localWeight * Math.min(0.14,
    territory.recent.reduce((sum, project) => sum + project.weight * 0.025, 0) + territory.participation * 0.0015);
  const policyResults = policies.map(policy => {
    const nationalUrgency = policyUrgency(state, policy.issue);
    const localNeed = territory.needs.find(entry => entry.issue === policy.issue)?.need;
    const blend = localNeed === undefined ? 0 : 0.45 * localWeight;
    const urgency = nationalUrgency * (1 - blend) + (localNeed ?? 0) * blend;
    const fit = voterFit(groups, policy);
    const coherence = independent ? 1 : 1 - distance(party, policy);
    const emphasis = clamp(messages[policy.id] ?? 0, 0, 4);
    return { policy, urgency, fit, coherence, emphasis };
  });
  const weight = item => (0.35 + item.urgency) * (1 + item.emphasis * 0.18);
  const weighted = policyResults.reduce((sum, item) => sum + weight(item), 0);
  const average = key => weighted ? policyResults.reduce((sum, item) => sum + weight(item) * item[key], 0) / weighted : 0.75;
  const programmeFit = broad.length ? broad.reduce((sum, policy) => sum + voterFit(groups, policy), 0) / broad.length : average('fit');
  const fit = average('fit') * 0.7 + programmeFit * 0.3;
  const coherence = average('coherence');
  const partyFit = independent ? fit : voterFit(groups, party);
  const trust = clamp(1 - (election?.revisions ?? 0) * 0.045, 0.82, 1);
  const trackRecord = 1 + Math.min(0.15, (state.mandate?.completed || 0) * 0.025);
  const reputation = promiseReputation(state);
  const rivals = new Set((election?.rivals ?? []).map(person => person.id));
  const relationshipBoost = 1 + Math.min(0.08, Object.values(state.world?.people ?? {}).filter(person => person.office && person.relation >= 20 && !rivals.has(person.id))
    .reduce((sum, person) => sum + person.relation / 10000, 0));
  const multiplier = clamp((0.50 + 0.66 * fit + 0.32 * partyFit - 0.29 * (1 - coherence)) * trust, 0.55, 1.24) * trackRecord * localBoost * reputation * relationshipBoost * campaignMemory(state).multiplier * (state.player.partyId === 'CUSTOM' ? 0.75 + Math.min(0.25, (state.party.custom?.members ?? 0) / 2400) : 1);
  return {
    compulsory: state.electoralRules?.compulsory ?? false, tension: state.socialTension, civicTrust: campaignMemory(state).trust,
    agenda, groups, policyResults, fit, coherence, trust, trackRecord, multiplier, position, territory, localBoost, reputation, programmeFit, relationshipBoost,
    rivalFactors: RIVAL_PARTIES.map(id => (0.8 + 0.29 * voterFit(groups, partyPosition(id))) * campaignMemory(state,id).multiplier),
  };
}

export function messageImpact(item, oratory) {
  const credibility = 0.52 + 0.48 * item.coherence;
  const reception = 0.24 + 0.76 * item.fit;
  return Math.round((24 + 69 * item.urgency) * credibility * reception *
    (0.5 + oratory / 100) / (1 + item.emphasis * 0.3));
}

export function newMessages() {
  return Object.fromEntries(POLICIES_CATALOG.map(({id}) => [id, 0]));
}

export function decayMessages(election) {
  if (!election?.messages || election.result) return;
  for (const id of Object.keys(election.messages)) {
    election.messages[id] = Math.max(0, election.messages[id] - 0.45);
  }
}
