import { ADS } from '../rules.js';
import { campaignAllowance } from '../funding.js';
import { format } from '../../../ui/cards.js';
const element = id => document.getElementById(id);

export function renderMarketing(state, election, chosen) {
  const { campaign } = state;
  element('marketing-status').textContent = election
    ? `Pautas de esta semana · Digital: ${campaign.digital ? 'contratada' : 'disponible'} · Territorial: ${campaign.palomas ? 'instalada' : 'disponible'}`
    : 'Inscribe una candidatura para contratar publicidad.';
  element('campaign-grant-balance').textContent = election
    ? `Aporte electoral disponible: $${format(election.campaignFunds ?? 0)} · abono semanal $${format(campaignAllowance(election.office) + (election.weeklyPartyGrant ?? 0))}. Se usa primero en gastos de campaña. El saldo vence al cerrar la elección.`
    : 'El aporte semanal se activa al inscribir una candidatura.';
  element('finance-campaign-grant').textContent = element('campaign-grant-balance').textContent;
  for (const key of Object.keys(ADS)) element(`marketing-${key}`).disabled = !election || Boolean(campaign[key]);
  const policyChoice = element('marketing-policy-choice');
  const previousChoice = policyChoice.value;
  policyChoice.replaceChildren(...chosen.map(policy => new Option(policy.name, policy.id)));
  if (chosen.some(policy => policy.id === previousChoice)) policyChoice.value = previousChoice;
  policyChoice.disabled = !election;

}
