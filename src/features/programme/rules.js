import { POLICIES_CATALOG } from '../character/programs.js';

export const programmeIds = player => player.platformPolicies?.length ? player.platformPolicies : player.corePolicies;

export function ensureProgramme(player) {
  if (player.platformPolicies?.length) return;
  const selected = POLICIES_CATALOG.filter(policy => player.corePolicies.includes(policy.id));
  const mean = axis => selected.reduce((sum, policy) => sum + policy[axis], 0) / selected.length;
  const ids = [...player.corePolicies];
  for (const issue of new Set(POLICIES_CATALOG.map(policy => policy.issue))) {
    if (selected.some(policy => policy.issue === issue)) continue;
    const options = POLICIES_CATALOG.filter(policy => policy.issue === issue).sort((a, b) =>
      Math.abs(a.economy - mean('economy')) + Math.abs(a.authority - mean('authority')) -
      Math.abs(b.economy - mean('economy')) - Math.abs(b.authority - mean('authority')));
    ids.push(options[0].id);
  }
  player.platformPolicies = ids;
}

export function priorityRevision(state, previous, replacement) {
  if (state.localElection?.pendingSummary) return { error: 'Resuelve el recuento antes de cambiar las prioridades.' };
  if (!state.player.corePolicies.includes(previous) || state.player.corePolicies.includes(replacement) ||
      !POLICIES_CATALOG.some(policy => policy.id === replacement)) return { error: 'Selecciona una prioridad nueva y una actual.' };
  const now = state.year * 52 + state.week;
  if (state.campaign.lastProgramChange === now) return { error: 'Puedes revisar una prioridad por semana.' };
  const changesConviction = !programmeIds(state.player).includes(replacement);
  if (changesConviction && now - (state.campaign.lastConvictionChange ?? -100) < 4) return { error: 'Las convicciones pueden revisarse cada cuatro semanas.' };
  const election = state.localElection?.year === state.year && !state.localElection.result ? state.localElection : null;
  if (changesConviction && election?.lastRevision && state.week - election.lastRevision < 4) {
    return { error: 'Las convicciones pueden revisarse cada cuatro semanas durante la campaña.' };
  }
  return { changesConviction, hours: changesConviction ? 12 : 4, points: changesConviction && election ? 3 : 0 };
}

export function applyPriority(state, previous, replacement, changesConviction) {
  ensureProgramme(state.player);
  state.player.corePolicies[state.player.corePolicies.indexOf(previous)] = replacement;
  if (changesConviction) {
    state.player.platformPolicies.push(replacement);
    state.campaign.lastConvictionChange = state.year * 52 + state.week;
  }
  state.campaign.lastProgramChange = state.year * 52 + state.week;
  const election = state.localElection;
  if (election?.year === state.year && !election.result) {
    election.messages ??= {};
    election.messages[previous] = 0;
    if (changesConviction) {
      election.revisions = (election.revisions ?? 0) + 1;
      election.lastRevision = state.week;
    }
  }
}
