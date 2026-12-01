import { POLICIES_CATALOG } from '../character/programs.js';
import { programmeIds } from '../programme/rules.js';
import { CHILE_PARTIES } from '../../shared/parties.js';

export const CUSTOM_FACTIONS = ['Territorial', 'Programática', 'Organizadora'];
export const FOUNDATION_TARGETS = { members: 150, committees: 3, recognition: 25 };
export const foundationWeek = state => state.year * 52 + state.week;
export function partyFactions(state) {
  return state.player.partyId === 'CUSTOM' ? CUSTOM_FACTIONS : CHILE_PARTIES.find(party => party.id === state.player.partyId)?.factions ?? [];
}

export function foundationReason(state, action) {
  if (state.localElection?.pendingSummary) return 'Confirma el recuento antes de reorganizar tu partido.';
  if (action === 'start' && state.organization?.races.some(race => race.status === 'active')) return 'Finaliza o retira las candidaturas de tu organización antes de cambiar de afiliación.';
  if (['start','register'].includes(action) && state.localElection?.year === state.year && !state.localElection.result && state.localElection.office) return 'Termina la campaña actual. La afiliación de la papeleta queda fijada al inscribirte.';
  const custom = state.party.custom;
  if (action === 'start') return custom ? 'Ya tienes un proyecto de partido. Continúa su organización.' : '';
  if (!custom) return 'Primero presenta tu movimiento con un nombre y una sigla.';
  if (action === 'recruit' && custom.lastRecruit === foundationWeek(state)) return 'Ya convocaste adherentes esta semana; vuelve la próxima.';
  if (action === 'recruit' && custom.members >= 1000) return 'Alcanzaste los 1.000 adherentes organizados del escenario.';
  if (action === 'committee' && custom.committees >= 3) return 'Las tres redes locales ya están organizadas.';
  if (action === 'committee' && custom.lastCommittee === foundationWeek(state)) return 'Organiza una red por semana.';
  if (action === 'register') {
    if (custom.registered) return 'Tu partido ya está constituido.';
    const missing = [custom.members < 150 ? `${150 - custom.members} adherentes` : '', custom.committees < 3 ? `${3 - custom.committees} redes locales` : '',
      state.player.nameRecognition < 25 ? `${(25 - state.player.nameRecognition).toFixed(1)} puntos de reconocimiento` : ''].filter(Boolean);
    if (missing.length) return `Faltan ${missing.join(', ')}. Usa las actividades y la organización local.`;
  }
  return '';
}

export function startFoundation(state, name, acronym) {
  const policies = POLICIES_CATALOG.filter(policy => programmeIds(state.player).includes(policy.id));
  const origin = state.player.partyId;
  state.party.custom = { name, acronym, origin, foundedAt: foundationWeek(state), registered: false,
    members: origin === 'IND' ? 0 : 30, committees: 0, lastRecruit: -1, lastCommittee: -1,
    economy: policies.reduce((sum, p) => sum + p.economy, 0) / Math.max(1, policies.length),
    authority: policies.reduce((sum, p) => sum + p.authority, 0) / Math.max(1, policies.length) };
  state.player.partyId = 'IND';
  state.player.partyName = `Movimiento ${name}`;
  state.player.faction = 'Ciudadano Independiente';
  state.player.activePactId = null;
  state.party.loyalty = 35;
  state.party.influence = Math.floor(state.party.influence * (origin === 'IND' ? 0.5 : 0.25));
  state.party.endorsementYear = 0;
  state.party.endorsementOffice = '';
  state.party.coalitions = [];
}

export function foundationRecruitment(state) {
  return Math.min(1000 - state.party.custom.members, Math.round(15 + state.player.nameRecognition / 4 + state.volunteers / 20));
}

export function registerFoundation(state) {
  state.party.custom.registered = true;
  state.player.partyId = 'CUSTOM';
  state.player.partyName = state.party.custom.name;
  state.player.faction = CUSTOM_FACTIONS[0];
  state.party.loyalty = 60;
  state.party.influence = Math.min(100, state.party.influence + 10);
}
