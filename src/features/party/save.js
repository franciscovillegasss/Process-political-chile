import { OFFICES } from '../elections/offices.js';
import { GOVERNMENT_BLOCS } from '../career/governance-rules.js';
import { SERVICE_ISSUES } from '../career/public-services.js';
import { CHILE_PARTIES } from '../../shared/parties.js';

export function validateParty(state) {
  const { party } = state;
  const now = state.year * 52 + state.week;
  const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
  if (!integer(party.successfulAllies, 0, 100000) || ![party.loyalty, party.influence].every(value => Number.isFinite(value) && value >= 0 && value <= 100) ||
      !Number.isSafeInteger(party.lastMeeting) || party.lastMeeting > now || !Number.isSafeInteger(party.lastFaction) || party.lastFaction > now ||
      !integer(party.endorsementYear, 0, state.year) || (party.endorsementOffice && !Object.hasOwn(OFFICES, party.endorsementOffice)) ||
      party.coalitions.length > 36 || !party.coalitions.every(deal => GOVERNMENT_BLOCS.some(bloc => bloc.id === deal?.bloc) &&
        SERVICE_ISSUES.includes(deal.issue) && integer(deal.until, 0, now + 208)) ||
      party.backed.length > 100 || !party.backed.every(row => typeof row?.id === 'string' && integer(row.year, 1800, state.year) && typeof row.rewarded === 'boolean') ||
      party.primaries.length > 12 || !party.primaries.every(row => integer(row?.year, 1800, state.year) && Object.hasOwn(OFFICES, row.office) &&
        CHILE_PARTIES.some(party => party.id === row.party) && integer(row.score, 0, 100) && integer(row.rivalScore, 0, 100) && typeof row.won === 'boolean')) {
    throw new Error('Organización política inválida');
  }
}
