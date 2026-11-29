import { recordMoney } from './ledger.js';

export const personalWeek = state => state.year * 52 + state.week;
export function incomeOpportunity(state, kind) {
  const { player } = state;
  const now = personalWeek(state);
  if (kind === 'professional') return { hours: 16, amount: 180_000 + Math.round(player.attributes.management * 1000),
    error: player.lastProfessional === now ? 'Ya completaste un encargo profesional esta semana.' : '', label: 'Encargo profesional' };
  if (kind === 'talk') return { hours: 10, amount: 120_000 + Math.round(player.attributes.oratory * 1000),
    error: now - player.lastTalk < 4 ? `La próxima charla remunerada estará disponible en ${4 - (now - player.lastTalk)} semanas.` : '', label: 'Charla remunerada' };
  return { error: 'Elige una oportunidad de ingreso personal.' };
}

export function creditPersonalIncome(state, kind, amount) {
  state.player.personalFunds += amount;
  state.player.personalEarned += amount;
  if (kind === 'professional') state.player.lastProfessional = personalWeek(state);
  if (kind === 'talk') state.player.lastTalk = personalWeek(state);
  recordMoney(state, 'personal', amount, kind === 'contract' ? 'Trabajo parcial semanal' : kind === 'talk' ? 'Charla remunerada' : 'Encargo profesional');
}

export function advancePersonalWork(state) {
  if (!state.player.workContract || state.player.lastContractWeek === personalWeek(state) || state.player.hours < 8) return 0;
  state.player.hours -= 8;
  state.player.lastContractWeek = personalWeek(state);
  creditPersonalIncome(state, 'contract', 120_000);
  return 120_000;
}
