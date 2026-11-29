import { recordMoney } from './ledger.js';
const WEEKLY_FUNDS = {
  concejal: 350_000, alcalde: 500_000, core: 450_000, diputado: 650_000,
  gobernador: 750_000, senador: 850_000, presidente: 1_000_000,
};

export const campaignAllowance = office => WEEKLY_FUNDS[office] || 0;

export function grantCampaignWeek(election, week, state) {
  const amount = campaignAllowance(election?.office) + (election?.weeklyPartyGrant ?? 0);
  if (!amount || election.result || election.pendingSummary || (election.campaignGrantWeek ?? 0) >= week) return 0;
  election.campaignGrantWeek = week;
  election.campaignFunds = (election.campaignFunds ?? 0) + amount;
  election.campaignReceived = (election.campaignReceived ?? 0) + amount;
  if (state) recordMoney(state, 'campaign', amount, `Aporte semanal de candidatura · ${election.office}`);
  return amount;
}

export function campaignPayment(election, costs, payGeneral, player, state) {
  const funds = costs.funds ?? 0;
  const restricted = Math.min(election?.campaignFunds ?? 0, funds);
  const reserve = Math.min(player?.campaignReserve ?? 0, funds - restricted);
  if (!payGeneral({ ...costs, funds: funds - restricted - reserve })) return false;
  if (restricted) {
    election.campaignFunds -= restricted;
    if (state) recordMoney(state, 'campaign', -restricted, costs.label || 'Gasto de campaña');
  }
  if (reserve) {
    player.campaignReserve -= reserve;
    if (state) recordMoney(state, 'reserve', -reserve, costs.label || 'Gasto de campaña');
  }
  if (election) election.campaignSpent = (election.campaignSpent ?? 0) + funds;
  return true;
}

export const OFFICE_ALLOWANCES = { concejal: 300_000, alcalde: 600_000, core: 400_000,
  diputado: 750_000, gobernador: 850_000, senador: 900_000, presidente: 1_200_000 };
export const RESERVE_LIMIT = 50_000_000;
export const restrictedBalance = (election, player) => (election?.campaignFunds ?? 0) + (player?.campaignReserve ?? 0);

export function grantOfficeWeek(state) {
  const { player } = state;
  const stamp = state.year * 52 + state.week;
  const amount = OFFICE_ALLOWANCES[player.officeId] ?? 0;
  if (!amount || (player.lastOfficeGrant ?? -1) >= stamp) return 0;
  player.lastOfficeGrant = stamp;
  const credited = Math.max(0, Math.min(amount, RESERVE_LIMIT - (player.campaignReserve ?? 0)));
  player.campaignReserve = (player.campaignReserve ?? 0) + credited;
  recordMoney(state, 'reserve', credited, `Asignación del cargo · ${player.officeId}`);
  return credited;
}
