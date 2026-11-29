import { participation } from './participation.js';
import { syntheticParty } from './ballot.js';
import { firstRoundSnapshot, transferRunoff } from './runoff.js';
import { tieOrder } from './ties.js';
import { OFFICES } from './offices.js';
import { PACTS } from './allocation.js';

export const LOCAL_REGISTRATION = { hours: 0, funds: 1_000_000, points: 10 };
export const LOCAL_ACTIONS = {
  mitin: { name: 'Mitin político', hours: 16, funds: 150_000, support: 65, attribute: 'oratory', issues: ['Instituciones y derechos', 'Trabajo y transporte', 'Seguridad'] },
  puerta_a_puerta: { hours: 12, funds: 0, support: 32, attribute: 'charisma', issues: ['Vivienda y ciudad', 'Salud', 'Seguridad'] },
  cabildo: { hours: 10, funds: 200_000, support: 60, attribute: 'negotiation', issues: ['Educación', 'Medioambiente', 'Instituciones y derechos'] },
  prensa: { hours: 8, funds: 0, support: 17, attribute: 'oratory', issues: ['Economía', 'Pensiones', 'Trabajo y transporte'] },
};

const RIVAL_NAMES = [
  ['Paula Rojas', 'Luis Muñoz', 'Natalia Torres'],
  ['Marcelo Vera', 'Andrea Fuentes', 'Gabriel Araya'],
  ['Inés Morales', 'Tomás Sepúlveda', 'Patricia Soto'],
  ['Daniel Silva', 'Camila Contreras', 'Javier Álvarez'],
];

export function electionField(election, player, week = 8, climate, roster) {
  const office = OFFICES[election.office || 'concejal'];
  const growth = Math.max(0, week - 8);
  let votes = Math.max(0, Math.round((80 + player.nameRecognition * 3 + (player.approval - 52) * 4 + election.support) * (climate?.multiplier ?? 1)));
  const lists = PACTS.map((pact, index) => {
    const bases = office.seats ? [980 - index * 95, 720 - index * 70, 490 - index * 55] : [[980, 720, 490, 360][index]];
    const candidates = bases.map((base, rank) => {
      const actor = election.rivals?.find(rival => rival.slot === index * 3 + rank);
      return ({
      slot: index * 3 + rank,
      id: `rival-${index * 3 + rank}`,
      party: actor?.party || syntheticParty(index, rank),
      subpact: `subpacto-${index}-${rank < 2 ? 1 : 2}`,
      name: actor?.name || roster?.[index * 3 + rank]?.name || RIVAL_NAMES[index][rank],
      list: pact.name,
      votes: Math.round((base * office.scale + (actor ? actor.support : growth * (4 - index + rank)) + Math.min(200, (actor?.victories ?? roster?.[index * 3 + rank]?.victories ?? 0) * 18)) * (climate?.rivalFactors?.[index] ?? 1)),
    }); });
    return { ...pact, candidates };
  });
  const turnout = participation(election, player, climate);
  if (election.electorate) {
    const playerEntry = { votes: votes * turnout.playerFactor };
    for (const rival of lists.flatMap(list => list.candidates)) rival.votes *= turnout.rivalFactor(rival.slot);
    const entries = [playerEntry, ...lists.flatMap(list => list.candidates)];
    const total = entries.reduce((sum, entry) => sum + entry.votes, 0);
    const remainders = entries.map((entry, order) => {
      const exact = entry.votes / total * Math.floor(election.electorate * turnout.rate);
      entry.votes = Math.floor(exact);
      return { entry, remainder: exact - entry.votes, order };
    }).sort((a, b) => b.remainder - a.remainder || a.order - b.order);
    const left = Math.floor(election.electorate * turnout.rate) - entries.reduce((sum, entry) => sum + entry.votes, 0);
    for (let index = 0; index < left; index++) remainders[index].entry.votes++;
    votes = playerEntry.votes;
  }
  const allRivals = lists.flatMap(list => list.candidates).sort((a, b) => b.votes - a.votes ||
    (election.resolutionSeed ? tieOrder(a.slot, election.resolutionSeed) - tieOrder(b.slot, election.resolutionSeed) : 0));
  if (election.runoffWeek) {
    const finalist = allRivals.find(rival => rival.slot === election.runoffRival);
    const snapshot = election.runoffSnapshot ?? firstRoundSnapshot(votes, allRivals);
    const transfers = transferRunoff(snapshot, finalist.slot, climate?.position, election.runoffEndorsements);
    const initialRival = snapshot.rivals.find(rival => rival.slot === finalist.slot).votes;
    let newPlayerVotes = Math.max(0, votes - snapshot.votes);
    let newRivalVotes = Math.max(0, finalist.votes - initialRival);
    let playerTotal = snapshot.votes + newPlayerVotes + transfers.reduce((sum, row) => sum + row.player, 0);
    let rivalTotal = initialRival + newRivalVotes + transfers.reduce((sum, row) => sum + row.rival, 0);
    if (election.electorate) {
      const playerBase = snapshot.votes + transfers.reduce((sum, row) => sum + row.player, 0);
      const rivalBase = initialRival + transfers.reduce((sum, row) => sum + row.rival, 0);
      const change = Math.round((votes / (votes + finalist.votes) - snapshot.votes / (snapshot.votes + initialRival)) * (playerBase + rivalBase) * 0.6);
      newPlayerVotes = Math.max(-playerBase, Math.min(rivalBase, change));
      newRivalVotes = -newPlayerVotes;
      playerTotal = playerBase + newPlayerVotes;
      rivalTotal = rivalBase + newRivalVotes;
    }
    return countedField(election, { office, votes: playerTotal, lists, rivals: [{ ...finalist, votes: rivalTotal }],
      total: playerTotal + rivalTotal, transfers, snapshot, newPlayerVotes, newRivalVotes,
      eliminated: allRivals.filter(rival => rival.slot !== finalist.slot) });
  }
  return countedField(election, { office, votes, lists, participationRate: turnout.rate, eligible: election.electorate, rivals: allRivals, total: votes + allRivals.reduce((sum, rival) => sum + rival.votes, 0) });
}

function countedField(election, field) {
  const frozen = election.countedVotes;
  if (!frozen) return field;
  field.votes = frozen.player;
  if (Array.isArray(frozen.transfers)) field.transfers = structuredClone(frozen.transfers);
  if (Number.isSafeInteger(frozen.newPlayerVotes)) field.newPlayerVotes = frozen.newPlayerVotes;
  if (Number.isSafeInteger(frozen.newRivalVotes)) field.newRivalVotes = frozen.newRivalVotes;
  for (const rival of [...field.rivals, ...field.lists.flatMap(list => list.candidates)]) {
    const prior = frozen.rivals.find(row => row.slot === rival.slot);
    if (prior) rival.votes = prior.votes;
  }
  field.rivals.sort((a, b) => b.votes - a.votes ||
    (election.resolutionSeed ? tieOrder(a.slot, election.resolutionSeed) - tieOrder(b.slot, election.resolutionSeed) : 0));
  field.total = field.votes + field.rivals.reduce((sum, rival) => sum + rival.votes, 0);
  return field;
}
