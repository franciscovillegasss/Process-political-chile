import { OFFICES } from '../../elections/offices.js';
import { ADS } from '../rules.js';
import { campaignAllowance, OFFICE_ALLOWANCES } from '../funding.js';
import { format } from '../../../ui/cards.js';
const element = id => document.getElementById(id);

export function renderMarketing(state, election, chosen) {
  const { campaign } = state;
  element('marketing-status').textContent = election
    ? `Pautas de esta semana · Digital: ${campaign.digital ? 'contratada' : 'disponible'} · Territorial: ${campaign.palomas ? 'instalada' : 'disponible'}`
    : 'Inscribe una candidatura para contratar publicidad.';
  element('campaign-grant-balance').textContent = election
    ? `Aporte para postular a ${OFFICES[election.office].name}: $${format(election.campaignFunds ?? 0)} · abono semanal $${format(campaignAllowance(election.office) + (election.weeklyPartyGrant ?? 0))}. Se usa primero en gastos de campaña. El saldo vence al cerrar la elección.`
    : 'El aporte semanal se activa al inscribir una candidatura.';
  element('finance-campaign-grant').textContent = element('campaign-grant-balance').textContent;
  const income = `Reserva exclusiva: $${format(state.player.campaignReserve ?? 0)} · asignación por tu cargo: $${format(OFFICE_ALLOWANCES[state.player.officeId] ?? 0)}/semana. Se acumula hasta $50.000.000 y se conserva al dejar el cargo. No paga personal, partidos ni presupuesto público.`;
  element('finance-office-income').textContent = income;
  element('campaign-grant-balance').textContent += '\n' + income;
  for (const key of Object.keys(ADS)) element(`marketing-${key}`).disabled = !election || Boolean(campaign[key]);
  const policyChoice = element('marketing-policy-choice');
  const previousChoice = policyChoice.value;
  policyChoice.replaceChildren(...chosen.map(policy => new Option(policy.name, policy.id)));
  if (chosen.some(policy => policy.id === previousChoice)) policyChoice.value = previousChoice;
  policyChoice.disabled = !election;

}
