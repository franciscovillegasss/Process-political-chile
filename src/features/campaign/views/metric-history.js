import { METRICS } from '../rules.js';
import { element } from '../../../shared/dom.js';

export function renderMetricHistory(state) {
  const chart = element('metric-history');
  const rows = state.metricsHistory;
  chart.replaceChildren();
  if (rows.length < 2) {
    element('metric-history-detail').textContent = 'La evolución se registra cada cuatro semanas. Habrá un gráfico tras dos cortes.';
    return;
  }
  const ns = 'http://www.w3.org/2000/svg';
  const colors = ['#b45309', '#2563eb', '#be123c', '#059669'];
  METRICS.forEach((metric, index) => {
    const values = rows.map(row => row[metric.key]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const points = values.map((value, point) => `${10 + ((rows[point].year - rows[0].year) * 52 + rows[point].week - rows[0].week) / ((rows.at(-1).year - rows[0].year) * 52 + rows.at(-1).week - rows[0].week || 1) * 580},${110 - (value - min) / (max - min || 1) * 100}`).join(' ');
    const line = document.createElementNS(ns, 'polyline');
    line.setAttribute('points', points);
    line.setAttribute('fill', 'none');
    line.setAttribute('stroke', colors[index]);
    line.setAttribute('stroke-width', '2');
    const title = document.createElementNS(ns, 'title');
    title.textContent = `${metric.label} · último valor ${values.at(-1).toFixed(1)} %`;
    line.append(title);
    chart.append(line);
  });
  element('metric-history-detail').textContent = `Ámbar inflación · azul PIB · rojo desempleo · verde victimización. Cada serie usa su propia escala para mostrar su tendencia. Desde ${rows[0].year}, semana ${rows[0].week}, hasta ${rows.at(-1).year}, semana ${rows.at(-1).week}.`;
}
