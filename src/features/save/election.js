import { validParty } from '../organization/rules.js';
import { restore } from './structure.js';
import { profileAllows } from '../elections/rm-profile.js';
import { OFFICES, electionWeek, registrationWeek } from '../elections/offices.js';
import { newMessages } from '../electorate/rules.js';
import { CHILE_PARTIES } from '../../shared/parties.js';

export function restoreElection(next) {
  const { player } = next;
  const bounded = (number, min, max) => Number.isFinite(number) && number >= min && number <= max;
  if (next.localElection !== null) {
    next.localElection = restore({
      year: 0, office: 'concejal', pact: '', support: 0, campaignFunds: 0, campaignGrantWeek: 0, campaignReceived: 0, campaignSpent: 0, runoffWeek: 0, runoffRival: 0, runoffSnapshot: null, runoffEndorsements: [], firstRound: '', messages: newMessages(), revisions: 0, lastRevision: 0, result: '', pendingSummary: '', pendingWeek: 0, resolutionSeed: 0, countedVotes: null, rivals: null, electorate: 0, weeklyPartyGrant: 0, motivation: 40, turnoutEnabled: false, partyLabel: '',
    }, next.localElection);
    if (next.localElection.office && (!profileAllows(next.profile, player.region, next.localElection.office) || !Object.hasOwn(OFFICES, next.localElection.office))) throw new Error('Cargo inválido');
    const election = next.localElection;
    if (typeof election.turnoutEnabled !== 'boolean' || !bounded(election.motivation, 0, 100) || typeof election.partyLabel !== 'string' || election.partyLabel.length > 50) throw new Error('Participación electoral inválida');
    if (!Number.isSafeInteger(election.electorate) || election.electorate < 0 || election.electorate > 100_000_000 ||
        ![0, 150_000].includes(election.weeklyPartyGrant) || (election.rivals !== null && (!Array.isArray(election.rivals) || election.rivals.length !== 12 ||
          new Set(election.rivals.map(rival => rival?.slot)).size !== 12 || !election.rivals.every(rival =>
            typeof rival?.id === 'string' && typeof rival.name === 'string' && Number.isInteger(rival.slot) && rival.slot >= 0 && rival.slot < 12 &&
            validParty(next, rival.party) && ['territory', 'media', 'policy'].includes(rival.strategy) &&
            Number.isSafeInteger(rival.support) && rival.support >= 0 && rival.support <= 1200 && Number.isSafeInteger(rival.budget) && rival.budget >= 0 &&
            Number.isSafeInteger(rival.spent) && rival.spent >= 0 && Number.isInteger(rival.skill) && rival.skill >= 0 && rival.skill <= 100 &&
            Number.isInteger(rival.lastWeek) && rival.lastWeek >= 0 && rival.lastWeek <= 52 && typeof rival.issue === 'string' && typeof rival.lastAction === 'string')))) throw new Error('Campaña rival inválida');
    if (election.year === next.year && election.result.startsWith('Resultado pendiente')) {
      election.pendingSummary = election.result;
      election.pendingWeek = election.runoffWeek || electionWeek(election.year);
      election.result = '';
    }
    if (!Number.isSafeInteger(election.resolutionSeed) || !bounded(election.resolutionSeed, 0, 4294967295) ||
        !Number.isInteger(election.pendingWeek) || !bounded(election.pendingWeek, 0, next.week) ||
        Boolean(election.pendingSummary) !== Boolean(election.pendingWeek) ||
        (election.pendingSummary && (election.result || election.year !== next.year ||
          election.pendingWeek !== (election.runoffWeek || electionWeek(election.year))))) throw new Error('Recuento inválido');
    const frozen = election.countedVotes;
    if (frozen !== null && (!Number.isSafeInteger(frozen?.player) || frozen.player < 0 || !Array.isArray(frozen.rivals) ||
        !election.office || frozen.rivals.length !== (election.runoffWeek ? 1 : OFFICES[election.office].seats ? 12 : 4) ||
        new Set(frozen.rivals.map(row => row?.slot)).size !== frozen.rivals.length ||
        !frozen.rivals.every(row => Number.isInteger(row?.slot) && bounded(row.slot, 0, 11) && Number.isSafeInteger(row.votes) && row.votes >= 0))) throw new Error('Escrutinio inválido');
    if (frozen && ((frozen.newPlayerVotes != null && !Number.isSafeInteger(frozen.newPlayerVotes)) ||
        (frozen.newRivalVotes != null && !Number.isSafeInteger(frozen.newRivalVotes)) ||
        (frozen.transfers != null && (!Array.isArray(frozen.transfers) || frozen.transfers.length > 3 ||
          !frozen.transfers.every(row => Number.isInteger(row?.slot) && [0,3,6,9].includes(row.slot) &&
            ['player','rival','abstained'].every(key => Number.isSafeInteger(row[key]) && row[key] >= 0)))))) throw new Error('Transferencias del recuento inválidas');
    if (![election.campaignReceived, election.campaignSpent].every(n => Number.isSafeInteger(n) && n >= 0)) throw new Error('Balance electoral inválido');
    if (!Number.isSafeInteger(election.campaignFunds) || election.campaignFunds < 0 ||
        !Number.isInteger(election.campaignGrantWeek) || !bounded(election.campaignGrantWeek, 0, 52) ||
        (election.result && election.campaignFunds)) throw new Error('Aporte electoral inválido');
    if (election.office && !election.result && !election.pendingSummary && (election.year !== next.year ||
        next.week < registrationWeek || next.week >= (election.runoffWeek || electionWeek(election.year)))) {
      throw new Error('Fecha de candidatura inválida');
    }
    if (election.runoffWeek && (!['presidente', 'gobernador'].includes(election.office) ||
      election.runoffWeek !== electionWeek(election.year) + 4 || ![0, 3, 6, 9].includes(election.runoffRival))) {
      throw new Error('Segunda vuelta inválida');
    }
    const slots = [0, 3, 6, 9];
    const ballots = count => Number.isSafeInteger(count) && count >= 0;
    const snapshot = election.runoffSnapshot;
    if (snapshot !== null && (!election.runoffWeek || !ballots(snapshot?.votes) ||
        !Array.isArray(snapshot.rivals) || snapshot.rivals.length !== slots.length ||
        !slots.every(slot => snapshot.rivals.some(rival => rival?.slot === slot && ballots(rival.votes))))) {
      throw new Error('Escrutinio previo inválido');
    }
    if (new Set(election.runoffEndorsements).size !== election.runoffEndorsements.length ||
        !election.runoffEndorsements.every(slot => election.runoffWeek && slots.includes(slot) && slot !== election.runoffRival)) {
      throw new Error('Respaldos inválidos');
    }
    if (!Number.isInteger(election.year) || election.support < 0 || election.support > Number.MAX_SAFE_INTEGER / 100 ||
        !Number.isInteger(election.revisions) || election.revisions < 0 ||
        !Number.isInteger(election.lastRevision) || election.lastRevision < 0 || election.lastRevision > 52) {
      throw new Error('Elección inválida');
    }
    for (const id of Object.keys(election.messages)) election.messages[id] = Math.max(0, Math.min(4, election.messages[id]));
  }
}
