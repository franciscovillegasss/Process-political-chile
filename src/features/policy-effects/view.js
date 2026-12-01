import { CHILE_GEO } from '../../shared/geography.js';
import { GAME_STATE } from '../../app/state.js';
import { element, clp } from '../../shared/dom.js';
import { electoralMemory, civicWeek } from '../electorate/legacy.js';
import { POLICY_OUTCOMES } from './rules.js';

export function renderPolicyEffects() {
  const state = GAME_STATE, now = civicWeek(state);
  const rows = state.policyEffects.projects.slice().sort((a,b)=>b.id-a.id).slice(0,16);
  element('investment-ledger').replaceChildren(...rows.map(row => {
    const card = document.createElement('article'); card.className = 'campaign-memory';
    const title = document.createElement('h3'); title.className = 'font-bold'; title.textContent = `${row.name} · ${row.territory}`;
    const detail = document.createElement('p'); detail.className = 'text-sm';
    detail.textContent = `Autoría: ${row.owner} · ${clp(row.cost)} comprometidos · alcance ${(row.fidelity*100).toFixed(0)} %. ${row.priorityRegions.length ? `Infraestructura prioritaria: ${row.priorityRegions.map(region=>CHILE_GEO[region].name).join(', ')} (35 %). ` : ''}${row.matured ? 'Efectos posteriores entregados.' : row.delivered ? `Entrega completada; beneficios posteriores en ${Math.max(0,row.benefitAt-now)} semanas.` : `Entrega en ${Math.max(0,row.due-now)} semanas; conserva el financiamiento entre mandatos.`} ${POLICY_OUTCOMES[row.issue].benefit}. Costo: ${POLICY_OUTCOMES[row.issue].cost}.`;
    card.append(title,detail); return card;
  }));
  if (!rows.length) element('investment-ledger').textContent = 'Aquí aparecerán las inversiones financiadas a partir de esta actualización. Los expedientes antiguos conservan su recorrido.';
  const memory = electoralMemory(state);
  const direction = (value,left,right) => Math.abs(value)<0.005 ? 'sin cambio acumulado relevante' : `${(Math.abs(value)*50).toFixed(1)} puntos del compás hacia ${value<0 ? left : right}`;
  element('electoral-memory-summary').textContent = `${state.player.commune} · preferencias económicas: ${direction(memory.economy,'participación pública','mercado')}; autoridad: ${direction(memory.authority,'libertades','orden')}. Confianza acumulada ${memory.trust.toFixed(1)}. Balance de grupos: reformistas ${memory.groups[0].toFixed(1)}, moderados ${memory.groups[1].toFixed(1)}, orden y mercado ${memory.groups[2].toFixed(1)}. Huella de tu partido: +${((memory.multiplier-1)*100).toFixed(1)} % de recepción, con un máximo de 6 %.`;
  const list = (id, entries) => element(id).replaceChildren(...entries.map(detail => { const li=document.createElement('li');li.textContent=detail;return li; }));
  list('electoral-memory-evidence', memory.evidence.map(row=>`${row.territory} · ${row.detail}`));
  list('investment-history',state.policyEffects.history.slice(0,16).map(row=>row.detail));
}
