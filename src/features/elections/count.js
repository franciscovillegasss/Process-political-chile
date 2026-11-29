import { resolveProportionalBallot } from './ballot.js';
import { RM_PROFILE } from './rm-profile.js';
import { firstRoundSnapshot, transferRunoff } from './runoff.js';
import { tieOrder } from './ties.js';
import { electionField } from './field.js';
import { allocateSeats } from './allocation.js';

export function countElection(election, player, seats, week, climate, roster, stageRunoff = false) {
  const field = electionField(election, player, week, climate, roster);
  const { office, votes: candidateVotes, lists, rivals } = field;
  const turnoutDetail = election.turnoutEnabled && election.electorate ? `Participación estimada: ${field.total.toLocaleString('es-CL')} de ${election.electorate.toLocaleString('es-CL')} electores (${(field.total / election.electorate * 100).toFixed(1)} %).` : '';
  const officialProfile = election.profile === RM_PROFILE;
  const pending = reason => ({ won: false, pending: true, summary: `Resultado pendiente · ${reason}.` });
  if (officialProfile && field.total === 0) return pending('No hay votos válidos');
  if (!office.seats) {
    if (election.runoffWeek) {
      const rival = rivals[0];
      if (officialProfile && !election.resolutionSeed && candidateVotes === rival.votes) return pending('Empate entre finalistas, requiere resolución');
      const won = candidateVotes > rival.votes || Boolean(candidateVotes === rival.votes && election.resolutionSeed &&
        tieOrder('player', election.resolutionSeed) < tieOrder(rival.slot, election.resolutionSeed));
      const detail = field.transfers.map(row => {
        const name = field.eliminated.find(candidate => candidate.slot === row.slot).name;
        return `${name}${row.endorsed ? ' (respaldo)' : ''}: ${row.player} para ti · ${row.rival} para tu rival · ${row.abstained} se abstuvieron.`;
      });
      return { won, summary: [
        `${won ? 'Candidatura electa' : 'Candidatura no electa'} · ${office.name}. Segunda vuelta: ${candidateVotes} votos frente a ${rival.votes} de ${rival.name}.`,
        `Votos de primera vuelta: ${field.snapshot.votes} tuyos. Apoyo nuevo: ${field.newPlayerVotes} para ti y ${field.newRivalVotes} para tu rival.`,
        ...detail, turnoutDetail,
      ].join('\n') };
    }
    const leaders = [candidateVotes, ...rivals.map(rival => rival.votes)].sort((a, b) => b - a);
    if (officialProfile && !election.resolutionSeed && (leaders[0] === leaders[1] ||
        (office.threshold && leaders[0] / field.total < office.threshold && leaders[1] === leaders[2]))) return pending('Empate que puede cambiar el resultado, requiere resolución');
    const result = countExecutive(office, candidateVotes, rivals, stageRunoff, climate?.position, election.resolutionSeed);
    if (turnoutDetail) result.summary += `\n${turnoutDetail}`;
    return result;
  }

  let ownList = lists.find(list => list.id === election.pact);
  if (!ownList) {
    ownList = { id: 'ind', name: election.partyLabel || 'Independiente fuera de pacto', candidates: [] };
    lists.push(ownList);
  }
  if (officialProfile) {
    ownList.candidates.push({ id: 'player', votes: candidateVotes, party: player.partyId || 'IND',
      subpact: player.partyId === 'IND' || !player.partyId ? 'ind' : ownList.candidates.find(candidate => candidate.party === player.partyId)?.subpact ?? player.partyId });
    for (const list of lists) {
      list.capacity = list.candidates.filter(candidate => candidate.votes > 0).length;
      list.votes = list.candidates.reduce((sum, candidate) => sum + candidate.votes, 0);
    }
    const levels = ['concejal', 'core'].includes(election.office) ? ['subpact'] : ['party'];
    const result = resolveProportionalBallot(lists, seats || office.seats, levels, allocateSeats, election.resolutionSeed);
    if (result.pending) return pending('Empate o falta de votos en la adjudicación');
    const won = result.elected.includes('player');
    return { won, elected: result.elected, summary: [
      `${won ? 'Candidatura electa' : 'Candidatura no electa'} · ${office.name} · ${seats || office.seats} cupos.`,
      turnoutDetail,
      `Votos personales: ${candidateVotes}. Lista: ${ownList.name}.`,
      ...result.trace.filter(row => row.level === 'Papeleta' || row.level === `Papeleta/${ownList.id}`)
        .map(row => `${row.level} · ${row.id}: ${row.votes} votos · ${row.seats} cupos`),
    ].join('\n') };
  }
  for (const list of lists) {
    list.capacity = list.candidates.length + Number(list === ownList);
    list.votes = list.candidates.reduce((sum, candidate) => sum + candidate.votes, 0);
    if (list === ownList) list.votes += candidateVotes;
  }
  allocateSeats(lists, seats || office.seats);
  const rank = 1 + ownList.candidates.filter(candidate => candidate.votes >= candidateVotes).length;
  const won = rank <= ownList.seats;
  const reason = ownList.seats === 0 ? 'Tu lista quedó sin escaños.'
    : won ? 'Tu votación personal alcanzó para ocupar un escaño de la lista.'
    : 'Otros candidatos de tu lista obtuvieron más votos o empataron contigo.';
  const elected = lists.flatMap(list => {
    const entries = [...list.candidates];
    if (list === ownList) entries.push({ id: 'player', votes: candidateVotes });
    return entries.sort((a, b) => b.votes - a.votes || (a.id === 'player' ? 1 : -1)).slice(0, list.seats).map(candidate => candidate.id);
  });
  return {
    won, elected,
    summary: [
      won ? `Candidatura electa · ${office.name}.` : `Candidatura no electa · ${office.name}.`,
      `${ownList.name} · ${candidateVotes.toLocaleString('es-CL')} votos personales · puesto ${rank} de la lista.`,
      ...lists.map(list => `${list.name}: ${list.votes.toLocaleString('es-CL')} votos, ${list.seats} escaños.`),
      reason, turnoutDetail,
    ].join('\n'),
  };
}

function countExecutive(office, votes, rivals, stageRunoff, position, seed = 0) {
  const [leader, runnerUp, ...others] = rivals.map(rival => rival.votes);
  const total = votes + leader + runnerUp + others.reduce((sum, value) => sum + value, 0);
  const share = votes / total;
  const pct = value => `${(value * 100).toFixed(2)} %`;
  const rank = [...rivals.map(rival => ({ id: rival.slot, votes: rival.votes })), { id: 'player', votes }]
    .sort((a, b) => b.votes - a.votes || (seed ? tieOrder(a.id, seed) - tieOrder(b.id, seed) : 0));
  let won = votes > leader || Boolean(votes === leader && seed && rank[0].id === 'player');
  let detail = 'Resultado por mayoría relativa.';
  if (office.threshold) {
    const playerMajority = share > office.threshold || (office.threshold === 0.4 && share === 0.4);
    const rivalShare = leader / total;
    const rivalMajority = rivalShare > office.threshold || (office.threshold === 0.4 && rivalShare === 0.4);
    if (won && playerMajority) detail = 'Victoria en primera vuelta.';
    else if (rivalMajority) { won = false; detail = 'Un rival ganó en primera vuelta.'; }
    else if (votes < runnerUp || (votes === runnerUp && (!seed || !rank.slice(0, 2).some(row => row.id === 'player')))) { won = false; detail = 'Quedaste fuera de la segunda vuelta.'; }
    else {
      if (stageRunoff) return {
        runoff: rivals[0].slot,
        snapshot: firstRoundSnapshot(votes, rivals),
        summary: `Clasificaste a segunda vuelta contra ${rivals[0].name} con ${pct(share)} de los votos.`,
      };
      const transfers = transferRunoff(firstRoundSnapshot(votes, rivals), rivals[0].slot, position);
      const yourRunoff = votes + transfers.reduce((sum, row) => sum + row.player, 0);
      const rivalRunoff = leader + transfers.reduce((sum, row) => sum + row.rival, 0);
      won = yourRunoff > rivalRunoff;
      detail = `Segunda vuelta simulada: ${pct(yourRunoff / (yourRunoff + rivalRunoff))} para tu candidatura.`;
    }
  }
  return {
    won,
    summary: [
      `${won ? 'Candidatura electa' : 'Candidatura no electa'} · ${office.name}.`,
      `Primera votación: ${votes.toLocaleString('es-CL')} votos (${pct(share)}). Rival principal: ${pct(leader / total)}.`,
      detail,
    ].join('\n'),
  };
}
