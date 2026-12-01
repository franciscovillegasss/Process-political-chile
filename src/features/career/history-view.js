import { element, clp } from '../../shared/dom.js';
import { OFFICES } from '../elections/offices.js';

export function renderHistory(state) {
  const currentOnly = element('history-person').value === 'current';
  const rows = state.campaignHistory.filter(row => !currentOnly || row.name === state.player.name);
  const entries = state.career.filter(row => !currentOnly || row.name === state.player.name);
  const elected = rows.filter(row => row.won === true);
  const losses = rows.filter(row => row.won === false);
  element('profile-hero-name').textContent = state.player.name;
  element('profile-hero-role').textContent = `${state.player.currentOffice} · ${state.player.partyName} · ${state.player.commune}`;
  const projects = entries.filter(row => row.type === 'Gestión' && row.title.includes('ejecutado')).length;
  element('history-counters').textContent = `${rows.length} ${rows.length === 1 ? 'candidatura registrada' : 'candidaturas registradas'} · ${elected.length} ${elected.length === 1 ? 'victoria' : 'victorias'} · ${losses.length} ${losses.length === 1 ? 'derrota' : 'derrotas'} · ${projects} ${projects === 1 ? 'proyecto ejecutado' : 'proyectos ejecutados'}`;
  const badges = [];
  if (elected.length) badges.push('Primera victoria electoral');
  if (elected.some((row, index) => elected.slice(index + 1).some(other => other.name === row.name && other.office === row.office))) badges.push('Volviste a ganar el mismo cargo');
  if (elected.some(row => row.office === 'presidente')) badges.push('Llegaste a La Moneda');
  if (entries.some(row => row.type === 'Retiro')) badges.push('Legado entre generaciones');
  if (entries.some(row => row.type === 'Gestión')) badges.push('Propuestas que llegaron a la gestión');
  element('history-badges').replaceChildren(...(badges.length ? badges : ['Tu historia comienza con la próxima decisión']).map(label => {
    const badge = document.createElement('span'); badge.className = 'history-badge'; badge.textContent = label; return badge;
  }));
  element('campaign-history-cards').replaceChildren(...rows.slice().sort((a, b) => b.year - a.year || b.week - a.week).map(row => {
    const card = document.createElement('article'); card.className = `campaign-memory ${row.won === true ? 'is-winner' : ''}`;
    const title = document.createElement('h4'); title.className = 'font-bold'; title.textContent = `${row.year} · ${OFFICES[row.office].name}`;
    const status = document.createElement('p'); status.className = 'text-sm font-bold';
    status.textContent = { candidate: 'En campaña', runoff: 'Clasificaste a segunda vuelta', pending: 'Recuento pendiente', elected: 'Candidatura electa', lost: 'Candidatura no electa' }[row.status];
    const detail = document.createElement('p'); detail.className = 'text-sm'; detail.textContent = `${row.name} · ${row.party} · ${row.territory}`;
    const result = document.createElement('p'); result.className = 'text-sm'; result.textContent = row.votes === null ? 'La votación detallada todavía no está registrada.' : `${row.votes.toLocaleString('es-CL')} votos${row.share === null ? '' : ` · ${row.share.toFixed(2)} %`}`;
    const more = document.createElement('details');
    const summary = document.createElement('summary'); summary.textContent = 'Revive esta campaña'; summary.className = 'cursor-pointer text-sm font-bold';
    const text = document.createElement('p'); text.className = 'text-sm whitespace-pre-line mt-2'; text.textContent = `${row.summary}\n${row.legacy ? 'Recuperado del registro anterior. Se muestran solo los datos que estaban guardados.' : `Aportes registrados: ${clp(row.received)} · gastos: ${clp(row.spent)}.`}`;
    more.append(summary, text); card.append(title, status, detail, result, more); return card;
  }));
  if (!rows.length) element('campaign-history-cards').textContent = 'Aquí aparecerán tus campañas, sus resultados y lo que invertiste en cada una. Inscribe una candidatura para empezar.';
  const filter = element('history-filter').value;
  const matches = row => filter === 'all' || (filter === 'campaign' ? ['Candidatura','Primera vuelta','Elección','Contienda','Elección pendiente'].includes(row.type)
    : filter === 'management' ? ['Gestión','Proyecto','Proyecto municipal','Ejecución','Votación','Acuerdo del concejo','Reforma electoral'].includes(row.type)
      : ['Partido','Partido propio','Coalición','Sucesión','Retiro','Domicilio','Red política','Oposición','Especialidad'].includes(row.type));
  element('career-timeline').replaceChildren(...entries.filter(matches).map(entry => {
    const row = document.createElement('li'); row.className = 'history-entry';
    const when = document.createElement('span'); when.className = 'text-xs text-slate-500'; when.textContent = `${entry.date} · ${entry.name}`;
    const title = document.createElement('strong'); title.textContent = entry.type;
    const detail = document.createElement('p'); detail.className = 'text-sm whitespace-pre-line'; detail.textContent = entry.title;
    row.append(when, title, detail); return row;
  }));
  if (!element('career-timeline').children.length) element('career-timeline').textContent = 'No hay hitos en este filtro todavía.';
}
