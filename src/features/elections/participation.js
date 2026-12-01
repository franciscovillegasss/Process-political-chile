import { clamp } from '../../shared/random.js';

// Synthetic participation; older ballots retain their original electorate.
export function participation(election, player, climate) {
  if (!election.turnoutEnabled) return { rate: 1, playerFactor: 1, rivalFactor: () => 1 };
  const compulsory = climate?.compulsory ?? false;
  const motivation = election.motivation ?? 40;
  const tension = climate?.tension ?? 35;
  const rate = clamp((compulsory ? 0.9 : 0.55) + (motivation - 40) * 0.0008 - Math.max(0, tension - 50) * 0.001 + (climate?.civicTrust ?? 0) * 0.001, 0.38, 0.96);
  const intensity = compulsory ? 0.08 : 0.38;
  return { rate, playerFactor: 1 + (motivation - 40) / 60 * intensity,
    rivalFactor: slot => {
      const rival = election.rivals?.find(person => person.slot === slot);
      return 1 + ((rival?.strategy === 'territory' ? 0.35 : rival?.strategy === 'policy' ? 0.1 : -0.15) * intensity);
    } };
}

export function applyElectoralReform(state, project) {
  if (project.office !== 'presidente' || !['p51', 'p52'].includes(project.policyId)) return false;
  if (!project.government || project.status !== 'executing' || project.approvals?.length !== 2 ||
      !project.approvals.includes('Cámara de Diputados') || !project.approvals.includes('Senado')) return false;
  const compulsory = project.policyId === 'p51';
  if (state.electoralRules.compulsory === compulsory) return false;
  state.electoralRules = { compulsory, revision: state.electoralRules.revision + 1, changedAt: state.year * 52 + state.week };
  return true;
}
