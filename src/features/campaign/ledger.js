export function recordMoney(state, account, amount, label) {
  if (!amount || !state.finance) return;
  state.finance.sequence++;
  state.finance.entries.unshift({ id: state.finance.sequence, week: state.year * 52 + state.week, account, amount, label });
  state.finance.entries.length = Math.min(104, state.finance.entries.length);
}

export function validateFinance(state) {
  const finance = state.finance;
  const now = state.year * 52 + state.week;
  if (!Number.isSafeInteger(finance.sequence) || finance.sequence < 0 || finance.entries.length > 104 ||
      new Set(finance.entries.map(row => row?.id)).size !== finance.entries.length ||
      !finance.entries.every(row => Number.isSafeInteger(row?.id) && row.id > 0 && row.id <= finance.sequence &&
        ['campaign','reserve','treasury','personal','party'].includes(row.account) && Number.isSafeInteger(row.week) && row.week >= 0 && row.week <= now &&
        Number.isSafeInteger(row.amount) && row.amount !== 0 && typeof row.label === 'string' && row.label.length <= 200)) throw new Error('Movimientos financieros inválidos');
}
