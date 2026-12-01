import { politicalFriction } from '../world/personality.js';
import { memberPerson, organizationWeek, politicalAffinity, organizationLog, activeDirector } from './rules.js';

export function challengeScore(state, person) {
  return { player: state.party.influence * 0.9 + state.party.loyalty * 0.45 + Math.max(0, person.relation) / 4,
    rival: person.skill * 0.6 + (person.dynamics?.grievance ?? 0) * 0.5 + Math.min(10, person.victories * 2) };
}

export function resolveLeadership(state, choice) {
  const org = state.organization;
  const challenge = org.challenge;
  const person = challenge && state.world.people[challenge.person];
  if (!challenge || !person || person.generation !== challenge.generation) { org.challenge = null; return 'El relevo generacional cerró esta disputa.'; }
  let detail;
  if (choice === 'concede') {
    org.directorUntil = Math.min(org.directorUntil, organizationWeek(state) + 52);
    state.party.influence = Math.max(0, state.party.influence - 5);
    politicalFriction(person, -20, 'Se acordó compartir protagonismo y adelantar la renovación de la dirección.');
    detail = 'Pacto interno: influencia −5 y dirección por un máximo de 52 semanas; el malestar disminuye 20.';
  } else {
    const scores = challengeScore(state, person);
    const won = scores.player >= scores.rival;
    if (!won) { org.directorUntil = 0; org.lockedUntil = organizationWeek(state) + 52; }
    politicalFriction(person, won ? -10 : -20, won ? 'La disputa interna se resolvió a favor de la dirección.' : 'Ganó la disputa interna; la anterior dirección quedó desplazada.');
    detail = `${won ? 'Conservaste' : 'Perdiste'} la dirección: respaldo ${scores.player.toFixed(1)} frente a ${scores.rival.toFixed(1)}. ${won ? 'Continúa el mandato.' : 'Las asignaciones se pausan y podrás volver a reunir apoyo en 52 semanas.'}`;
  }
  organizationLog(state, 'Disputa de liderazgo resuelta', `${person.name}. ${detail}`);
  org.challenge = null;
  return detail;
}

export function advanceRelationships(state) {
  const org = state.organization;
  const now = organizationWeek(state);
  const challenger = org.challenge && state.world?.people[org.challenge.person];
  if (org.challenge && (!challenger || challenger.generation !== org.challenge.generation || !activeDirector(state))) org.challenge = null;
  if (org.challenge && now >= org.challenge.deadline) resolveLeadership(state, 'contest');
  if (now % 13 !== 0) return;
  const broken = state.promises.filter(promise => promise.name === state.player.name && promise.status === 'unfulfilled').length;
  for (const member of org.members.filter(member => member.status === 'active')) {
    const person = memberPerson(state, member);
    if (!person) continue;
    politicalFriction(person, 0, person.dynamics?.reason || 'Sin conflicto político registrado.');
    const dynamics = person.dynamics;
    const reasons = [];
    let delta = 0;
    if (broken > dynamics.brokenSeen) { delta += Math.min(20, (broken - dynamics.brokenSeen) * 6); reasons.push('compromisos del equipo sin cumplir'); }
    dynamics.brokenSeen = broken;
    if (politicalAffinity(state, person) < 0.65) { delta += person.personality === 'Doctrinario' ? 10 : 4; reasons.push('distancia programática'); }
    if (now - member.lastMentored > 26) { delta += 4; reasons.push('falta de acompañamiento'); }
    if (person.personality === 'Competitivo' && person.office && member.loyalty < 60) { delta += 5; reasons.push('rivalidad por el liderazgo'); }
    politicalFriction(person, delta || -3, reasons.join(', ') || 'Trabajo compartido y confianza estable.');
    if (dynamics.grievance >= 20) {
      if (!member.warning) { member.warning = now; organizationLog(state, 'Señales de tensión', `${person.name}: ${dynamics.reason}. El vínculo puede deteriorarse si no respondes.`); }
      member.loyalty = Math.max(0, member.loyalty - (person.personality === 'Doctrinario' ? 4 : 2));
    } else member.warning = 0;
    if (!org.challenge && person.personality === 'Competitivo' && person.office && dynamics.grievance >= 35 &&
        member.warning && now - member.warning >= 13 && now - dynamics.lastChallenge >= 104 && activeDirector(state)) {
      dynamics.lastChallenge = now;
      org.challenge = { person: person.id, generation: person.generation, opened: now, deadline: now + 4, reason: dynamics.reason };
      organizationLog(state, 'Disputa interna anunciada', `${person.name} cuestiona la dirección por ${dynamics.reason}. Tienes cuatro semanas para pactar o disputar la votación interna.`);
    }
  }
}
