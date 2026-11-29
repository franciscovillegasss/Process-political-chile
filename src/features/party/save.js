import { OFFICES } from '../elections/offices.js';
import { GOVERNMENT_BLOCS } from '../career/governance-rules.js';
import { SERVICE_ISSUES } from '../career/public-services.js';
import { CHILE_PARTIES } from '../../shared/parties.js';

export function validateParty(state) {
  validateFoundation(state);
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

export function validateFoundation(state) {
  const custom = state.party.custom;
  if (custom === null) {
    if (state.player.partyId === 'CUSTOM') throw new Error('Partido propio ausente');
    return;
  }
  const now = state.year * 52 + state.week;
  const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
  if (!custom || typeof custom.name !== 'string' || custom.name.length < 4 || custom.name.length > 50 ||
      typeof custom.acronym !== 'string' || !/^[A-ZÁÉÍÓÚÑ]{2,8}$/.test(custom.acronym) ||
      CHILE_PARTIES.some(p => p.id === custom.acronym || p.name.toLocaleLowerCase('es') === custom.name.toLocaleLowerCase('es')) || ['IND','CUSTOM'].includes(custom.acronym) ||
      !CHILE_PARTIES.some(p => p.id === custom.origin) || typeof custom.registered !== 'boolean' ||
      !integer(custom.members, 0, 1000) || !integer(custom.committees, 0, 3) || !integer(custom.foundedAt, 0, now) ||
      !integer(custom.lastRecruit, -1, now) || !integer(custom.lastCommittee, -1, now) ||
      ![custom.economy, custom.authority].every(n => Number.isFinite(n) && n >= -2 && n <= 2) ||
      (custom.registered && (state.player.partyId !== 'CUSTOM' || custom.members < 150 || custom.committees !== 3 || state.player.partyName !== custom.name)) ||
      (!custom.registered && state.player.partyId !== 'IND')) throw new Error('Fundación de partido inválida');
}
