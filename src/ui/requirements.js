import { electionWeek, registrationWeek } from '../features/elections/offices.js';

export function registrationReason(state) {
  const vote = electionWeek(state.year);
  if (state.localElection?.pendingSummary) return 'Confirma el recuento pendiente antes de otra candidatura.';
  if (state.localElection?.year === state.year) return 'Ya participaste en este ciclo. Tu próxima candidatura será en otro ciclo disponible.';
  if (!vote) return `Este año no hay elecciones regulares. El próximo ciclo comienza en ${state.year % 4 === 2 ? state.year + 2 : state.year + 1}.`;
  if (state.week < registrationWeek) return `La inscripción abre en la semana ${registrationWeek}. Faltan ${registrationWeek - state.week} semanas; puedes preparar reconocimiento, programa y voluntarios.`;
  if (state.week >= vote) return 'La inscripción de este año cerró. Consulta el resultado y prepara el siguiente ciclo.';
  return '';
}

export function campaignReason(state) {
  const race = state.localElection;
  if (race?.pendingSummary) return 'Confirma el recuento en Elecciones antes de continuar la campaña.';
  if (race?.year === state.year && race.office && !race.result && state.week < (race.runoffWeek || electionWeek(state.year))) return '';
  return `Necesitas una candidatura activa. ${registrationReason(state) || 'Ve a Elecciones y elige un cargo para inscribirte.'}`;
}

export function voteReason(state, chamber = false) {
  if (!state.player.officeId || !state.mandate) return 'Necesitas ocupar un cargo. Inscribe una candidatura, gana la elección y presenta un proyecto desde Cargo.';
  if (chamber && state.player.officeId !== (state.congress.activeChamber === 'senado' ? 'senador' : 'diputado')) return 'Solo puedes votar desde tu escaño en la cámara correspondiente. Para los acuerdos de tu cargo, abre Cargo.';
  const project = state.mandate.project;
  if (!project) return 'Presenta primero un expediente desde Cargo. Después puedes negociar y someterlo a votación.';
  if (project.due || ['authorized', 'executing'].includes(project.status)) return 'Este proyecto ya está aprobado. Consulta la ejecución en Cargo.';
  return '';
}

export function resourceReason(player, costs, restricted = 0) {
  if (player.hours < (costs.hours ?? 0)) return `Necesitas ${costs.hours} horas y tienes ${player.hours}. Avanza una semana para recuperarlas.`;
  if (player.politicalPoints < (costs.points ?? 0)) return `Necesitas ${costs.points} PP. Consíguelos con trabajo territorial o escucha vecinal.`;
  if (player.funds + restricted < (costs.funds ?? 0)) return 'El saldo disponible no cubre el costo. Revisa Finanzas y el próximo aporte semanal.';
  return '';
}

// Only managed controls are disabled here; process-specific controls keep their rules.
export function controlReason(state, handler, argument) {
  const { campaign, player, party } = state;
  const now = state.year * 52 + state.week;
  if (handler === 'executeCampaignAction') return campaignReason(state);
  if (handler === 'launchAdCampaign') return campaignReason(state) || (campaign[argument] ? 'Esta pauta ya se contrató. Se habilita de nuevo la próxima semana.' : '');
  if (handler === 'meetContact') return campaignReason(state) || (campaign.endorsements[argument] ? 'Este contacto ya respalda tu candidatura.' : '');
  if (handler === 'promotePolicy') return campaignReason(state) || (campaign.policyWeek ? 'Ya promoviste un eje esta semana. Puedes hacerlo otra vez la próxima.' : '');
  if (handler === 'fundraiseAction') return campaign.fundraising >= 2 ? 'Ya organizaste las dos cenas de esta semana. El contador se reinicia la próxima semana.' : '';
  if (handler === 'personalContribution') return player.personalFunds ? '' : 'Agotaste los ahorros personales. El cargo y las candidaturas tienen sus propios aportes semanales.';
  if (handler === 'restPolitician') return campaign.rested ? 'Ya descansaste esta semana. Las horas se recuperan al avanzar el turno.' : player.hours >= player.maxHours ? 'Ya tienes todas tus horas disponibles.' : '';
  if (handler === 'buildPoliticalCapital') return now - campaign.lastCommunity < 4 ? `El trabajo territorial vuelve en ${4 - (now - campaign.lastCommunity)} semanas.` : '';
  if (handler === 'voteProject') return voteReason(state, argument === 'true');
  if (handler === 'holdHearing') return voteReason(state, argument === 'true') || (state.mandate?.project?.government ? 'Negocia una concesión en Cargo para sumar respaldo al expediente.' : '');
  if (handler === 'partyMeeting') return now - party.lastMeeting < 4 ? `El trabajo interno vuelve en ${4 - (now - party.lastMeeting)} semanas.` : '';
  if (handler === 'seekNomination') return player.partyId === 'IND' ? 'Como independiente compites con tu red. No necesitas una primaria.' : player.partyId === 'CUSTOM' ? 'Tu partido propio financia su organización. No recibe el aporte de primaria de los partidos establecidos.' : registrationReason(state);
  if (handler === 'retirePolitician') return player.age < 70 ? `El retiro voluntario se habilita a los 70 años; tienes ${player.age}.` : !campaignReason(state) || state.localElection?.pendingSummary ? 'Finaliza tu campaña o el recuento antes de iniciar la sucesión.' : '';
  if (handler === 'changeDomicile') return player.officeId || !campaignReason(state) || state.localElection?.pendingSummary ? 'Puedes mudarte entre mandatos y fuera de campaña o recuento.' : '';
  if (handler === 'changeFaction') return now - party.lastFaction < 13 ? `Puedes reorganizar la facción en ${13 - (now - party.lastFaction)} semanas.` : '';
  if (handler === 'negotiateCoalition') return party.influence < 15 ? `Necesitas 15 de influencia; tienes ${party.influence.toFixed(0)}. Haz trabajo interno y respalda aliados.` : '';
  return undefined;
}
