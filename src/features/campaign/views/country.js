import { renderMetricHistory } from './metric-history.js';
import { METRICS, issueDemand } from '../rules.js';
import { publicAgenda } from '../../electorate/rules.js';
import { POLICIES_CATALOG } from '../../character/programs.js';
import { card, format, pct } from '../../../ui/cards.js';
const element = id => document.getElementById(id);

export function renderCountry(state) {
  renderMetricHistory(state);
  const signals = [...new Set(POLICIES_CATALOG.map(policy => policy.issue))].filter(issue => issueDemand(state, issue));
  const cards = METRICS.map(({key, label}) => {
    const delta = state.macroTrend[key];
    const change = delta > 0 ? `+${format(delta)}` : format(delta);
    return card(label, `${pct(state.macroMetrics[key])} · ${change} pp desde el último corte`);
  });
  cards.push(card('Tensión social', pct(state.socialTension)));
  element('macro-metrics-grid').replaceChildren(...cards);
  const agenda = publicAgenda(state);
  element('macro-agenda').textContent = `${agenda.title} · Electorado simulado: ${(state.society?.weights ?? agenda.weights)[0].toFixed(1)} % reformista, ${(state.society?.weights ?? agenda.weights)[1].toFixed(1)} % moderado, ${(state.society?.weights ?? agenda.weights)[2].toFixed(1)} % orden y mercado.`;
  element('macro-priorities').textContent = signals.length
    ? `Prioridades del electorado: ${signals.join(' · ')}.`
    : 'Sin temas en alerta en este corte.';
  element('stat-tension').textContent = pct(state.socialTension);
}
