import { POLICIES_CATALOG } from '../character/programs.js';
import { electionWeek } from '../elections/offices.js';
import { ADS } from './rules.js';
import { restrictedBalance } from './funding.js';

export const SCHEDULE_ACTIVITIES = ['none', 'puerta_a_puerta', 'cabildo', 'prensa', 'mitin', 'fundraising', 'recognition', 'motivation', 'community'];
export function campaignStage(state) {
  const end = state.localElection?.runoffWeek || electionWeek(state.year) || 44;
  if (state.week >= end - 10) return { id: 'mobilize', title: 'Recta final · movilizar', goal: 'Sostén la motivación de tus votantes y convierte apoyo en participación.' };
  if (state.week >= 21) return { id: 'programme', title: 'Campaña de propuestas', goal: 'Difunde el eje más relevante para la agenda pública y construye respaldos.' };
  return { id: 'recognition', title: 'Darte a conocer', goal: 'Presenta tu candidatura, eleva reconocimiento y amplía tu red territorial.' };
}

export function scheduleTasks(state) {
  const plan = state.delegation;
  if (plan.mode !== 'stages') return { ad: plan.ad, activity: plan.activity };
  const stage = campaignStage(state).id;
  return stage === 'recognition' ? { ad: 'radio', activity: 'recognition' }
    : stage === 'programme' ? { ad: 'policy', activity: 'puerta_a_puerta' } : { ad: 'policy', activity: 'mitin' };
}

export function scheduleAffordability(state, election, costs, spent = 0) {
  if (state.player.hours < (costs.hours ?? 0)) return 'faltan horas';
  if (spent + (costs.funds ?? 0) > state.delegation.spendingLimit) return 'se superaría el tope semanal';
  const available = restrictedBalance(election, state.player) + Math.max(0, state.player.funds - state.delegation.reserve);
  if (available < (costs.funds ?? 0)) return 'faltan fondos disponibles sin tocar la reserva general';
  return '';
}

export function validateSchedule(state) {
  const plan = state.delegation;
  if (!['fixed','stages'].includes(plan.mode) || !['none', ...Object.keys(ADS)].includes(plan.ad) ||
      !SCHEDULE_ACTIVITIES.includes(plan.activity) || !Number.isSafeInteger(plan.adBudget) || plan.adBudget < 10000 || plan.adBudget > 20000000 ||
      typeof plan.adPolicy !== 'string' || !(plan.adPolicy === 'auto' || POLICIES_CATALOG.some(p => p.id === plan.adPolicy)) ||
      !Number.isInteger(plan.every) || plan.every < 1 || plan.every > 4 ||
      !Number.isSafeInteger(plan.lastRun) || plan.lastRun < -1 || plan.lastRun > state.year * 52 + state.week || typeof plan.stopOnFunds !== 'boolean') throw new Error('Programación de campaña inválida');
}
