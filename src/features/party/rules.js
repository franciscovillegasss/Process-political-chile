import { POLICIES_CATALOG } from '../character/programs.js';
import { programmeIds } from '../programme/rules.js';
import { partyPosition } from '../electorate/positions.js';
import { clamp } from '../../shared/random.js';

export function partyAffinity(state) {
  if (state.player.partyId === 'IND') return 1;
  const position = partyPosition(state.player.partyId, state.party?.custom);
  const policies = POLICIES_CATALOG.filter(policy => programmeIds(state.player).includes(policy.id));
  return policies.reduce((sum, policy) => sum + 1 -
    (Math.abs(policy.economy - position.economy) + Math.abs(policy.authority - position.authority)) / 8, 0) / policies.length;
}

export function primaryScore(state) {
  return Math.round(partyAffinity(state) * 45 + state.party.loyalty * 0.25 + state.party.influence * 0.2 + state.player.nameRecognition * 0.1);
}

export function advanceParty(state) {
  if (state.week % 4 !== 0) return;
  state.party.loyalty = clamp(state.party.loyalty + (partyAffinity(state) >= 0.65 ? 0.5 : -1), 0, 100);
  state.party.coalitions = state.party.coalitions.filter(deal => deal.until > state.year * 52 + state.week);
  state.party.backed = state.party.backed.filter(row => row.year >= state.year - 1);
}
