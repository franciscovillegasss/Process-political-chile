import { electionWeek } from '../elections/offices.js';
import { element, clp } from '../../shared/dom.js';
import { restrictedBalance, campaignAllowance } from './funding.js';
import { incomeOpportunity } from './personal-income.js';
import { resourceReason } from '../../ui/requirements.js';

export function renderFinance(state, election) {
  element('finance-electoral-cash').textContent = clp(election?.campaignFunds ?? 0);
  element('finance-reserve-cash').textContent = clp(state.player.campaignReserve);
  element('finance-personal-cash').textContent = clp(state.player.personalFunds);
  element('stat-campaign-cash').textContent = `Electoral ${clp(election?.campaignFunds ?? 0)}`;
  const hasNextGrant = election && state.week + 1 < (election.runoffWeek || electionWeek(state.year));
  const nextGrant = hasNextGrant ? `Próximo abono al avanzar una semana: ${clp(campaignAllowance(election.office) + (election.weeklyPartyGrant ?? 0))}.` : 'No hay otro aporte antes del escrutinio; el saldo electoral vence al cerrar la elección.';
  element('stat-campaign-cash').title = election ? `${nextGrant} Los gastos automáticos se descuentan de esta cuenta primero.` : 'El aporte de candidatura se activa al inscribirte.';
  element('card-funds-disp').textContent = clp(state.player.funds + restrictedBalance(election, state.player));
  element('card-funds-breakdown').textContent = `Cuenta electoral ${clp(election?.campaignFunds ?? 0)} · reserva ${clp(state.player.campaignReserve)} · tesorería ${clp(state.player.funds)}. Los ahorros personales se muestran en Finanzas.`;
  const credits = state.finance.entries.filter(row => row.account === 'campaign' && row.amount > 0);
  const last = credits[0];
  element('finance-grant-receipt').textContent = election ? `${last ? 'Último abono registrado: ' + clp(last.amount) + ', semana ' + (last.week % 52 || 52) + '. ' : 'El seguimiento de movimientos comienza con esta actualización. ' }${nextGrant} Recibido desde que existe el registro: ${clp(election.campaignReceived ?? 0)} · gastado ${clp(election.campaignSpent ?? 0)}. Los anuncios programados pueden consumir el abono en el mismo turno.` : 'No hay candidatura activa. Consulta el registro para revisar abonos y gastos anteriores.';
  element('personal-work-contract').checked = state.player.workContract;
  for (const kind of ['professional', 'talk']) {
    const offer = incomeOpportunity(state, kind);
    const button = element(`income-${kind}`);
    const reason = offer.error || resourceReason(state.player, offer);
    button.disabled = Boolean(reason);
    button.dataset.unavailable = reason;
    element(`income-${kind}-quote`).textContent = `${offer.hours} h · ${clp(offer.amount)} a tus ahorros personales`;
  }
  const names = { party: 'Fondo de organización', campaign: 'Cuenta electoral', reserve: 'Reserva por cargo', treasury: 'Tesorería general', personal: 'Ahorros personales' };
  element('money-ledger').replaceChildren(...state.finance.entries.slice(0, 40).map(row => {
    const item = document.createElement('li');
    item.className = 'money-row';
    const description = document.createElement('span');
    description.textContent = `Semana ${row.week % 52 || 52}, ${Math.floor((row.week - 1) / 52)} · ${names[row.account]} · ${row.label}`;
    const amount = document.createElement('strong');
    amount.className = row.amount > 0 ? 'text-emerald-800' : 'text-rose-800';
    amount.textContent = `${row.amount > 0 ? '+' : '−'}${clp(Math.abs(row.amount))}`;
    item.append(description, amount);
    return item;
  }));
  if (!state.finance.entries.length) element('money-ledger').textContent = 'Aún no hay movimientos registrados. No se inventan movimientos de partidas anteriores.';
}
