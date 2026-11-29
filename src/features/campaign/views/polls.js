import { card, pct } from '../../../ui/cards.js';
const element = id => document.getElementById(id);

export function renderPolls(state, election) {
  const { campaign } = state;
  const polls = campaign.polls.filter(poll => poll && typeof poll === 'object');
  const latest = polls[0];
  const previous = polls.find((poll, index) => index > 0 && poll.office === latest?.office && poll.year === latest.year);
  element('poll-trend').textContent = latest && previous
    ? `Variación desde el sondeo anterior: ${(latest.share - previous.share).toFixed(1)} pp. ${Math.abs(latest.share - previous.share) > Math.sqrt(latest.margin ** 2 + previous.margin ** 2) ? 'El cambio supera el margen combinado de ambos sondeos.' : 'El cambio puede explicarse por la incertidumbre del muestreo.'}`
    : 'Encarga al menos dos sondeos de la misma contienda para comparar su tendencia.';
  element('polls-history-container').replaceChildren(...(polls.length
    ? polls.map(poll => card(`Semana ${poll.week} · ${poll.year} · ${poll.office}`,
      `Antigüedad: ${(state.year - poll.year) * 52 + state.week - poll.week} semanas · ${poll.method ?? 'Sondeo anterior'}${poll.sample ? ` · n=${poll.sample}` : ''}\nTu intención de voto: ${pct(Number(poll.share))} (±${poll.margin} pp)\nPrincipal rival: ${poll.rival} · ${pct(Number(poll.rivalShare))}`))
    : [card('Sin sondeos', 'Un sondeo estima el apoyo en la contienda actual. Las cifras pueden cambiar antes del escrutinio.')]));
  element('commission-poll').disabled = !election || polls.some(poll => poll.year === state.year && poll.week === state.week);
}
