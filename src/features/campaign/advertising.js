import { ADS } from './rules.js';

export const AD_LIMITS = { min: 10_000, max: 20_000_000 };
export const CAMPAIGN_REACH = { concejal: 1, alcalde: 1.8, core: 2.1, diputado: 4, gobernador: 8, senador: 9, presidente: 28 };
export const validAdBudget = value => Number.isSafeInteger(value) && value >= AD_LIMITS.min && value <= AD_LIMITS.max;

export function quoteAd(key, amount, office, bonuses = {}, policy) {
  if (!Object.hasOwn(ADS, key) || !validAdBudget(amount)) return { error: 'El anuncio requiere un presupuesto entero entre $10.000 y $20.000.000.' };
  const ad = ADS[key];
  const discount = key === 'palomas' ? Math.max(0.1, 1 - (bonuses.territorialDiscount ?? 0)) : 1;
  const ratio = amount / (ad.funds * (CAMPAIGN_REACH[office] ?? 1) * discount);
  // Diminishing returns: spending ten times more never grants ten times the reach.
  const intensity = Math.min(2.8, Math.log1p(4 * ratio) / Math.log(5));
  return { funds: amount, hours: ad.hours, intensity,
    recognition: (ad.recognition + (policy?.urgency ?? 0)) * intensity,
    support: Math.round((policy?.impact ?? ad.support) * intensity * (1 + (bonuses.advertisingBonus ?? 0))),
    emphasis: 1.2 * intensity };
}
